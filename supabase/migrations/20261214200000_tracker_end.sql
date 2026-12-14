-- A cancelled tracker stays active until the month that was paid for is over. The page has to say
-- when that is, so the date is stored. Null means it goes on.
alter table public.purchases add column ends_at timestamptz;

-- As before, with the end date. It is always written, because a subscriber can change their mind.
-- Without the new argument it still works, so this migration can run before the new code does.
drop function public.update_subscription(text, text, text, text, timestamptz);
create function public.update_subscription(
  p_event_id text,
  p_event_type text,
  p_subscription_id text,
  p_status text,
  p_period_end timestamptz,
  p_ends_at timestamptz default null
)
returns text
language plpgsql
set search_path = ''
as $$
begin
  insert into public.stripe_events (event_id, type)
  values (p_event_id, p_event_type)
  on conflict (event_id) do nothing;
  if not found then
    return 'duplicate';
  end if;

  update public.purchases
  set status = p_status,
      current_period_end = coalesce(p_period_end, current_period_end),
      ends_at = p_ends_at
  where stripe_subscription_id = p_subscription_id;
  if not found then
    return 'unknown_subscription';
  end if;
  return 'applied';
end;
$$;

-- As before, with the end date.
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
    'customerId', purchase.stripe_customer_id,
    'endsAt', purchase.ends_at
  )), '[]')
  from public.purchases as purchase
  join public.audits as audit on audit.id = purchase.audit_id
  where audit.public_id = p_public_id;
$$;

revoke execute on function
  public.update_subscription(text, text, text, text, timestamptz, timestamptz)
from public, anon, authenticated;

grant execute on function
  public.update_subscription(text, text, text, text, timestamptz, timestamptz)
to service_role;
