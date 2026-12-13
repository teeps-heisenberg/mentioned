-- Everything the server does to a report, one function per action, each one transaction.
--
-- One worker at a time runs a report. It holds a short lease, renews it while it works, and every
-- write checks the lease first. So two open tabs never ask the same question twice, a crashed
-- worker is replaced within seconds, and a worker that was replaced can no longer write.

-- Changes to the first version of the tables -----------------------------------------------------

alter table public.audits
  -- A business can be described by someone who has no website.
  alter column domain drop not null,
  add column given_name text,
  add column lease_worker uuid,
  add column lease_until timestamptz,
  add check (domain is not null or given_name is not null);

-- The lease replaces taking answers one by one, and reports are reused whole, not answer by answer.
alter table public.answers
  drop column claimed_at,
  drop column cache_key,
  drop constraint answers_status_check,
  add constraint answers_status_check check (status in ('pending', 'ok', 'error'));

create index runs_started_at_idx on public.runs (started_at);

-- Creating and restarting ------------------------------------------------------------------------

-- Whether today's model spend (UTC) is still under the limit.
create function public.budget_left(p_daily_budget numeric)
returns boolean
language sql
stable
set search_path = ''
as $$
  with today as (select date_trunc('day', now(), 'utc') as starts_at)
  select p_daily_budget > (
    (select coalesce(sum(cost_usd), 0) from public.runs, today where started_at >= starts_at)
    + (select coalesce(sum(cost_usd), 0) from public.answers, today where created_at >= starts_at)
  );
$$;

