-- The tracker: the same questions again, every week and when its owner asks.
--
-- A check is one more run of the same report. One that fails is set aside, so the results from
-- before stay on the page.

-- Midnight UTC today. Checks are planned by the day, because the daily call drifts by an hour.
create function public.today_utc()
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select date_trunc('day', now(), 'UTC');
$$;

-- As before, and a tracker that becomes active gets its first weekly check planned. One that
-- comes back after a late payment keeps its old date, so it is caught up at the next daily call.
create or replace function public.purchase_starts_full_run()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform public.start_full_run(new.audit_id);
  if new.product = 'tracker' and new.status = 'active' then
    update public.audits
    set next_run_at = date_trunc('day', coalesce((
        select max(started_at) from public.runs
        where audit_id = new.audit_id and trigger <> 'free'
      ), now()), 'UTC') + interval '7 days'
    where id = new.audit_id and next_run_at is null;
  end if;
  return null;
end;
$$;

create function public.has_tracker(p_audit_id uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select from public.purchases
    where audit_id = p_audit_id and product = 'tracker' and status = 'active'
  );
$$;

-- The caller holds the row lock on the report and has checked that it is finished.
create function public.start_check(p_audit_id uuid, p_trigger text)
returns void
language plpgsql
set search_path = ''
as $$
begin
  insert into public.runs (audit_id, trigger) values (p_audit_id, p_trigger);
  update public.audits
  set status = 'questions', error_code = null, lease_worker = null, lease_until = null
  where id = p_audit_id;
end;
$$;

-- What the daily call should work on, at most p_limit reports: first paid reports that nobody
-- finished, then trackers whose week is over. Safe to call twice: a check is started and its next
-- date is set in one transaction.
create function public.start_due_checks(p_limit integer)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  audit record;
  found_ids jsonb := '[]';
begin
  for audit in
    select audits.public_id from public.audits
    where status in ('questions', 'running')
      and (lease_until is null or lease_until < now())
      -- One that still is not finished after three days needs a person, not another try.
      and exists (
        select from public.runs
        where audit_id = audits.id and trigger <> 'free' and started_at > now() - interval '3 days'
      )
    order by created_at
    limit p_limit
  loop
    found_ids := found_ids || to_jsonb(audit.public_id);
  end loop;

  for audit in
    select audits.id, audits.public_id from public.audits
    where status = 'done' and next_run_at <= now() and public.has_tracker(audits.id)
    order by next_run_at
    limit greatest(p_limit - jsonb_array_length(found_ids), 0)
    for update skip locked
  loop
    perform public.start_check(audit.id, 'weekly');
    update public.audits set next_run_at = public.today_utc() + interval '7 days'
    where id = audit.id;
    found_ids := found_ids || to_jsonb(audit.public_id);
  end loop;
  return found_ids;
end;
$$;

-- "Check again now": one finished check a day, and three tries in case it fails.
create function public.check_now(p_public_id text)
returns text
language plpgsql
set search_path = ''
as $$
declare
  audit public.audits;
begin
  select * into audit from public.audits where public_id = p_public_id for update;
  if not found then
    return 'not_found';
  end if;
  if audit.status <> 'done' or not public.has_tracker(audit.id) then
    return 'not_allowed';
  end if;
  if exists (
    select from public.runs
    where audit_id = audit.id and trigger = 'manual' and status <> 'failed'
      and started_at >= public.today_utc()
  ) then
    return 'rate_limited';
  end if;
  if not public.hit_rate_limit('check:' || audit.id, 3) then
    return 'rate_limited';
  end if;
  perform public.start_check(audit.id, 'manual');
  return 'started';
end;
$$;

-- As before for a first report. A check that fails gives the page back to the one before it, and
-- a weekly one is due again at the next daily call.
create or replace function public.fail_run(
  p_audit_id uuid, p_worker uuid, p_run_id uuid, p_error_code text, p_cost numeric
)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  failed_trigger text;
begin
  if not public.renew_lease(p_audit_id, p_worker) then
    return false;
  end if;
  update public.runs
  set status = 'failed', finished_at = now(), cost_usd = cost_usd + p_cost
  where id = p_run_id
  returning trigger into failed_trigger;
  if failed_trigger in ('weekly', 'manual') then
    update public.audits
    set status = 'done',
        error_code = null,
        next_run_at = case when failed_trigger = 'weekly' then now() else next_run_at end,
        lease_worker = null,
        lease_until = null
    where id = p_audit_id;
  else
    update public.audits
    set status = 'failed', error_code = p_error_code, lease_worker = null, lease_until = null
    where id = p_audit_id;
  end if;
  return true;
end;
$$;

-- The runs a report can show: all of them, without checks that failed.
create function public.shown_runs(p_audit_id uuid)
returns setof public.runs
language sql
stable
set search_path = ''
as $$
  select * from public.runs
  where audit_id = p_audit_id and not (status = 'failed' and trigger in ('weekly', 'manual'));
$$;

-- As before, and it goes on with the run the page shows.
create or replace function public.resume_run(p_public_id text, p_per_day integer)
returns text
language plpgsql
set search_path = ''
as $$
declare
  audit public.audits;
  run public.runs;
