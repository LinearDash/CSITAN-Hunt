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

Added in milestone 4 (one database function holds all the rules).
