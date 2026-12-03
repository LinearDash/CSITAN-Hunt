# Architecture

## Folders

- `app/login` login page. `app/admin` admin screens: `actions.ts` holds every admin server action, `events/[id]` is event setup, `events/[id]/qr` the QR print page.
- `lib/admin.ts` `requireAdmin()`, called by the admin layout and by every admin action.
- `lib/supabase/` three clients: `client.ts` (browser), `server.ts` (server, as the user; plus a service-role client for admin-only server code).
- `proxy.ts` refreshes the session on every request and redirects logged-out visitors to `/login`.
- `scripts/create-admin.mts` interactive admin creation.
- `supabase/migrations/` the schema. `supabase/reset_all.sql` wipes a project.

## Look

"Arcade Pop": amber dotted background, 3px ink outlines, hard offset shadows, flat colour blocks, teal admin header. Shared class strings live in `app/admin/ui.ts`; colours and shadows are tokens in `app/globals.css`.

## Roles

`profiles.is_admin = true` means admin, otherwise team. Only `display_name` is editable by users (column grants).
Teams log in as `username@hunt.local`; the login form adds the suffix.

## Tables

`profiles`, `events`, `checkpoints`, `routes`, `route_steps`, `teams`, `scans`. See the migration; it is short and commented.

## Access rules

- Admins: full access to every table through RLS (`is_admin()`).
- Teams: no direct table access at all. They will use security-definer functions (milestone 4), so they can never read other checkpoints' hints or tokens.
- Hint photos: public `hints` storage bucket, admin-only writes, uuid file names.

## Locks and route helpers (second migration)

Database triggers freeze checkpoints, routes and route steps once an event is not `draft` (hint text and photo stay editable) and refuse to delete a live event.
SQL functions keep routes valid: `resync_routes` (every route has every checkpoint once, final last), `move_route_step`, `set_final_checkpoint`.
After syncing a newly added route, `shuffle_route` randomizes its normal checkpoints and keeps the final checkpoint last.
Photos upload from the browser straight to the `hints` bucket (admin-only by RLS), avoiding server upload size limits. Old photo files are not deleted when replaced.
QR codes are drawn server-side with the `qrcode` package as SVG.

## Teams (third migration)

`app/admin/events/[id]/teams` holds the page and its actions (each starts with `requireAdmin()`). Team rows use the admin's RLS client; the service-role client only creates auth users, rolls a failed batch back, resets passwords, and (in `deleteEvent`) removes team logins.
`teams.username` is globally unique; the login email is `<username>@hunt.local`. A trigger refuses team creation and route changes once the event is not draft. `assign_routes_evenly` does the round-robin in one statement.

## Team screens and scanner

- `/hunt` reads `my_status()` on the server. While waiting, the visible page polls every five seconds with `router.refresh()`.
- `/hunt/scan` scans continuously in the camera viewfinder and can also decode a photo. `/scan/[token]` submits once on mount after the login redirect and shares the result screen.
- `requireTeam()` checks the signed-in user's profile, redirects admins and logged-out visitors, and returns the user-scoped Supabase client. Every team page and scan action calls it. The RPCs enforce team membership and game rules.

`@yudiel/react-qr-scanner` 2.6.0 was published in May 2026, while `html5-qrcode` 2.3.8 was published in April 2023. The scanner documents iOS Safari and mobile Chrome support. Its package entry is about 81 KiB before bundling, and its 925 KiB ZXing WASM reader loads separately from the app's own assets. Both camera frames and photos use that reader. Once loaded, the decoder works without a network connection. Submitting scans still requires the server.

## Scan flow

Teams have no direct access to gameplay tables. The security-definer RPC `my_status` returns the calling team's progress and shows only its current hint while the event is live and the team is still playing.

`process_scan` locks the team row so concurrent scans are processed in order. It records no scan outside a live event or after the team finishes. An accepted scan advances the team, and the last step records its finish time. Earlier steps are duplicates, out-of-order checkpoints are rejected, and unrecognised tokens or tokens from another event are recorded as unknown. Any recorded scan inside the minimum interval from the previous scan is flagged without affecting the result.

`event_problems` checks readiness. `start_event` validates the setup before moving a draft event to live, and `end_event` moves a live event to ended. These functions run as the caller and use admin-only RLS.

## Live control

- `advance_team` moves a live, unfinished team one step forward and stamps the finish time at the final step. It writes no scan.
- `reset_team` clears one live team's progress, finish time and scan history.
- `reset_event_progress` clears every team's progress, finish time and scans for a live or ended event. It preserves the setup and returns the event to draft with both lifecycle timestamps cleared. The existing triggers allow this update because checkpoint, route and assignment fields are untouched and no event is deleted.

These functions run under admin RLS and lock team rows before the event row in the same order as `process_scan`. The live dashboard reads the latest 30 scans and uses the invoker view `team_scan_summary` for exact flag counts and last scan times.

The one-screen dashboard puts team tiles beside a filterable, independently scrolling scan feed. On phones, tabs switch between the two. One team dialog holds progress controls and up to five matching entries from the loaded feed.

The dashboard and results page use `router.refresh()` every five seconds while live and visible, and refresh on returning to a live tab. The results rank finished teams by ascending `finished_at`. Exact ties share the same rank, and duration is measured from `started_at`.