begin
  select * into audit from public.audits where public_id = p_public_id for update;
  if not found then
    return 'not_found';
  end if;
  select * into run from public.shown_runs(audit.id) order by started_at desc limit 1;
  if not exists (
      select from public.purchases
      where audit_id = audit.id and status in ('paid', 'active')
    )
    or not (
      audit.status = 'failed'
      or (
        audit.status = 'done' and run.trigger <> 'free'
        and (
          exists (select from public.answers where run_id = run.id and status = 'error')
          or not exists (select from public.fix_lists where run_id = run.id)
        )
      )
    )
  then
    return 'not_allowed';
  end if;
  if not public.hit_rate_limit('resume:' || audit.id, p_per_day) then
    return 'rate_limited';
  end if;

  -- New answers can change what to do first, so the list is written again.
  delete from public.fix_lists where run_id = run.id;

  -- What the failed tries cost stays counted.
  update public.runs
  set status = 'running',
      finished_at = null,
      cost_usd = cost_usd + (
        select coalesce(sum(answers.cost_usd), 0)
        from public.answers where answers.run_id = runs.id and answers.status = 'error'
      )
  where id = run.id;
  update public.answers
  set status = 'pending', error = null, cost_usd = 0
  where run_id = run.id and status = 'error';
  update public.audits
  set error_code = null,
      lease_worker = null,
      lease_until = null,
      status = case
        when audit.profile is null then 'reading'
        when exists (select from public.answers where run_id = run.id and status = 'pending')
          or exists (select from public.questions where audit_id = audit.id and tier = 'full')
          then 'running'
        else 'questions'
      end
  where id = audit.id;
  return 'resumed';
end;
$$;

-- As before, with what a tracker follows. Nothing of it is read for someone who has not paid.
create or replace function public.get_report(p_public_id text, p_full boolean)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', audit.id,
    'publicId', audit.public_id,
    'deviceHash', audit.device_hash,
    'domain', audit.domain,
    'url', audit.url,
    'givenName', audit.given_name,
    'description', audit.description,
    'profile', audit.profile,
    'profileCorrected', audit.profile_corrected_at is not null,
    -- The free run was finished before a later one could start.
    'status', case when run.is_latest then audit.status else 'done' end,
    'errorCode', case when run.is_latest then audit.error_code end,
    'isSample', audit.is_sample,
    'isBought', exists (select from public.purchases where audit_id = audit.id),
    'createdAt', audit.created_at,
    'runCount', (select count(*) from public.runs where audit_id = audit.id),
    'run', jsonb_build_object(
      'id', run.id, 'trigger', run.trigger, 'startedAt', run.started_at,
      'finishedAt', run.finished_at
    ),
    'questions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', question.id,
        'position', question.position,
        'text', question.text,
        'kind', question.kind,
        'answers', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', answer.id,
            'model', answer.model,
            'modelId', answer.model_id,
            'status', answer.status,
            'text', answer.answer_text,
            'mentioned', answer.mentioned,
            'position', answer.position,
            'competitors', answer.competitors,
            'sources', answer.sources
          ) order by answer.model)
          from public.answers as answer
          where answer.question_id = question.id and answer.run_id = run.id
        ), '[]')
      ) order by question.position)
      from public.questions as question
      where question.audit_id = audit.id and (p_full or question.tier = 'free')
    ), '[]'),
    'score', (
      select jsonb_build_object(
        'mentionedCount', score.mentioned_count,
        'answeredCount', score.answered_count,
        'perModel', score.per_model,
        'competitorShare', score.competitor_share,
        'topSources', score.top_sources
      )
      from public.scores as score where score.run_id = run.id
    ),
    'fixes', (select items from public.fix_lists where run_id = run.id),
    -- The last twelve finished checks, oldest first. The first ever is the full report itself.
    'checks', coalesce((
      select jsonb_agg(jsonb_build_object(
        'startedAt', recent.started_at,
        'mentionedCount', recent.mentioned_count,
        'answeredCount', recent.answered_count
      ) order by recent.started_at)
      from (
        select runs.started_at, scores.mentioned_count, scores.answered_count
        from public.runs join public.scores on scores.run_id = runs.id
        where p_full and runs.audit_id = audit.id and runs.trigger <> 'free'
          and runs.status = 'done'
        order by runs.started_at desc
        limit 12
      ) as recent
    ), '[]'),
    -- One that is late runs at the next daily call, so it is never shown as a day gone by.
    'nextCheckAt', case when p_full and audit.next_run_at is not null
      then greatest(audit.next_run_at, public.today_utc()) end,
    'failedCheckAt', case when p_full then (
      select max(started_at) from public.runs
      where audit_id = audit.id and status = 'failed' and trigger in ('weekly', 'manual')
        and started_at > run.started_at
    ) end,
    'checkedToday', p_full and exists (
      select from public.runs
      where audit_id = audit.id and trigger = 'manual' and status <> 'failed'
        and started_at >= public.today_utc()
    )
  )
  from public.audits as audit
  join lateral (
    select *, started_at = max(started_at) over () as is_latest
    from public.shown_runs(audit.id)
  ) as run on p_full or run.trigger = 'free'
  where audit.public_id = p_public_id
  order by run.started_at desc
  limit 1;
$$;

-- As before, with the Stripe customer, so a subscriber can be sent to their own billing page.
create or replace function public.get_purchases(p_public_id text)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', purchase.id,
    'product', purchase.product,
    'status', purchase.status,
    'deviceHash', purchase.device_hash,
    'customerId', purchase.stripe_customer_id
  )), '[]')
  from public.purchases as purchase
  join public.audits as audit on audit.id = purchase.audit_id
  where audit.public_id = p_public_id;
$$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
