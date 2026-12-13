-- The full report: the same five questions plus fifteen more, on three assistants.
--
-- It is a second run of the same report. The payment itself creates it, in the transaction that
-- stores the purchase, so there is no moment where someone has paid and nothing is under way.

-- Starting ---------------------------------------------------------------------------------------

-- Starts the full run once: after a purchase, when the free part is finished and no paid run
-- exists. Safe to call at any time.
create function public.start_full_run(p_audit_id uuid)
returns void
language plpgsql
set search_path = ''
as $$
declare
  free_run uuid;
  full_run uuid;
begin
  perform from public.audits where id = p_audit_id and status = 'done' for update;
  if not found
    or exists (select from public.runs where audit_id = p_audit_id and trigger <> 'free')
    or not exists (
      select from public.purchases
      where audit_id = p_audit_id and status in ('paid', 'active')
    )
  then
    return;
  end if;

  select id into free_run from public.runs
  where audit_id = p_audit_id order by started_at desc limit 1;
  insert into public.runs (audit_id, trigger) values (p_audit_id, 'full') returning id into full_run;

  -- Answers we already have are not bought twice. Their cost stays with the free run. One that
  -- failed is left out, so it is asked again.
  insert into public.answers (
    run_id, question_id, model, model_id, status, answer_text, mentioned, position,
    competitors, sources, latency_ms
  )
  select
    full_run, question_id, model, model_id, status, answer_text, mentioned, position,
    competitors, sources, latency_ms
  from public.answers where run_id = free_run and status = 'ok';

  update public.audits set status = 'questions', error_code = null where id = p_audit_id;
end;
$$;

create function public.purchase_starts_full_run()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform public.start_full_run(new.audit_id);
  return null;
end;
$$;

create trigger purchase_starts_full_run
after insert or update of status on public.purchases
for each row execute function public.purchase_starts_full_run();

-- Lets a buyer finish a run that stopped, or ask again only what could not be checked.
create function public.resume_run(p_public_id text, p_per_day integer)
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
  select * into run from public.runs
  where audit_id = audit.id order by started_at desc limit 1;
  if not exists (
      select from public.purchases
      where audit_id = audit.id and status in ('paid', 'active')
    )
    or not (
      audit.status = 'failed'
      or (
        audit.status = 'done' and run.trigger <> 'free'
        and exists (select from public.answers where run_id = run.id and status = 'error')
      )
    )
  then
    return 'not_allowed';
  end if;
  if not public.hit_rate_limit('resume:' || audit.id, p_per_day) then
    return 'rate_limited';
  end if;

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
          then 'running'
        else 'questions'
      end
  where id = audit.id;
  return 'resumed';
end;
$$;

-- The worker's writes, now for both kinds of run -------------------------------------------------

-- Adds questions after the ones that exist, and one waiting answer for every question and
-- assistant that this run does not have yet.
create or replace function public.save_questions(
  p_audit_id uuid, p_worker uuid, p_run_id uuid, p_questions jsonb, p_models jsonb, p_cost numeric
)
returns boolean
language plpgsql
set search_path = ''
as $$
begin
  if not public.renew_lease(p_audit_id, p_worker) then
    return false;
  end if;
  insert into public.questions (audit_id, position, text, kind, tier)
  select
    p_audit_id,
    item.position + (
      select coalesce(max(position), 0) from public.questions where audit_id = p_audit_id
    ),
    item.value ->> 'text',
    item.value ->> 'kind',
    (select case when trigger = 'free' then 'free' else 'full' end
     from public.runs where id = p_run_id)
  from jsonb_array_elements(p_questions) with ordinality as item (value, position);

  insert into public.answers (run_id, question_id, model, model_id)
  select p_run_id, question.id, model.value ->> 'name', model.value ->> 'modelId'
  from public.questions as question cross join jsonb_array_elements(p_models) as model (value)
  where question.audit_id = p_audit_id
  on conflict (run_id, question_id, model) do nothing;

  update public.audits set status = 'running' where id = p_audit_id;
  update public.runs set cost_usd = cost_usd + p_cost where id = p_run_id;
  return true;
end;
$$;

create or replace function public.finish_run(
  p_audit_id uuid, p_worker uuid, p_run_id uuid, p_score jsonb
)
returns boolean
language plpgsql
set search_path = ''
as $$
begin
  if not public.renew_lease(p_audit_id, p_worker) then
    return false;
  end if;
  -- A run that asked its failed questions again already has a score.
  delete from public.scores where run_id = p_run_id;
  insert into public.scores (
    run_id, mentioned_count, answered_count, per_model, competitor_share, top_sources
  )
  values (
    p_run_id,
    (p_score ->> 'mentionedCount')::integer,
    (p_score ->> 'answeredCount')::integer,
    p_score -> 'perModel',
    p_score -> 'competitorShare',
    p_score -> 'topSources'
  );
  update public.runs set status = 'done', finished_at = now() where id = p_run_id;
  update public.audits
  set status = 'done', lease_worker = null, lease_until = null
  where id = p_audit_id;
  -- A payment can arrive while the owner is having the free part made again.
  perform public.start_full_run(p_audit_id);
  return true;
end;
$$;

-- Reading ----------------------------------------------------------------------------------------

-- Everything about a report and one of its runs, in one read. Without p_full it is the free run
-- and the free questions, whatever was paid for since. So what a viewer has not paid for does not
-- even reach our server, let alone the page.
drop function public.get_report(text);
create function public.get_report(p_public_id text, p_full boolean)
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
    )
  )
  from public.audits as audit
  join lateral (
    select *, started_at = max(started_at) over () as is_latest
    from public.runs where runs.audit_id = audit.id
  ) as run on p_full or run.trigger = 'free'
  where audit.public_id = p_public_id
  order by run.started_at desc
  limit 1;
$$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
