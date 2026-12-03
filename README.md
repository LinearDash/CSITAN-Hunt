# CSITAN Hunt

CSITAN's QR treasure hunt runs on Next.js and Supabase. Organisers set up the event, print checkpoint QR codes and team credentials, then monitor progress and show results. Teams sign in on their phones, follow hints and scan checkpoints in order.

## Run locally

Run `npm install`, copy `.env.example` to `.env.local`, and fill in the four variables below. For a new Supabase project, apply the migrations and create an admin as described in the checklist. Run `npm run dev` and open http://localhost:3000.

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase public anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only key used to manage auth accounts. Keep it out of client code and Git. |
| `NEXT_PUBLIC_APP_URL` | Base URL embedded in QR codes. Use http://localhost:3000 for local development. |

## Deploy to Vercel

1. Import the Git repository in Vercel.
2. Set all four variables above for Production. Set `NEXT_PUBLIC_APP_URL` to the exact production URL.
3. Deploy, then open the production URL over HTTPS. Redeploy after changing `NEXT_PUBLIC_APP_URL` and reprint any QR codes that pointed to the old address.

## Event-day checklist

### Before the event

- [ ] Wake the Supabase project and verify it responds.
- [ ] For initial setup, apply these files in `supabase/migrations/` in order, using the SQL editor or a linked Supabase CLI.
  1. `20261203000000_foundation.sql`
  2. `20261203000100_admin_setup.sql`
  3. `20261203000200_teams.sql`
  4. `20261203000300_gameplay.sql`
  5. `20261203000400_route_shuffle.sql`
  6. `20261203000500_live_control.sql`
- [ ] Verify the four environment variables above. Confirm the Vercel production URL matches `NEXT_PUBLIC_APP_URL`.
- [ ] Run `npm run create-admin` with the local environment configured. Enter an email and password, then use them at `/login`.
- [ ] Create a draft event. Add checkpoints with hints and an optional photo, mark one checkpoint final, create routes, then create teams and assign routes.
- [ ] Print the QR page and the credential slips. Print the slips when the accounts are created. To recover a lost password, use Reset on the Teams page to issue a new one. Scan every printed QR code once.
- [ ] Run a full test hunt with three phones. Check the start, ordered scans, finish, and results.
- [ ] Test iOS Safari and Android Chrome on the production HTTPS URL. Test camera permission (including denial and retry), live scanning, and **Take a photo instead**.
- [ ] Test adding the app to the home screen. In iOS Safari, open Share and choose **Add to Home Screen**. In Android Chrome, open the three-dot menu, choose **Add to Home screen** or **Install app**, and confirm. The hunt needs an internet connection.

### During the event

1. Resolve any issues listed under **Before you can start**, then select **Start event** and confirm.
2. Watch the live dashboard for stalled teams and flagged scans.
3. If a phone dies, log in on another phone with the same team credentials. Use **Advance** or **Reset** on the live dashboard if the organiser needs to intervene.
4. Select **End event** and confirm when scanning should close.
5. Open **Results** on the projector.

### After the event

- Use the Results screen to review final standings and unfinished teams.
- Deleting the event also deletes its team accounts.

## Tests

Run `npx next typegen && npx tsc --noEmit`, `npm run lint`, and `npm run build`. Run `npm run test:db` with Docker for the scan and live-control tests against temporary Postgres. Success prints `ALL OK`.
