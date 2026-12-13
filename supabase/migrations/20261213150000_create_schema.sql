-- Mentioned: every table, its access rules and the functions that must be one transaction.
--
-- Access in one paragraph: the browser never talks to the database. Our server does, with the
-- secret key (role service_role, which skips row level security). The publishable key (role anon)
-- can read and write nothing. A signed-in user may read their own audits and purchases.

-- Tables ---------------------------------------------------------------------------------------

create table public.audits (
  id uuid primary key default gen_random_uuid(),
  -- The only id that appears in a URL. Random, so a report cannot be guessed.
  public_id text not null unique check (length(public_id) = 16),
  -- Keyed hashes, never the raw cookie or address.
  device_hash text not null,
  ip_hash text not null,
  -- Set when someone pays: the hash of the private link that reopens the paid report.
  access_key_hash text,
  owner_id uuid references auth.users (id) on delete set null,
  domain text not null,
  url text,
  description text,
  profile jsonb,
  profile_source text not null default 'site' check (profile_source in ('site', 'described')),
  profile_corrected_at timestamptz,
  status text not null default 'reading'
    check (status in ('reading', 'questions', 'running', 'done', 'failed')),
  -- One of our own error codes, so the page can explain what happened. Never a raw message.
  error_code text,
  is_sample boolean not null default false,
  next_run_at timestamptz,
  created_at timestamptz not null default now()
);

create index audits_domain_created_at_idx on public.audits (domain, created_at desc);
create index audits_owner_id_idx on public.audits (owner_id) where owner_id is not null;
create index audits_next_run_at_idx on public.audits (next_run_at) where next_run_at is not null;

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  audit_id uuid not null references public.audits (id) on delete cascade,
  position integer not null check (position > 0),
  text text not null check (length(text) > 0),
  kind text not null check (kind in ('best_for', 'comparison', 'alternatives', 'local')),
  tier text not null check (tier in ('free', 'full')),
  unique (audit_id, position)
);

create table public.runs (
  id uuid primary key default gen_random_uuid(),
  audit_id uuid not null references public.audits (id) on delete cascade,
  trigger text not null check (trigger in ('free', 'full', 'weekly', 'manual')),
  status text not null default 'running' check (status in ('running', 'done', 'failed')),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  -- Everything the run cost beyond its answers: reading the site, writing questions, analysis.
  cost_usd numeric(12, 6) not null default 0 check (cost_usd >= 0)
);

create index runs_audit_id_idx on public.runs (audit_id, started_at desc);

create table public.answers (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.runs (id) on delete cascade,
  question_id uuid not null references public.questions (id) on delete cascade,
  model text not null check (model in ('chatgpt', 'claude', 'gemini')),
  model_id text not null,
  status text not null default 'pending' check (status in ('pending', 'running', 'ok', 'error')),
  -- When a worker took this answer, so one left behind by a dropped connection can be retaken.
  claimed_at timestamptz,
  answer_text text,
  mentioned boolean,
  position integer check (position > 0),
  competitors jsonb not null default '[]',
  sources jsonb not null default '[]',
  latency_ms integer check (latency_ms >= 0),
  tokens_in integer not null default 0 check (tokens_in >= 0),
  tokens_out integer not null default 0 check (tokens_out >= 0),
  searches integer not null default 0 check (searches >= 0),
  cost_usd numeric(12, 6) not null default 0 check (cost_usd >= 0),
  error text,
  cache_key text not null,
  created_at timestamptz not null default now(),
  -- A repeated request can never ask the same question twice in one run.
  unique (run_id, question_id, model),
  -- A finished answer has a text and a verdict. Nothing half-made can be counted.
  check (status <> 'ok' or (answer_text is not null and mentioned is not null))
);

create index answers_cache_key_idx on public.answers (cache_key) where status = 'ok';
create index answers_question_id_idx on public.answers (question_id);
create index answers_created_at_idx on public.answers (created_at);

create table public.scores (
  run_id uuid primary key references public.runs (id) on delete cascade,
  mentioned_count integer not null check (mentioned_count >= 0),
  answered_count integer not null check (answered_count >= mentioned_count),
  per_model jsonb not null default '{}',
  competitor_share jsonb not null default '[]',
  top_sources jsonb not null default '[]'
);

create table public.fix_lists (
  run_id uuid primary key references public.runs (id) on delete cascade,
  items jsonb not null
);

