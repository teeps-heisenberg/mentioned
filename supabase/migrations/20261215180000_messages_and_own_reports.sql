-- Two ways back for someone without an account: a message to the owner, and a list of the reports
-- this browser started, bought or opened with a private link.

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  email text not null check (length(email) between 3 and 254),
  message text not null check (length(message) between 1 and 4000),
  -- The report it is about, as typed in an address. Not a foreign key: a message is kept as sent.
  report text check (length(report) = 16),
  created_at timestamptz not null default now()
);

create index messages_created_at_idx on public.messages (created_at desc);

-- No policy on purpose, as on the other tables that only the server reads and writes.
alter table public.messages enable row level security;
revoke all on public.messages from anon, authenticated;
grant select, insert, update, delete on public.messages to service_role;

-- Keeps a message, unless this network has sent enough for today.
create function public.save_message(
  p_ip_hash text,
  p_email text,
  p_message text,
  p_report text,
  p_per_day integer
)
returns text
language plpgsql
set search_path = ''
as $$
begin
  if not public.hit_rate_limit('message:' || p_ip_hash, p_per_day) then
    return 'rate_limited';
  end if;
  insert into public.messages (email, message, report) values (p_email, p_message, p_report);
  return 'saved';
end;
$$;

create function public.get_messages(p_limit integer)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', id, 'email', email, 'message', message, 'report', report, 'createdAt', created_at
  ) order by created_at desc), '[]')
  from (select * from public.messages order by created_at desc limit p_limit) as latest;
$$;

-- p_purchase_ids are purchases whose private link was opened here, checked by the server before.
-- The count comes from a paid run only for someone who may read that run.
create function public.get_own_reports(
  p_device_hash text,
  p_purchase_ids uuid[],
  p_limit integer
)
returns jsonb
language sql
stable
set search_path = ''
as $$
  with bought as (
    select audit_id, bool_or(product = 'tracker') as tracker
    from public.purchases
    where (device_hash = p_device_hash or id = any(p_purchase_ids))
      and status = case product when 'tracker' then 'active' else 'paid' end
    group by audit_id
  ), own as (
    select
      audit.id,
      audit.public_id,
      coalesce(audit.domain, audit.given_name) as name,
      audit.status,
      audit.created_at,
      bought.audit_id is not null as paid,
      coalesce(bought.tracker, false) as tracker
    from public.audits as audit
    left join bought on bought.audit_id = audit.id
    where audit.device_hash = p_device_hash or bought.audit_id is not null
    order by audit.created_at desc
    limit p_limit
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'publicId', own.public_id,
    'name', own.name,
    'status', own.status,
    'createdAt', own.created_at,
    'report', own.paid,
    'tracker', own.tracker,
    'mentioned', latest.mentioned_count,
    'answered', latest.answered_count
  ) order by own.created_at desc), '[]')
  from own
  left join lateral (
    select score.mentioned_count, score.answered_count
    from public.runs as run
    join public.scores as score on score.run_id = run.id
    where run.audit_id = own.id and run.status = 'done' and (own.paid or run.trigger = 'free')
    order by run.started_at desc
    limit 1
  ) as latest on true;
$$;

create index audits_device_hash_idx on public.audits (device_hash, created_at desc);
create index purchases_device_hash_idx on public.purchases (device_hash);

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
