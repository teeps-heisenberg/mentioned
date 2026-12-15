-- The daily limit now also counts what reports under way are going to cost.
--
-- Their cost is only known when the answers are in. Before this, a hundred reports started in the
-- same minute all saw an empty day, and the limit held none of them back.

-- As before, with a reserve for each run that is being worked on: 15 cents for a free one and 75
-- for a paid one, a little over what they were measured to cost. A report that nobody opened stops
-- counting after ten minutes. The lock makes requests at the same moment wait for each other.
create or replace function public.budget_left(p_daily_budget numeric)
returns boolean
language plpgsql
volatile
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('daily budget', 0));
  return p_daily_budget > public.spent_today() + (
    select coalesce(sum(case when run.trigger = 'free' then 0.15 else 0.75 end), 0)
    from public.runs as run
    join public.audits as audit on audit.id = run.audit_id
    where run.status = 'running'
      and (run.started_at > now() - interval '10 minutes' or audit.lease_until > now())
  );
end;
$$;

revoke execute on function public.budget_left(numeric) from public, anon, authenticated;
grant execute on function public.budget_left(numeric) to service_role;
