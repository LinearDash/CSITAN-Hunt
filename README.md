# CSITAN Hunt

QR treasure hunt web app for CSITAN. Next.js + Supabase. Full spec: `CSITAN-Hunt-Handover.md`.

## Run locally

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in the four values (Supabase dashboard, Project Settings, API).
3. Set up the database (once, see below).
4. `npm run dev`, open http://localhost:3000

| Variable | Notes |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Public |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only. Never put it in client code or commit it. |
| `NEXT_PUBLIC_APP_URL` | Base URL embedded in QR codes |

## Database setup

1. Run `supabase/reset_all.sql` in the Supabase SQL editor (wipes everything), then delete the `hints` storage bucket in the dashboard.
2. Apply the migration: paste `supabase/migrations/20261203000000_foundation.sql` into the SQL editor and run it.
   (Or with the Supabase CLI: `supabase link` then `supabase db push`.)

## Create an admin

`npm run create-admin` asks for an email and password, then creates a confirmed user with `is_admin = true`.
Run it again to add more admins. Log in at `/login` with that email.

## Deploy

Push to GitHub, import in Vercel, add the four env vars (set `NEXT_PUBLIC_APP_URL` to the production URL).