-- Returns the report to open, or why there is none. A site that was already checked today opens
-- the same report, which costs nothing and does not use up one of the visitor's free checks.
create function public.create_audit(
  p_public_id text,
  p_device_hash text,
  p_ip_hash text,
  p_domain text,
  p_url text,
  p_name text,
  p_description text,
  p_per_day integer,
  p_daily_budget numeric
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  existing_public_id text;
  new_id uuid;
begin
  if p_url is not null then
    -- Two visitors typing the same site at the same moment get one report.
    perform pg_advisory_xact_lock(hashtextextended('audit:' || p_domain, 0));
    select public_id into existing_public_id
    from public.audits
    where domain = p_domain
      and created_at >= date_trunc('day', now(), 'utc')
      and status <> 'failed'
      and profile_source = 'site'
      and not is_sample
    order by created_at desc
    limit 1;
    if existing_public_id is not null then
      return jsonb_build_object('result', 'reused', 'publicId', existing_public_id);
    end if;
  end if;

  if not public.budget_left(p_daily_budget) then
    return jsonb_build_object('result', 'budget_reached');
  end if;
  if not public.hit_rate_limit('audit:' || p_ip_hash, p_per_day) then
    return jsonb_build_object('result', 'rate_limited');
  end if;

  insert into public.audits (
    public_id, device_hash, ip_hash, domain, url, given_name, description, profile_source
  )
  values (
    p_public_id, p_device_hash, p_ip_hash, p_domain, p_url, p_name, p_description,
    case when p_url is null then 'described' else 'site' end
  )
  returning id into new_id;
  insert into public.runs (audit_id, trigger) values (new_id, 'free');
  return jsonb_build_object('result', 'created', 'publicId', p_public_id);
end;
$$;

-- Starts the free part of a report again: after a failure, or with the owner's own description.
-- Only the device that made the report can do it, a few times at most, and never once a paid or
-- weekly run exists. A description can correct a profile we showed once.
create function public.restart_audit(
  p_public_id text,
  p_device_hash text,
  p_name text,
  p_description text,
  p_max_runs integer,
  p_daily_budget numeric
)
returns text
language plpgsql
set search_path = ''
as $$
declare
  audit public.audits;
  is_description boolean := p_description is not null;
begin
  select * into audit from public.audits where public_id = p_public_id for update;
  if not found then
    return 'not_found';
  end if;
  if audit.device_hash <> p_device_hash
    or audit.is_sample
    or (not is_description and audit.status <> 'failed')
    or (is_description and audit.status <> 'failed' and audit.profile_corrected_at is not null)
    or (select count(*) from public.runs where audit_id = audit.id) >= p_max_runs
    or exists (select from public.runs where audit_id = audit.id and trigger <> 'free')
    or exists (select from public.purchases where audit_id = audit.id)
  then
    return 'not_allowed';
  end if;
  if not public.budget_left(p_daily_budget) then
    return 'budget_reached';
  end if;

  -- The old questions and answers go, but what they cost stays counted.
  update public.runs
  set status = 'failed',
      finished_at = coalesce(finished_at, now()),
      cost_usd = cost_usd + (
        select coalesce(sum(answers.cost_usd), 0)
        from public.answers where answers.run_id = runs.id
      )
  where audit_id = audit.id;
  delete from public.questions where audit_id = audit.id;
  delete from public.scores using public.runs
  where scores.run_id = runs.id and runs.audit_id = audit.id;

  update public.audits
  set status = 'reading',
      error_code = null,
      lease_worker = null,
      lease_until = null,
      given_name = case when is_description then p_name else given_name end,
      description = case when is_description then p_description else description end,
      profile_source = case when is_description then 'described' else profile_source end,
      profile_corrected_at = case
        when is_description and audit.profile is not null then now()
        else profile_corrected_at
      end,
      profile = case when is_description then null else profile end
  where id = audit.id;
  insert into public.runs (audit_id, trigger) values (audit.id, 'free');
  return 'restarted';
end;
$$;

-- The worker's lease -----------------------------------------------------------------------------

create function public.take_lease(p_audit_id uuid, p_worker uuid)
returns boolean
language plpgsql
set search_path = ''
as $$
begin
  update public.audits
  set lease_worker = p_worker, lease_until = now() + interval '30 seconds'
  where id = p_audit_id
    and status not in ('done', 'failed')
    and (lease_until is null or lease_until < now() or lease_worker = p_worker);
  return found;
end;
$$;

create function public.renew_lease(p_audit_id uuid, p_worker uuid)
returns boolean
language plpgsql
set search_path = ''
as $$
begin
  update public.audits
  set lease_until = now() + interval '30 seconds'
  where id = p_audit_id and lease_worker = p_worker;
  return found;
end;
$$;

create function public.release_lease(p_audit_id uuid, p_worker uuid)
returns void
language sql
set search_path = ''
as $$
  update public.audits
  set lease_worker = null, lease_until = null
  where id = p_audit_id and lease_worker = p_worker;
$$;

-- The worker's writes: each returns false, and writes nothing, when the lease was lost -----------

create function public.save_profile(
  p_audit_id uuid, p_worker uuid, p_run_id uuid, p_profile jsonb, p_cost numeric
)
returns boolean
language plpgsql
set search_path = ''
as $$
begin
  if not public.renew_lease(p_audit_id, p_worker) then
    return false;
  end if;
  update public.audits set profile = p_profile, status = 'questions' where id = p_audit_id;
  update public.runs set cost_usd = cost_usd + p_cost where id = p_run_id;
  return true;
end;
$$;

-- Saves the questions together with one waiting answer per question and assistant.
create function public.save_questions(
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
  with added as (
    insert into public.questions (audit_id, position, text, kind, tier)
    select p_audit_id, item.position, item.value ->> 'text', item.value ->> 'kind', 'free'
    from jsonb_array_elements(p_questions) with ordinality as item (value, position)
    returning id
  )
  insert into public.answers (run_id, question_id, model, model_id)
  select p_run_id, added.id, model.value ->> 'name', model.value ->> 'modelId'
  from added cross join jsonb_array_elements(p_models) as model (value);
  update public.audits set status = 'running' where id = p_audit_id;
  update public.runs set cost_usd = cost_usd + p_cost where id = p_run_id;
  return true;
end;
$$;

create function public.save_answer(
  p_audit_id uuid, p_worker uuid, p_answer_id uuid, p_answer jsonb
)
returns boolean
language plpgsql
set search_path = ''
as $$
begin
  if not public.renew_lease(p_audit_id, p_worker) then
    return false;
  end if;
  update public.answers
  set status = p_answer ->> 'status',
      answer_text = p_answer ->> 'text',
      mentioned = (p_answer ->> 'mentioned')::boolean,
      position = (p_answer ->> 'position')::integer,
      competitors = p_answer -> 'competitors',
      sources = p_answer -> 'sources',
      latency_ms = (p_answer ->> 'latencyMs')::integer,
      tokens_in = (p_answer ->> 'tokensIn')::integer,
      tokens_out = (p_answer ->> 'tokensOut')::integer,
      searches = (p_answer ->> 'searches')::integer,
      cost_usd = (p_answer ->> 'costUsd')::numeric,
      error = p_answer ->> 'error'
  where id = p_answer_id and status = 'pending';
  return true;
end;
$$;

create function public.finish_run(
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
  return true;
end;
$$;

create function public.fail_run(
  p_audit_id uuid, p_worker uuid, p_run_id uuid, p_error_code text, p_cost numeric
)
returns boolean
language plpgsql
set search_path = ''
as $$
begin
  if not public.renew_lease(p_audit_id, p_worker) then
    return false;
  end if;
  update public.runs
  set status = 'failed', finished_at = now(), cost_usd = cost_usd + p_cost
  where id = p_run_id;
  update public.audits
  set status = 'failed', error_code = p_error_code, lease_worker = null, lease_until = null
  where id = p_audit_id;
  return true;
end;
$$;

-- Reading ----------------------------------------------------------------------------------------

-- Everything about a report and its latest run, in one read. The server decides what of it a
-- viewer gets; this never goes to a browser as it is.
create function public.get_report(p_public_id text)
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
    'status', audit.status,
    'errorCode', audit.error_code,
    'isSample', audit.is_sample,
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
      from public.questions as question where question.audit_id = audit.id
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
    select * from public.runs
    where runs.audit_id = audit.id order by runs.started_at desc limit 1
  ) as run on true
  where audit.public_id = p_public_id;
$$;

-- Grants -----------------------------------------------------------------------------------------

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
