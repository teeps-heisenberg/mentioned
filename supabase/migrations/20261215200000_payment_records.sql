-- What we believe about payments, for the daily comparison with Stripe. Stripe is right when the two
-- differ. Only reads, and only the server may call it.

-- Everything bought after p_since, and every tracker that is still running, however old.
create function public.get_payment_records(p_since timestamptz)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'sessionId', stripe_checkout_session_id,
    'subscriptionId', stripe_subscription_id,
    'status', status,
    'endsAt', ends_at
  ) order by created_at), '[]')
  from public.purchases
  where created_at >= p_since
    or (product = 'tracker' and status in ('active', 'past_due'));
$$;

revoke execute on function public.get_payment_records(timestamptz) from public, anon, authenticated;
grant execute on function public.get_payment_records(timestamptz) to service_role;
