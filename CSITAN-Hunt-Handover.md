# CSITAN Hunt: Project Handover

A fresh rewrite of a QR treasure hunt web app. This document is the full spec. Build exactly this, nothing more. If something is unclear, ask the owner rather than guessing.

## 1. Context and working rules

- The owner lost track of the previous AI-built version. **Clarity beats cleverness.** Small files, plain names, short comments on non-obvious logic.
- Build in **small milestones** (section 10). Each ends with something the owner can run and click through. Stop and report after each milestone.
- Keep `README.md` (how to run, env vars, how to create an admin) and `ARCHITECTURE.md` (one page: folders, tables, the scan flow) updated at every milestone.
- **No unrequested features.** Items in section 11 are explicitly out of scope.
- **No emojis anywhere in the UI, copy, or code comments.** Use text and simple icons (lucide-react) only.
- English only.

## 2. Product

An annual treasure hunt for CSITAN, played by about 30 teams at once, on one phone per team. Teams follow text hints to physical locations, scan a printed QR code at each one, and race to the final checkpoint. The fastest finish time wins. Admins set everything up and run the event.

- Roughly one event per year. Plan for 30 teams at once (conservative estimate).
- CSITAN only. No public signup, no multi-tenancy.

## 3. Roles

Exactly two. There is no role column to guess at: a user is an admin if `profiles.is_admin = true`, otherwise a team.

| | Admin | Team |
|---|---|---|
| Account created by | One-off script (section 8) | An admin, in the app |
| One account = | One organiser | One team (one shared phone, no individual members) |
| Can | Create events, checkpoints, routes, team accounts. Start, end, reset events. Monitor live. Manually advance or reset a team. View results. | Log in, see their current hint, scan checkpoints, see a finished message |
| Cannot | n/a | See rank, other teams, or any admin screen |

A team account belongs to exactly one event. A new year means a new event and new team accounts.

## 4. Stack

- Next.js (App Router), TypeScript, npm, Tailwind CSS
- Supabase: Postgres, Auth, Storage. Migrations live in the repo (`supabase/migrations`, Supabase CLI). Use the **existing** Supabase project (the owner will wipe it first with `supabase/reset_all.sql`, which is provided separately).
- Hosting: Vercel (HTTPS, required for the camera)
- Mobile-first PWA (web manifest, installable via Add to Home Screen). Admin screens should work well on desktop. Online only.
- No Supabase Realtime. Poll instead (section 7).
- Row Level Security on every table. Never trust the client for role checks. Admin-only actions are enforced in the database or in server code that checks `is_admin`.

### Environment variables

| Variable | Notes |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Public |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only, never in client code. Used to create team accounts and run the admin script. |
| `NEXT_PUBLIC_APP_URL` | Base URL embedded in QR codes |

Document these in `.env.example` (no real values).

## 5. Look and feel

Same palette and fonts as the old app, but cleaner and with **no emojis**.

- Colors: brand red `#CF4644`, brand blue `#04AFF1`, ink `#1A1A1A`, paper `#FAFAFA`, amber `#F2A93B`, teal `#0B8A8F`, success `#3FA65C`, tint blue `#E6F6FD`, tint red `#FBE9E8`.
- Fonts: Poppins (headings), Inter (body), via `next/font/google`.
- Soft shadows (`0 4px 16px rgba(0,0,0,0.06)`), rounded cards, generous spacing. Calm and plain, not decorative.
- Large tap targets. Teams use this outdoors, one-handed, possibly in bright sun.

## 6. Game rules

