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

## Team screens (milestone 4)

Sign in with a team username and password. The waiting screen checks for the start every five seconds while visible. Once live, follow the current hint, tap **Scan QR**, and point the camera at the printed checkpoint. Accepted scans unlock the next hint. After the final scan, follow the finish instruction and wait for the results.

On the admin event page, resolve any issues listed under **Before you can start**, then press **Start event** and confirm. Use **End event** and confirm when teams should stop scanning.

Before the event, open the Vercel HTTPS URL on both iOS Safari and Android Chrome. The in-app camera requires HTTPS on phones.

- Allow camera access and scan an expected checkpoint without using a shutter.
- Deny camera access, follow the displayed permission steps, and tap **Try again**.
- Use **Take a photo instead** with a printed QR code, then repeat with a photo without a QR code.
- Scan a checkpoint out of order and verify the message gives no information about where that checkpoint belongs.
- While logged out, open a QR link with the phone's native camera, log in, and verify the scan is processed automatically.
- Sign in on a second phone with the same team credentials and verify it shows the current hint or finish message.

## Admin: live dashboard and results (milestone 5)

- `/admin/events/[id]/live` fits team progress tiles and the latest 30 scans into one screen, with Teams and Feed tabs on phones. Open a tile for recent scans and live Advance or Reset controls. Resetting event progress clears all scans and team progress, keeps the setup, and returns the event to draft.
- `/admin/events/[id]/results` shows a projector-friendly podium, full finish ranking and unfinished teams. Both pages refresh every five seconds while the event is live and the tab is visible.

## Deploy

Push to GitHub, import in Vercel, add the four env vars (set `NEXT_PUBLIC_APP_URL` to the production URL).

## Tests

Run `npm run test:db` with Docker running. It applies all migrations to a temporary Postgres database, checks scan rules and live controls, and prints `ALL OK` on success.

- The correct checkpoint is accepted and advances the team.
- A wrong-order checkpoint is rejected without revealing checkpoint details.
- The final checkpoint finishes the team and records the finish time.
- A fast scan is accepted and flagged.
- Re-scanning an accepted checkpoint leaves progress unchanged.
