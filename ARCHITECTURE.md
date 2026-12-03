# Architecture

## Folders

- `app/` pages (Next.js App Router). `app/login` is the only page so far.
- `lib/supabase/` three clients: `client.ts` (browser), `server.ts` (server, as the user; plus a service-role client for admin-only server code).
- `proxy.ts` refreshes the session on every request and redirects logged-out visitors to `/login`.
- `scripts/create-admin.ts` interactive admin creation.
- `supabase/migrations/` the schema. `supabase/reset_all.sql` wipes a project.

## Roles

`profiles.is_admin = true` means admin, otherwise team. Only `display_name` is editable by users (column grants).
Teams log in as `username@hunt.local`; the login form adds the suffix.

## Tables

`profiles`, `events`, `checkpoints`, `routes`, `route_steps`, `teams`, `scans`. See the migration; it is short and commented.

## Access rules

- Admins: full access to every table through RLS (`is_admin()`).
- Teams: no direct table access at all. They will use security-definer functions (milestone 4), so they can never read other checkpoints' hints or tokens.
- Hint photos: public `hints` storage bucket, admin-only writes, uuid file names.

## Scan flow

Added in milestone 4 (one database function holds all the rules).
