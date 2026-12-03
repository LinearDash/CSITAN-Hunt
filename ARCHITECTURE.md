# Architecture

## Routes and folders

| Route | Purpose |
| --- | --- |
| `/` | Routes signed-in users by role |
| `/login` | Admin email or team username and password |
| `/hunt` | Waiting, current hint, finish or event-ended screen |
| `/hunt/scan` | Camera scanning and photo fallback |
| `/scan/[token]` | Printed QR deep link, preserved through login |
| `/admin` | List and create events |
| `/admin/events/[id]` | Event setup, checkpoints, routes and event controls |
| `/admin/events/[id]/teams` | Team accounts, credential slips and route assignments |
| `/admin/events/[id]/qr` | Printable checkpoint QR codes |
| `/admin/events/[id]/live` | Team progress, latest 30 scans and live controls |
| `/admin/events/[id]/results` | Podium, finish ranking and unfinished teams |
| `/manifest.webmanifest` | Install metadata |

`app/` contains App Router pages and server actions. `lib/` holds role checks, shared types and Supabase clients. `components/` holds the shared logo. `scripts/create-admin.mts` provisions admins. Arcade Pop styles live in `app/globals.css` and `app/admin/ui.ts`.

## Auth and data

`proxy.ts` refreshes the Supabase session and redirects anonymous page requests to login. Server pages and actions check the signed-in role. Team usernames map to `username@hunt.local`. The service-role client handles auth account administration, while normal data access uses the session-scoped client and row-level security.

Team gameplay uses the `my_status` and `process_scan` RPCs. Only the assigned team's current hint is exposed while it plays. The scan RPC locks the team row, checks scan order and flags fast scans. Re-scanning an accepted checkpoint leaves progress unchanged. Admins can advance or reset teams in a live event, and reset all event progress back to draft. Team waiting, the live dashboard and results poll every five seconds while relevant and visible.

Checkpoint and route structure and team assignments lock after draft. Hints and photos remain editable. The browser uploads photos to the public-read, admin-write `hints` bucket. QR codes render server-side as SVG.

## Migrations

Push new SQL files from `supabase/migrations/` to the linked project with `npm run db:push`. The [terminal migration workflow](README.md#database-migrations-from-the-terminal) covers recording the six migrations already applied by hand.

The `20261203` migrations run in this order.

| Suffix | Contents |
| --- | --- |
| `000000_foundation` | Tables, roles and RLS |
| `000100_admin_setup` | Setup locks, checkpoint and route helpers, hint storage |
| `000200_teams` | Team locks and route assignment |
| `000300_gameplay` | Event lifecycle, team status and scan RPCs |
| `000400_route_shuffle` | Shuffle normal route steps and keep the final step last |
| `000500_live_control` | Admin progress controls and scan summary |

## PWA

`app/manifest.ts` defines portrait standalone display. The root layout sets theme colour, viewport and Apple home-screen metadata. Public PNG icons and the manifest are accessible before login. The PWA runs online and uses no service worker.

## Error handling

The root not-found page links home. Root and global error boundaries offer retry and home, and team and admin segments have their own retry states. Scan failures show a connection message and let the team reopen the camera. Failed requests do not enter the scanner's recent-code list. Team waiting skips polling while the browser reports it is offline.

## Checks

- `npx next typegen && npx tsc --noEmit`
- `npm run lint`
- `NEXT_PUBLIC_SUPABASE_URL=http://x NEXT_PUBLIC_SUPABASE_ANON_KEY=x npm run build`
- `npm run test:db` uses temporary Docker Postgres and prints `ALL OK`.
