-- CSITAN Hunt: foundation schema.
-- Teams get NO direct table access. They read and write only through
-- security-definer functions added in milestone 4. Admins get full access via RLS.

-- ---------- helpers ----------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  is_admin boolean not null default false
);

-- True when the calling user is an admin. security definer so it can read
-- profiles without recursing through profiles' own RLS policy.
create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;

-- Every new auth user gets a profile row (is_admin defaults to false).
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, new.raw_user_meta_data ->> 'display_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- tables ----------

create table public.events (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  status text not null default 'draft' check (status in ('draft', 'live', 'ended')),
  finish_instruction text,
  min_scan_interval_seconds int not null default 60 check (min_scan_interval_seconds >= 0),
  started_at timestamptz,
  ended_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.checkpoints (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  name text not null,
  hint_text text not null default '',
  hint_photo_url text,
  -- Two random UUIDs joined: about 244 random bits. Never guessable.
  scan_token text not null unique
    default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  is_final boolean not null default false,
  created_at timestamptz not null default now()
);

-- At most one final checkpoint per event. "Exactly one" is checked at Start.
create unique index one_final_per_event on public.checkpoints (event_id) where is_final;

create table public.routes (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create table public.route_steps (
  route_id uuid not null references public.routes (id) on delete cascade,
  checkpoint_id uuid not null references public.checkpoints (id) on delete cascade,
  step_order int not null check (step_order >= 0),
  primary key (route_id, checkpoint_id),
  unique (route_id, step_order) deferrable initially deferred
);

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null unique references auth.users (id) on delete cascade,
  display_name text not null,
  route_id uuid references public.routes (id) on delete set null,
  current_step_index int not null default 0,
  finished_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.scans (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams (id) on delete cascade,
  checkpoint_id uuid references public.checkpoints (id) on delete cascade, -- null for unknown codes
  scanned_at timestamptz not null default now(),
  status text not null check (status in ('accepted', 'duplicate', 'wrong_order', 'unknown')),
  flagged boolean not null default false
);

create index on public.checkpoints (event_id);
create index on public.routes (event_id);
create index on public.teams (event_id);
create index on public.scans (team_id, scanned_at desc);

-- ---------- row level security ----------

alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.checkpoints enable row level security;
alter table public.routes enable row level security;
alter table public.route_steps enable row level security;
alter table public.teams enable row level security;
alter table public.scans enable row level security;

-- profiles: you see your own row, admins see all. Only display_name is editable.
create policy profiles_select on public.profiles for select
  using (id = auth.uid() or public.is_admin());
create policy profiles_update_own on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from anon, authenticated;
grant update (display_name) on public.profiles to authenticated;
revoke insert, delete on public.profiles from anon, authenticated;

-- Everything else: admins only.
create policy admin_all on public.events for all using (public.is_admin()) with check (public.is_admin());
create policy admin_all on public.checkpoints for all using (public.is_admin()) with check (public.is_admin());
create policy admin_all on public.routes for all using (public.is_admin()) with check (public.is_admin());
create policy admin_all on public.route_steps for all using (public.is_admin()) with check (public.is_admin());
create policy admin_all on public.teams for all using (public.is_admin()) with check (public.is_admin());
create policy admin_all on public.scans for all using (public.is_admin()) with check (public.is_admin());

-- Anonymous users get nothing.
revoke all on all tables in schema public from anon;

-- ---------- storage: hint photos ----------
-- Public bucket (teams view photos by URL). Only admins can write.
-- Use unguessable file names (uuid) when uploading.

insert into storage.buckets (id, name, public) values ('hints', 'hints', true)
on conflict (id) do nothing;

create policy hints_admin_insert on storage.objects for insert
  with check (bucket_id = 'hints' and public.is_admin());
create policy hints_admin_update on storage.objects for update
  using (bucket_id = 'hints' and public.is_admin());
create policy hints_admin_delete on storage.objects for delete
  using (bucket_id = 'hints' and public.is_admin());
