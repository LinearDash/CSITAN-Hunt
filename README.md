# CSITAN Hunt

The web app for CSITAN’s QR treasure hunt, where teams follow clues on their phones and race to a final checkpoint.

## Screenshots

| Mobile login | Desktop login |
| --- | --- |
| ![Login screen on a phone](docs/screenshots/login-mobile.png) | ![Login screen on a desktop](docs/screenshots/login-desktop.png) |

## What it is

Teams share a phone, follow hints to physical checkpoints, and scan printed QR codes in the order assigned to them. Organisers set up the hunt, monitor team progress, and show the results. Teams can add the app to their phone’s home screen. The hunt requires an internet connection.

| Role | What they do |
| --- | --- |
| Admin | Signs in with an email and password. Sets up events, checkpoints, routes, and teams. Starts and ends the hunt, monitors scans, and can advance or reset team progress. |
| Team | Signs in with the username and password on its credential slip. Follows its current hint, scans checkpoints, and sees a finish message. Each team account belongs to one event. |

### Event lifecycle

1. **Draft.** Add checkpoints with hints and optional photos, mark one checkpoint as final, build routes, and assign a route to each team. Print checkpoint QR codes and team credential slips before starting.
2. **Live.** Starting the event reveals each team’s first hint. The checkpoint and route structure and team assignments lock, while hints and photos stay editable. Each accepted scan advances the team, and the final checkpoint records its finish.
3. **Ended.** Ending the event closes scanning. The Results screen shows the podium, finish rankings, and unfinished teams.

## How a scan works

```text
Team phone               Next.js server                Supabase (Postgres)
    |                          |                               |
    | Scan QR and send token   |                               |
    |------------------------->| process_scan(token)           |
    |                          |------------------------------>|
    |                          |   Lock the team row           |
    |                          |   Check event and route order |
    |                          |   Advance or record finish    |
    |                          |   Log and flag fast scans     |
    |                          |<------------------------------|
    |<-------------------------| Return scan result            |
    | Open the hunt screen     |                               |
    |------------------------->| my_status()                   |
    |                          |------------------------------>|
    |                          |<------------------------------|
    |<-------------------------| Show current hunt status      |
```

A team sees only its current hint. Scanning an already accepted checkpoint leaves progress unchanged. A fast scan is flagged for the organiser and still follows the normal acceptance rules. If a phone dies, the team can sign in on another phone with the same credentials and continue.

## Screens and routes

| Route | Who | Purpose |
| --- | --- | --- |
| `/` | Signed-in users | Redirects users by role |
| `/login` | Everyone | Sign in with an admin email or team username |
| `/hunt` | Team | Waiting, current hint, finish, or event-ended screen |
| `/hunt/scan` | Team | Live camera scanner with a **Take a photo instead** fallback |
| `/scan/[token]` | Team | Printed QR link that is preserved through sign-in |
| `/admin` | Admin | List and create events |
| `/admin/events/[id]` | Admin | Event setup, checkpoints, routes, and event controls |
| `/admin/events/[id]/teams` | Admin | Team accounts, route assignments, credential slips, and password resets |
| `/admin/events/[id]/qr` | Admin | Printable checkpoint QR codes |
| `/admin/events/[id]/live` | Admin | Team progress, latest 30 scans, and advance and reset controls |
| `/admin/events/[id]/results` | Admin | Podium, finish rankings, and unfinished teams |
| `/manifest.webmanifest` | Everyone | Home-screen installation metadata |

## Tech stack

Next.js App Router, TypeScript, and Tailwind CSS power the app. Supabase provides Postgres, Auth, and Storage. Vercel hosts the app.

| Path | Contents |
| --- | --- |
| `app/` | Pages, layouts, server actions, and styles |
| `lib/` | Role checks, shared types, and Supabase clients |
| `components/` | Shared logo |
| `scripts/create-admin.mts` | Admin account provisioning |
| `supabase/migrations/` | Database schema and functions |
| `supabase/tests/` | Scan and live-control database tests |

See [ARCHITECTURE.md](ARCHITECTURE.md) for details on authentication, data access, and the database functions.

## Quick start

Install dependencies and copy the example environment file.

```sh
npm install
cp .env.example .env.local
```

Fill in these four variables in `.env.local`.

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase public anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only key used to manage auth accounts. Keep it out of client code and Git. |
| `NEXT_PUBLIC_APP_URL` | Base URL embedded in QR codes. Use `http://localhost:3000` for local development. |

For a new Supabase project, apply the initial migrations using the [terminal workflow](#database-migrations-from-the-terminal). Then create the organiser account and start the development server.

```sh
npm run create-admin
npm run dev
```

Enter an email and password at the admin creation prompt. Open `http://localhost:3000` and use those credentials at `/login`.

## Deploy to Vercel

1. Import the Git repository in Vercel.
2. Set all four variables above for Production. Set `NEXT_PUBLIC_APP_URL` to the exact production URL.
3. Deploy, then open the production URL over HTTPS. Redeploy after changing `NEXT_PUBLIC_APP_URL` and reprint any QR codes that pointed to the old address.

## Database migrations from the terminal

1. Run `npm install` and `npm run db:login`.
2. Run `npm run db:link -- --project-ref <ref>`. The project ref is the part of the project URL before `.supabase.co`. The pinned CLI can connect using your login. If it asks for the database password, enter it. You can reset a forgotten password under **Project Settings > Database** in the Supabase dashboard.
3. For the existing project where the six migrations were run by hand in the SQL editor, record those migrations as applied once:

   ```sh
   npx supabase migration repair --status applied 20261203000000
   npx supabase migration repair --status applied 20261203000100
   npx supabase migration repair --status applied 20261203000200
   npx supabase migration repair --status applied 20261203000300
   npx supabase migration repair --status applied 20261203000400
   npx supabase migration repair --status applied 20261203000500
   npm run db:status
   ```

   Confirm all six timestamps appear in both the **Local** and **Remote** columns before the first push. For a new, empty project, skip the repair commands and use the push workflow below to apply the initial migrations.

For each new migration, add `supabase/migrations/<timestamp>_name.sql` with a timestamp greater than the last migration's. Run `npm run test:db` first, then run `npm run db:push`. Review the pending migrations at the CLI prompt before confirming. Never edit an already pushed migration. The CLI reads migration SQL from `supabase/migrations/` only. `supabase/reset_all.sql` wipes data and is not a migration.

## Event-day checklist

### Before the event

- [ ] Wake the Supabase project and verify it responds.
- [ ] Follow [Database migrations from the terminal](#database-migrations-from-the-terminal) to set up migration history and apply pending migrations.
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

With your local environment configured, run the type check, lint, and production build.

```sh
npx next typegen && npx tsc --noEmit
npm run lint
npm run build
```

With Docker running, run the scan and live-control tests against temporary Postgres. A successful run prints `ALL OK`.

```sh
npm run test:db
```

## Known issues

See [GitHub Issues](https://github.com/LinearDash/CSITAN-Hunt/issues).
