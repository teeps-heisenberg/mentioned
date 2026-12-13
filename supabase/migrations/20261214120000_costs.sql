-- What the costs page reads. Everything here only reads, and only the server may call it.

-- What the models cost today (UTC). One definition, for the daily limit and for the page.
create function public.spent_today()
returns numeric
language sql
stable
set search_path = ''
as $$
  with today as (select date_trunc('day', now(), 'utc') as starts_at)
  select
    (select coalesce(sum(cost_usd), 0) from public.runs, today where started_at >= starts_at)
    + (select coalesce(sum(cost_usd), 0) from public.answers, today where created_at >= starts_at);
$$;

create or replace function public.budget_left(p_daily_budget numeric)
returns boolean
language sql
stable
set search_path = ''
as $$
  select p_daily_budget > public.spent_today();
$$;

-- Costs and sales of the last p_days days, and the p_reports reports that were worked on last.
create function public.get_costs(p_days integer, p_reports integer)
returns jsonb
language sql
stable
set search_path = ''
as $$
  with recent as (
    select
      run.id,
      -- A weekly check and one by hand do the same work, so they are one kind.
      case when run.trigger in ('weekly', 'manual') then 'check' else run.trigger end as kind,
      run.status,
      run.cost_usd + coalesce(
        (select sum(cost_usd) from public.answers where run_id = run.id), 0
      ) as cost
    from public.runs as run
    where run.started_at >= now() - make_interval(days => p_days)
  ), kinds as (
    select
      kind,
      count(*) filter (where status = 'done') as finished,
      count(*) filter (where status = 'failed') as failed,
      -- A run that stopped half way would make the average look better than it is.
      round(avg(cost) filter (where status = 'done'), 6) as average,
      max(cost) filter (where status = 'done') as highest,
      sum(cost) as total
    from recent group by kind
  ), assistants as (
    select
      answer.model,
      count(*) as asked,
      count(*) filter (where answer.status = 'error') as failed,
      round(avg(answer.searches), 2) as searches,
      round(avg(answer.cost_usd), 6) as average,
      sum(answer.cost_usd) as total
    from public.answers as answer join recent on recent.id = answer.run_id
    -- An answer kept from the free check was copied at no cost. It was not asked again.
    where answer.status = 'error' or (answer.status = 'ok' and answer.cost_usd > 0)
    group by answer.model
  ), latest as (
    select
      audit.public_id,
      coalesce(audit.domain, audit.given_name) as name,
      max(run.started_at) as worked_on,
      sum(run.cost_usd + spent.answers) filter (where run.trigger = 'free') as free,
      sum(run.cost_usd + spent.answers) filter (where run.trigger <> 'free') as paid,
      (
        select coalesce(jsonb_agg(distinct purchase.product), '[]')
        from public.purchases as purchase where purchase.audit_id = audit.id
      ) as bought
    from public.audits as audit
    join public.runs as run on run.audit_id = audit.id
    cross join lateral (
      select coalesce(sum(cost_usd), 0) as answers from public.answers where run_id = run.id
    ) as spent
    group by audit.id
    order by worked_on desc
    limit p_reports
  )
  select jsonb_build_object(
    'today', public.spent_today(),
    'spent', (select coalesce(sum(cost), 0) from recent),
    'sold', (
      select jsonb_build_object(
        'report', count(*) filter (where product = 'report'),
        'tracker', count(*) filter (where product = 'tracker')
      )
      from public.purchases where created_at >= now() - make_interval(days => p_days)
    ),
    'trackers', (
      select count(*) from public.purchases where product = 'tracker' and status = 'active'
    ),
    'runs', (
      select coalesce(jsonb_agg(to_jsonb(kinds) order by array_position(
        array['free', 'full', 'check'], kinds.kind
      )), '[]') from kinds
    ),
    'models', (
      select coalesce(jsonb_agg(to_jsonb(assistants) order by assistants.model), '[]')
      from assistants
    ),
    'reports', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'publicId', public_id,
        'name', name,
        'workedOn', worked_on,
        'free', coalesce(free, 0),
        'paid', coalesce(paid, 0),
        'bought', bought
      ) order by worked_on desc), '[]') from latest
    )
  );
$$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