create table public.purchases (
  id uuid primary key default gen_random_uuid(),
  -- Restrict, not cascade: a payment record must outlive a careless delete.
  audit_id uuid not null references public.audits (id) on delete restrict,
  product text not null check (product in ('report', 'tracker')),
  device_hash text,
  email text,
  owner_id uuid references auth.users (id) on delete set null,
  stripe_checkout_session_id text not null unique,
  stripe_customer_id text,
  stripe_subscription_id text unique,
  status text not null check (status in ('paid', 'active', 'past_due', 'canceled')),
  current_period_end timestamptz,
  created_at timestamptz not null default now()
);

create index purchases_audit_id_idx on public.purchases (audit_id);
create index purchases_owner_id_idx on public.purchases (owner_id) where owner_id is not null;

create table public.stripe_events (
  event_id text primary key,
  type text not null,
  received_at timestamptz not null default now()
);

create table public.rate_limits (
  key text not null,
  window_start date not null,
  count integer not null check (count > 0),
  primary key (key, window_start)
);

-- Row level security ---------------------------------------------------------------------------

alter table public.audits enable row level security;
alter table public.questions enable row level security;
alter table public.runs enable row level security;
alter table public.answers enable row level security;
alter table public.scores enable row level security;
alter table public.fix_lists enable row level security;
alter table public.purchases enable row level security;
alter table public.stripe_events enable row level security;
alter table public.rate_limits enable row level security;

create policy "Owners read their own audits" on public.audits
  for select to authenticated using (owner_id = (select auth.uid()));

create policy "Owners read their own purchases" on public.purchases
  for select to authenticated using (owner_id = (select auth.uid()));

-- questions, runs, answers, scores, fix_lists, stripe_events and rate_limits have no policy on
-- purpose: only the server reads them, because what a viewer may see depends on what they paid for.
-- No table has an insert, update or delete policy: every write goes through the server.

-- Grants ---------------------------------------------------------------------------------------
-- Stated in full, because Supabase projects differ in what they grant by default.

revoke all on all tables in schema public from anon, authenticated;
grant select on public.audits, public.purchases to authenticated;
grant select, insert, update, delete on all tables in schema public to service_role;

-- Functions ------------------------------------------------------------------------------------

-- Counts one use of `p_key` today (UTC) and says whether it is still within `p_max`.
create function public.hit_rate_limit(p_key text, p_max integer)
returns boolean
language sql
set search_path = ''
as $$
  insert into public.rate_limits as existing (key, window_start, count)
  values (p_key, (now() at time zone 'utc')::date, 1)
  on conflict (key, window_start) do update set count = existing.count + 1
  returning count <= p_max;
$$;

-- Records a Stripe event and the purchase it pays for, together or not at all.
-- 'duplicate' means this event was already handled.
create function public.record_purchase(
  p_event_id text,
  p_event_type text,
  p_audit_id uuid,
  p_product text,
  p_device_hash text,
  p_email text,
  p_session_id text,
  p_customer_id text,
  p_subscription_id text,
  p_status text,
  p_period_end timestamptz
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

  insert into public.purchases (
    audit_id, product, device_hash, email, stripe_checkout_session_id,
    stripe_customer_id, stripe_subscription_id, status, current_period_end
  )
  values (
    p_audit_id, p_product, p_device_hash, p_email, p_session_id,
    p_customer_id, p_subscription_id, p_status, p_period_end
  )
  on conflict (stripe_checkout_session_id) do update
    set status = excluded.status,
        current_period_end = excluded.current_period_end;
  return 'applied';
end;
$$;

-- Records a Stripe event and the subscription change it describes, together or not at all.
create function public.update_subscription(
  p_event_id text,
  p_event_type text,
  p_subscription_id text,
  p_status text,
  p_period_end timestamptz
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
      current_period_end = coalesce(p_period_end, current_period_end)
  where stripe_subscription_id = p_subscription_id;
  if not found then
    return 'unknown_subscription';
  end if;
  return 'applied';
end;
$$;

revoke execute on function
  public.hit_rate_limit(text, integer),
  public.record_purchase(text, text, uuid, text, text, text, text, text, text, text, timestamptz),
  public.update_subscription(text, text, text, text, timestamptz)
from public, anon, authenticated;

grant execute on function
  public.hit_rate_limit(text, integer),
  public.record_purchase(text, text, uuid, text, text, text, text, text, text, text, timestamptz),
  public.update_subscription(text, text, text, text, timestamptz)
to service_role;
