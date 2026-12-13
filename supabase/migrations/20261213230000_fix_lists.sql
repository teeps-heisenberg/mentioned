-- What to fix first: a short list for each paid run, written after its last answer.

-- Saves the list. Without one (p_items is null) only what the failed try cost is kept, and the
-- report finishes anyway: the answers are worth reading without it.
create function public.save_fixes(
  p_audit_id uuid, p_worker uuid, p_run_id uuid, p_items jsonb, p_cost numeric
)
returns boolean
language plpgsql
set search_path = ''
as $$
begin
  if not public.renew_lease(p_audit_id, p_worker) then
    return false;
  end if;
  if p_items is not null then
    insert into public.fix_lists (run_id, items) values (p_run_id, p_items)
    on conflict (run_id) do update set items = excluded.items;
  end if;
  update public.runs set cost_usd = cost_usd + p_cost where id = p_run_id;
  return true;
end;
$$;

-- As before, and now also for a run that has its answers but no list.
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

-- As before, with the list. A free run never has one.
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
    'fixes', (select items from public.fix_lists where run_id = run.id)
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
