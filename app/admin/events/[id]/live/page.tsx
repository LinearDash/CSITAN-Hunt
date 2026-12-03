import Link from "next/link";
import { resetEventProgress } from "../../../actions";
import { StatusBadge } from "../../../status-badge";
import { btnPlain, card } from "../../../ui";
import { EventControls } from "../event-controls";
import { EventRefresh } from "../event-refresh";
import { clockTime, progressColumns, readEvent, stepLabel, teamOrder, type TeamProgress } from "../progress";
import { ProgressButton } from "./progress-button";
import { Dashboard, type LiveTeam } from "./dashboard";
import type { ScanEntry } from "./scan-feed";

export default async function LivePage({ params }: PageProps<"/admin/events/[id]/live">) {
  const { id } = await params;
  const { db, event } = await readEvent(id);
  const path = `/admin/events/${id}`;
  const live = event.status === "live";
  const header = (
    <header className="space-y-4">
      <nav className="flex flex-wrap gap-3">
        <Link href={path} className={btnPlain}>Back to event</Link>
        <Link href={`${path}/results`} className={btnPlain}>Results</Link>
      </nav>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-heading text-3xl font-bold wrap-anywhere">{event.name}</h1>
        <StatusBadge status={event.status} />
      </div>
    </header>
  );

  if (event.status === "draft") {
    const readiness = await db.rpc("event_problems", { p_event: id });
    return (
      <div className="space-y-5">
        {header}
        <p className={card}>The live dashboard becomes available when the event is live.</p>
        <EventControls key={event.status} eventId={id} status={event.status} startedAt={null}
          problems={readiness.error ? [readiness.error.message] : readiness.data ?? []} />
      </div>
    );
  }

  const [teams, summaries, scans] = await Promise.all([
    db.from("teams").select(progressColumns).eq("event_id", id),
    db.from("team_scan_summary").select("team_id, scanned_at, flagged_count").eq("event_id", id),
    db.from("scans").select("id, team_id, scanned_at, status, flagged, teams!inner(display_name), checkpoints(name)")
      .eq("teams.event_id", id).order("scanned_at", { ascending: false }).order("id").limit(30),
  ]);
  const error = teams.error ?? summaries.error ?? scans.error;
  if (error) throw new Error(error.message);

  const stats = new Map(summaries.data!.map((row) => [row.team_id, row]));
  const sorted = (teams.data as unknown as TeamProgress[]).sort((a, b) => teamOrder(a.username, b.username));
  const feed = (scans.data as unknown as {
    id: string;
    team_id: string;
    scanned_at: string;
    status: ScanEntry["status"];
    flagged: boolean;
    teams: { display_name: string };
    checkpoints: { name: string } | null;
  }[]).map((scan) => ({
    id: scan.id, teamId: scan.team_id, time: clockTime(scan.scanned_at), status: scan.status, flagged: scan.flagged,
    team: scan.teams.display_name, checkpoint: scan.checkpoints?.name ?? "Unknown code",
  }));

  // eslint-disable-next-line react-hooks/purity -- One timestamp per server render.
  const now = Date.now();
  const teamsForDashboard: LiveTeam[] = sorted.map((team) => {
    const summary = stats.get(team.id);
    const scan = summary?.scanned_at;
    const lastActivity = scan ?? event.started_at;
    const seconds = lastActivity ? Math.max(0, Math.floor((now - Date.parse(lastActivity)) / 1000)) : 0;
    const total = team.routes?.route_steps.length ?? 0;
    return {
      id: team.id, name: team.display_name, route: team.routes?.name ?? "Unassigned",
      done: team.current_step_index, total, step: stepLabel(team.current_step_index, total),
      finished: team.finished_at ? clockTime(team.finished_at) : null,
      lastScan: scan ? clockTime(scan) : null,
      age: scan ? scanAge(seconds) : null,
      flagged: summary?.flagged_count ?? 0,
      stalled: live && !team.finished_at && seconds >= 600,
    };
  });
  const finished = teamsForDashboard.filter((team) => team.finished).length;
  const flagged = teamsForDashboard.filter((team) => team.flagged > 0).length;
  const flags = teamsForDashboard.reduce((sum, team) => sum + team.flagged, 0);
  const navButton = "inline-flex min-h-11 items-center justify-center rounded-xl border-[3px] border-ink bg-white px-2 text-sm font-bold shadow-pop-sm";
  const chip = "rounded-lg border-2 border-ink px-2 py-0.5 text-sm font-bold";

  return (
    <div className="event-live mx-auto flex h-[calc(100dvh-71px)] max-w-[100rem] flex-col gap-2 overflow-hidden p-2 md:p-3">
      {live && <EventRefresh />}
      <header className="relative z-1 flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 px-1 pb-1">
        <nav aria-label="Event navigation" className="flex gap-2">
          <Link href={path} className={navButton}>Back to event</Link>
          <Link href={`${path}/results`} className={navButton}>Results</Link>
        </nav>
        <div className="order-first flex min-w-0 basis-full items-center gap-2 lg:order-0 lg:flex-1 lg:basis-auto">
          <h1 className="truncate text-lg font-bold" title={event.name}>{event.name}</h1>
          <StatusBadge status={event.status} />
        </div>
        <div className="order-last grid w-full grid-cols-2 gap-1.5 sm:flex sm:flex-wrap lg:order-0 lg:w-auto">
          <span className={`${chip} bg-success`}>Finished {finished}/{teamsForDashboard.length}</span>
          <span className={`${chip} bg-white`}>In progress {teamsForDashboard.length - finished}</span>
          <span className={`${chip} ${flagged ? "bg-tint-red text-red-800" : "bg-white"}`}
            title={`${flags} total flagged scans`} aria-label={`Flagged ${flagged} teams, ${flags} total flagged scans`}>Flagged {flagged}</span>
          <span className={`${chip} bg-white tabular-nums`}>Updated <time dateTime={new Date(now).toISOString()} aria-label={`Updated at ${clockTime(now)}`}>{clockTime(now)}</time></span>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <EventControls key={event.status} eventId={id} status={event.status} startedAt={event.started_at} problems={[]} compact />
          <details className="relative">
            <summary className={`${navButton} cursor-pointer`}>More</summary>
            <div className="absolute right-0 top-full mt-2 w-72 max-w-[calc(100vw-2rem)] space-y-3 rounded-2xl border-[3px] border-ink bg-tint-red p-3 text-sm shadow-pop">
              <p>All teams go back to the start, all scans are deleted, and the event returns to draft.</p>
              <ProgressButton action={resetEventProgress.bind(null, id)} label="Reset event progress" danger
                message="Return the event to draft, reset every team, and delete all scans?" />
            </div>
          </details>
        </div>
      </header>
      <Dashboard teams={teamsForDashboard} scans={feed} eventId={id} live={live} />
    </div>
  );
}

function scanAge(seconds: number) {
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  return `${Math.floor(seconds / 3600)}h`;
}
