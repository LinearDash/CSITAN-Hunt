-- DESTRUCTIVE: wipes ALL app data, ALL auth users and the public schema of this Supabase project.
-- Run once in the Supabase SQL editor. There is no undo. Back up anything you care about first.

-- 1. Remove the signup trigger on auth.users (it points at a public function).
drop trigger if exists on_auth_user_created on auth.users;

-- 2. Remove every user (cascades to identities, sessions, etc.).
delete from auth.users;

-- 3. Remove the old hint-photo storage policies.
drop policy if exists "Authenticated users can upload hint photos" on storage.objects;
drop policy if exists "Anyone can view hint photos" on storage.objects;
drop policy if exists "Authenticated users can delete hint photos" on storage.objects;

-- 4. Drop the whole public schema (tables, types, functions, policies) and recreate it empty.
drop schema public cascade;
create schema public;

grant usage on schema public to postgres, anon, authenticated, service_role;
grant all on schema public to postgres, service_role;
alter default privileges in schema public grant all on tables to postgres, anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to postgres, anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to postgres, anon, authenticated, service_role;

-- 5. Forget applied-migration history (only exists if you used the Supabase CLI).
do $$
begin
  if to_regclass('supabase_migrations.schema_migrations') is not null then
    delete from supabase_migrations.schema_migrations;
  end if;
end $$;

-- MANUAL STEP: Supabase blocks deleting storage files from SQL.
-- Dashboard -> Storage -> delete the "hints" bucket (empty it first if asked).
