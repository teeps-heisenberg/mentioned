-- Every purchase made for one report, for deciding what a viewer may see. Holds device hashes, so
-- only the server may call it.
create function public.get_purchases(p_public_id text)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', purchase.id,
    'product', purchase.product,
    'status', purchase.status,
    'deviceHash', purchase.device_hash
  )), '[]')
  from public.purchases as purchase
  join public.audits as audit on audit.id = purchase.audit_id
  where audit.public_id = p_public_id;
$$;

revoke execute on function public.get_purchases(text) from public, anon, authenticated;
grant execute on function public.get_purchases(text) to service_role;
