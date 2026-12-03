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
2. Apply every file in `supabase/migrations/` in name order: paste each into the SQL editor and run it.
   (Or with the Supabase CLI: `supabase link` then `supabase db push`.)

## Create an admin

`npm run create-admin` asks for an email and password, then creates a confirmed user with `is_admin = true`.
Run it again to add more admins. Log in at `/login` with that email.

## Admin: setting up an event (milestone 2)

Log in, create an event, then on the event page: add checkpoints (name, hint, optional photo), mark exactly one as final,
add routes and reorder steps with the arrows (the final checkpoint stays last). Use "QR print page" and the browser's Print.
Set `NEXT_PUBLIC_APP_URL` to the production URL before printing QR codes.
Once an event is not `draft`, checkpoints, routes and route order are locked; hints and photos stay editable.

## Admin: teams (milestone 3)

Event page, "Teams": create 1-60 teams at a time (usernames `team01`, `team02`, ... continuing the numbering, because usernames are unique across all events).
The credential slips appear right after creation. Print them then: passwords are not stored anywhere, so if lost use "Reset" next to the team to issue a new one.
Assign routes per team or with "Assign evenly". Assignments lock once the event is not `draft`.
Deleting an event also deletes its team logins.

## Deploy

Push to GitHub, import in Vercel, add the four env vars (set `NEXT_PUBLIC_APP_URL` to the production URL).

## Tests

Run `npm run test:db` with Docker running. It applies the migrations to a temporary Postgres database and tests the scan rules.

- The correct checkpoint is accepted and advances the team.
- A wrong-order checkpoint is rejected without revealing checkpoint details.
- The final checkpoint finishes the team and records the finish time.
- A fast scan is accepted and flagged.
- Re-scanning an accepted checkpoint leaves progress unchanged.
