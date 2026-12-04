# CSITAN Hunt: What It Is and How It Works

CSITAN Hunt is the web app for CSITAN's annual QR treasure hunt. About 30 teams play at once, each on one shared phone. Teams follow text hints to physical places, scan a printed QR code at each one, and race to a final checkpoint. The fastest finish wins. Organisers set everything up and run the event from a desktop.

Stack: Next.js (App Router), TypeScript, Tailwind, Supabase (Postgres, Auth, Storage), hosted on Vercel. It is a mobile-first PWA that can be added to the home screen. It needs an internet connection.

## Screenshots

| Mobile (what teams see) | Desktop |
| --- | --- |
| ![Login on a phone](screenshots/login-mobile.png) | ![Login on desktop](screenshots/login-desktop.png) |

For the full step-by-step screenshot tour of the admin and team flows, see the [Visual walkthrough](../README.md#visual-walkthrough) in the README.

Admins log in with an email. Teams log in with the username and password printed on their credential slip.

## Two roles

| | Admin | Team |
| --- | --- | --- |
| Created by | `npm run create-admin` script | An admin, inside the app |
| Represents | One organiser | One team, one shared phone |
| Can do | Create events, checkpoints, routes and teams. Start, end and reset events. Monitor live. View results. | Log in, see the current hint, scan checkpoints, see the finish message |
| Cannot see | n/a | Rank, other teams, any admin screen |

A team account belongs to one event. A new year means a new event and new team accounts.

## The life of an event

An event moves through three states: **draft**, **live**, **ended**.

1. **Draft (setup).** The admin creates the event and adds checkpoints, each with a hint and an optional photo. One checkpoint is marked final. The admin then builds routes, which are orderings of the checkpoints, and creates team accounts and assigns each team a route. Routes differ so teams do not all crowd the same place. After draft, the checkpoint and route structure and team assignments lock. Hints and photos stay editable.
2. **Print.** The admin prints the checkpoint QR codes and the team credential slips.
3. **Live.** The admin presses **Start event**. Teams see their first hint. They walk to the place, scan the QR code, and get the next hint. The last scan is the final checkpoint, which finishes the team.
4. **Ended.** The admin presses **End event** and the scanner closes. The **Results** screen shows a podium, the finish ranking and unfinished teams.

## Screens

| Route | Who | Purpose |
| --- | --- | --- |
| `/login` | Everyone | Sign in with email or team username |
| `/hunt` | Team | Waiting screen, current hint, finish or event-ended message |
| `/hunt/scan` | Team | Live camera scanning, with a **Take a photo instead** fallback |
| `/scan/[token]` | Team | Deep link behind each printed QR code. It survives login. |
| `/admin` | Admin | List and create events |
| `/admin/events/[id]` | Admin | Setup, checkpoints, routes, event controls |
| `/admin/events/[id]/teams` | Admin | Team accounts, credential slips, route assignment, password reset |
| `/admin/events/[id]/qr` | Admin | Printable checkpoint QR codes |
| `/admin/events/[id]/live` | Admin | Team progress, latest 30 scans, advance and reset controls |
| `/admin/events/[id]/results` | Admin | Podium, ranking, unfinished teams |

## How a scan works

```
Team phone                     Next.js server                 Supabase (Postgres)
    |  scan QR (token)               |                                |
    |------------------------------->|  process_scan(token)           |
    |                                |------------------------------->|
    |                                |   lock team row                |
    |                                |   is this the team's next      |
    |                                |   checkpoint in its route?     |
    |                                |   flag scans that are too fast |
    |                                |   advance progress, or finish  |
    |                                |<-------------------------------|
    |<-------------------------------|  result + next hint            |
```

- Only the assigned team's **current** hint is ever exposed, through the `my_status` function. A team cannot read ahead.
- Scans must happen in route order. Scanning a checkpoint that was already accepted changes nothing.
- Scans that arrive suspiciously fast are flagged for the organiser, not rejected.
- If a phone dies, the team logs in on another phone with the same credentials and continues.

## Live control

The live dashboard shows each team's progress and the latest 30 scans, and refreshes every five seconds while the tab is visible. An admin can **Advance** a team one step, **Reset** a team, or reset the whole event back to draft. There is no realtime socket. The app polls.

## Security model

- `proxy.ts` refreshes the Supabase session and redirects anonymous page requests to `/login`.
- Row-level security is on every table. Admin-only actions are enforced in the database or in server code that checks `is_admin`.
- Team usernames map to `username@hunt.local` internally.
- The service-role key is server-only and is used just for creating and managing auth accounts.
- Hint photos live in a public-read, admin-write storage bucket.

## Running it

```sh
npm install
cp .env.example .env.local   # fill in the four variables
npm run create-admin         # one-off, creates an organiser
npm run dev                  # http://localhost:3000
```

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only key. Keep out of Git. |
| `NEXT_PUBLIC_APP_URL` | Base URL embedded in QR codes |

More detail is in [README.md](../README.md) (deploy, migrations, event-day checklist) and [ARCHITECTURE.md](../ARCHITECTURE.md) (folders, data, migrations).