1. **Event states:** `draft` then `live` then `ended`. No lobby, no ready toggle.
2. **Checkpoints:** name, hint text, optional hint photo (Supabase Storage). Exactly one is the final checkpoint. Each has a long random unguessable token (at least 128 bits). Never a sequential id.
3. **Routes:** every route visits **all** normal checkpoints in a different order, then ends at the same final checkpoint. Expect about 8-12 checkpoints and 3-5 routes. The admin can reorder steps per route.
4. **Teams:** each team is assigned one route by the admin. Assignment is locked once the event is live.
5. **Start:** the admin presses Start. That timestamp is every team's start time. Before that, teams see "Waiting for the event to start".
6. **Hints:** a team sees only the hint for its **current** step.
7. **Scanning:**
   - Right checkpoint, in order: accepted, team advances.
   - Any other valid checkpoint: rejected with "That is not your next checkpoint". Reveal nothing about where it belongs.
   - Unknown token: "Unknown code".
   - Scanning the same accepted checkpoint twice is harmless (idempotent, no double advance).
   - Scanning the final checkpoint (when it is the team's current step) finishes the team and records `finished_at`.
8. **Fast-scan flag:** if a scan arrives sooner than the event's minimum interval (default 60 seconds, editable per event) after the team's previous scan, mark the scan `flagged`. **Flag only, never block.** The admin sees it on the dashboard.
9. **Finished team:** sees "You have finished. Go to {finish instruction} and wait for the results." The finish instruction is an optional text field on the event (for example "the main hall"). If empty, show "Please wait for the results." Teams **never** see their rank, finish time, or anyone else's.
10. **Ranking:** pure finish time (`finished_at` minus event start). No points, no penalties, no bonuses.
11. **Locking after live:** checkpoints, route order, and team-to-route assignment are locked. Hint text and hint photos stay editable (typo fixes). A live event cannot be deleted.
12. **Admin overrides:** manually advance a team one step, reset a team to the start, reset the whole event's progress (while keeping its setup).
13. Progress lives on the server, so a team can log in on another phone and continue. The same login works on any device.

## 7. Screens

### Team

- **Login:** username and password. Teams do not use real email addresses. Store accounts with a fake email like `team01@hunt.local` and show the username only.
- **Home / hunt:**
  - Before start: waiting message.
  - Live: current step number out of total, the hint text and photo, and a large **Scan QR** button.
  - Finished: the message from rule 9.
  - Ended: same finished or waiting state. No results.
- **Scanner:** a live in-app camera viewfinder using `getUserMedia`, decoding QR codes continuously (use a maintained library such as `html5-qrcode` or `@yudiel/react-qr-scanner`; justify the choice in `ARCHITECTURE.md`). The team stays in the app and never has to tap a shutter.
  - First use prompts for camera permission. If denied, show clear steps to re-enable it.
  - Fallback button "Take a photo instead" using `<input type="file" accept="image/*" capture="environment">`, decoded client-side.
  - Show a clear success or rejection message after each scan.
- The QR itself encodes `{NEXT_PUBLIC_APP_URL}/scan/{token}`. The scanner extracts the token. Opening that URL from the phone's native camera also works: the page logs the team in if needed, then processes the scan.

### Admin

- **Dashboard:** list of events, create event, link to team creation.
- **Event setup:** name, description, finish instruction, minimum scan interval. Checkpoints (create, edit, delete while draft). Routes (create, reorder steps). Publish to "ready" is not a state: the event stays `draft` until Start.
- **Teams:**
  - Bulk create: "Create N teams" generates usernames `team01`, `team02`, ... and random passwords. Optionally give each a display name (default "Team 01").
  - Printable credentials sheet (one slip per team).
  - Per-team **reset password** button.
  - Assign routes (manually, or an "assign evenly" helper).
- **QR print page:** a print-friendly page (browser print, no PDF export) with one large QR per checkpoint, labelled with the checkpoint name (not the hint).
- **Live dashboard** (event is live): table of teams with current step, last scan time, flagged scans, finished or not. Scan feed. Buttons: advance team, reset team, end event. Refresh by **polling every ~5 seconds**. No Realtime subscriptions.
- **Results screen** (after end, or any time for admins): top 3 podium first, then the full ranking with finish times. Suitable for a projector. No separate "publish" step.

## 8. Admin creation script

A script (`npm run create-admin`, for example `scripts/create-admin.ts`) that:

1. **Prompts interactively** for email and password (hide the password input). Never hardcode credentials. It can be run repeatedly to create more admins.
2. Uses the service-role key from `.env.local` to create a confirmed auth user.
3. Sets `profiles.is_admin = true` for that user.
4. Prints a success message and nothing secret.

## 9. Data model (guidance, not gospel)

Keep it small. Suggested tables: `profiles` (id, display_name, is_admin), `events` (name, description, status, finish_instruction, min_scan_interval_seconds, started_at, ended_at), `checkpoints` (event_id, name, hint_text, hint_photo_url, scan_token, is_final), `routes`, `route_steps` (route_id, checkpoint_id, step_order), `teams` (event_id, user_id, display_name, route_id, current_step_index, finished_at), `scans` (team_id, checkpoint_id, scanned_at, status, flagged).

- Only `display_name` on `profiles` is user-editable. `is_admin` must not be.
- Do all scan processing in **one database function** (RPC) so the rules in section 6 live in one place and cannot be bypassed from the client.
- Do not add coordinate columns, a positions table, or a lobby status.

## 10. Milestones

Stop and report after each. Update README and ARCHITECTURE each time.

1. **Foundation:** repo, Tailwind palette and fonts, Supabase client, schema and RLS, login page, `create-admin` script. Deployed to Vercel and loading.
2. **Admin setup:** events, checkpoints (with photos), routes with reordering, QR print page.
3. **Teams:** bulk create, credentials sheet, reset password, route assignment.
4. **Gameplay:** start event, team home, hints, in-app scanner, scan RPC with all rules, finished state.
5. **Live control:** polling dashboard, flags, advance and reset, end event, results screen.
6. **Polish and rehearsal:** PWA manifest and icons, empty and error states, event-day checklist (section 12).

## 11. Not in v1 (do not build, do not block)

- **Scan-time location check** against checkpoint coordinates. The owner likes this and wants it pinned for later. It will need checkpoint coordinates and has accuracy limits indoors. A later migration can add nullable `lat`/`lng` columns.
- Live GPS tracking or any map.
- A marshal or volunteer role.
- Offline mode.
- Supabase Realtime.
- A lobby or ready flow.
- Multiple simultaneous live events per team, team members, or self-signup.
- An admin-promotion UI (use the script).

## 12. Testing and event-day

**Automated tests** (one small test file, run against the database scan function, not the UI):
- Correct next checkpoint is accepted and advances the team.
- Wrong-order checkpoint is rejected and reveals nothing.
- Final checkpoint scan finishes the team and sets `finished_at`.
- A scan sooner than the minimum interval is accepted but flagged.
- Re-scanning an accepted checkpoint does not double-advance.

Everything else: a manual checklist in the README.

**Pre-event checklist** (put in the README):
- Wake the Supabase project (free projects pause after about a week of inactivity).
- Run a full test hunt with 3 phones.
- Test on iOS Safari and Android Chrome, including camera permission and the photo fallback.
- Print QR codes and credential slips. Scan every printed QR once.
- Confirm Vercel is on the production URL and `NEXT_PUBLIC_APP_URL` matches it.

**If a team's phone dies or loses signal:** progress is on the server. The team logs in on another phone with the same credentials and continues. The admin can also advance or reset that team.

## 13. Definition of done

- All six milestones delivered, deployed on Vercel, tested on a real iOS and a real Android phone.
- README and ARCHITECTURE are accurate and short enough that the owner can read them in ten minutes.
- No emojis, no unused code, no features outside this spec.
