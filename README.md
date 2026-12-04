# CSITAN Hunt

The web app for CSITAN’s QR treasure hunt, where teams follow clues on their phones and race to a final checkpoint.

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

## Visual walkthrough

Every screenshot below comes from a real run of a demo event: five checkpoints, two routes (A and B) and four teams. Admins work on a desktop. Teams use one shared phone.

### Part 1: Admin

#### 1. Sign in and create the event

Admins sign in with an email and password. The events list shows every event with its state. Fill in the name and create.

![Admin login](docs/screenshots/01-admin-login.png)

![Events list](docs/screenshots/02-admin-events-list.png)

![Create event form](docs/screenshots/03-create-event.png)

#### 2. Add checkpoints

A new event starts empty in **draft**. Each checkpoint has a name, a hint, and an optional hint photo. Mark exactly one checkpoint as **final**.

![Empty draft event](docs/screenshots/04-event-draft-overview.png)

![Add checkpoint with hint and photo](docs/screenshots/05-add-checkpoint.png)

![All checkpoints, final one marked](docs/screenshots/06-checkpoints-list.png)

#### 3. Build routes

A route is an order of the checkpoints. The final checkpoint is always last. Different routes keep teams from crowding one place. Here Route A runs 1-2-3-4-5 and Route B runs 3-1-4-2-5.

![Routes builder](docs/screenshots/07-routes-builder.png)

#### 4. Create teams and assign routes

Create teams in bulk, rename them, and give each a route (or use **Assign evenly**). Each team gets a username and a password.

![Bulk create teams](docs/screenshots/08-teams-bulk-create.png)

![Teams with route assignments](docs/screenshots/09-teams-assigned.png)

#### 5. Print credential slips and QR codes

Passwords are shown only once, on the slips. Print them and hand one to each team. Print the checkpoint QR codes and stick one at each place. If a password is lost, use **Reset** on the Teams page.

![Credential slips](docs/screenshots/10-credential-slips.png)

![Checkpoint QR codes](docs/screenshots/11-qr-codes.png)

#### 6. Start the event

The event page lists anything still missing under **Before you can start**. Once it is clear, press **Start event** and confirm. Teams now see their first hint. Checkpoints, routes and team assignments lock. Hints and photos stay editable.

![Start checklist](docs/screenshots/12-start-checklist.png)

![Start event confirmation](docs/screenshots/13-start-event-confirm.png)

#### 7. Run it live

The live dashboard shows one card per team with a progress bar, plus the latest 30 scans. It refreshes every five seconds. Scans that arrive suspiciously fast are marked **Too fast** and can be filtered. They are flagged, not rejected.

![Live dashboard at the start](docs/screenshots/14-live-dashboard-start.png)

![Live dashboard mid-hunt](docs/screenshots/15-live-dashboard-mid.png)

![Show only flagged scans](docs/screenshots/17-live-fast-scan-flag.png)

Click a team to open its detail. From there an admin can **Advance** the team one step (for example after a broken QR code) or **Reset** it.

![Team detail with Advance and Reset](docs/screenshots/16-live-advance-reset.png)

#### 8. End the event and show results

Press **End event** and confirm. The scanner closes. **Results** shows the podium, the full ranking and the teams that did not finish.

![End event confirmation](docs/screenshots/18-end-event-confirm.png)

![Results](docs/screenshots/19-results-podium.png)

### Part 2: Team (one shared phone)

#### 1. Sign in and wait

The team signs in with the username and password from its slip. Before the start it sees a waiting screen. The screen updates by itself when the admin starts the event.

| Login | Waiting for start |
| --- | --- |
| <img src="docs/screenshots/20-team-login-phone.png" width="260"> | <img src="docs/screenshots/21-team-waiting-alpha.png" width="260"> |

#### 2. Follow a route

A team sees only its current hint, never the next ones. Routes differ: Team Alpha (Route A) starts at the Library Entrance, while Team Bravo (Route B) starts at the Computer Lab.

| Alpha, Route A: first hint | Bravo, Route B: first hint | Bravo, Route B: mid-route |
| --- | --- | --- |
| <img src="docs/screenshots/22-team-first-hint-alpha.png" width="240"> | <img src="docs/screenshots/29-team-first-hint-bravo.png" width="240"> | <img src="docs/screenshots/30-team-hint-bravo-step3.png" width="240"> |

#### 3. Scan a checkpoint

At the place, the team opens the scanner and scans the QR code. If the camera is unavailable, **Take a photo instead** works as a fallback. An accepted scan unlocks the next hint.

| Scanner | Checkpoint accepted | Next hint |
| --- | --- | --- |
| <img src="docs/screenshots/23-team-scanner-alpha.png" width="240"> | <img src="docs/screenshots/24-team-scan-success-alpha.png" width="240"> | <img src="docs/screenshots/25-team-next-hint-alpha.png" width="240"> |

#### 4. When a scan does not count

Scans must follow the route order. Scanning the wrong checkpoint is rejected. Scanning one that was already accepted changes nothing.

| Wrong order | Already scanned |
| --- | --- |
| <img src="docs/screenshots/26-team-wrong-order-alpha.png" width="260"> | <img src="docs/screenshots/27-team-already-scanned-alpha.png" width="260"> |

#### 5. Finish

Scanning the final checkpoint finishes the team. The team never sees its rank. If the admin ends the event first, an unfinished team sees the event-ended message.

| Finished | Event ended before finishing |
| --- | --- |
| <img src="docs/screenshots/28-team-finish-alpha.png" width="260"> | <img src="docs/screenshots/31-team-event-ended.png" width="260"> |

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
