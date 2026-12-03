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

## Scan flow

Teams have no direct access to gameplay tables. The security-definer RPC `my_status` returns the calling team's progress and shows only its current hint while the event is live and the team is still playing.

`process_scan` locks the team row so concurrent scans are processed in order. It records no scan outside a live event or after the team finishes. An accepted scan advances the team, and the last step records its finish time. Earlier steps are duplicates, out-of-order checkpoints are rejected, and unrecognised tokens or tokens from another event are recorded as unknown. Any recorded scan inside the minimum interval from the previous scan is flagged without affecting the result.

`event_problems` checks readiness. `start_event` validates the setup before moving a draft event to live, and `end_event` moves a live event to ended. These functions run as the caller and use admin-only RLS.
