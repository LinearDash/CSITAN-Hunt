import Link from "next/link";
import { advanceTeam, resetEventProgress, resetTeam } from "../../../actions";
import { StatusBadge } from "../../../status-badge";
import { btnPlain, card, sectionTitle } from "../../../ui";
import { EventControls } from "../event-controls";
import { EventRefresh } from "../event-refresh";
import { clockTime, progressColumns, readEvent, stepLabel, teamOrder, type TeamProgress } from "../progress";
import { ProgressButton } from "./progress-button";
import { ScanFeed, type ScanEntry } from "./scan-feed";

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
    db.from("scans").select("id, scanned_at, status, flagged, teams!inner(display_name), checkpoints(name)")
      .eq("teams.event_id", id).order("scanned_at", { ascending: false }).order("id").limit(30),
  ]);
  const error = teams.error ?? summaries.error ?? scans.error;
  if (error) throw new Error(error.message);

  const stats = new Map(summaries.data!.map((row) => [row.team_id, row]));
  const sorted = (teams.data as unknown as TeamProgress[]).sort((a, b) => teamOrder(a.username, b.username));
  const feed = (scans.data as unknown as {
    id: string;
    scanned_at: string;
    status: ScanEntry["status"];
    flagged: boolean;
    teams: { display_name: string };
    checkpoints: { name: string } | null;
  }[]).map((scan) => ({
    id: scan.id, time: clockTime(scan.scanned_at), status: scan.status, flagged: scan.flagged,
    team: scan.teams.display_name, checkpoint: scan.checkpoints?.name ?? "Unknown code",
  }));

  return (
    <div className="space-y-7">
      {header}
      {live && <EventRefresh />}
      <EventControls key={event.status} eventId={id} status={event.status} startedAt={event.started_at} problems={[]} />
      <p className="text-sm font-semibold tabular-nums">Updated at {clockTime()}</p>

      <section className="space-y-3">
        <h2 className={sectionTitle}>Teams</h2>
        <table aria-label="Team progress" className="block w-full text-left md:table md:border-[3px] md:border-ink md:bg-white md:shadow-pop">
          <thead className="sr-only md:not-sr-only">
            <tr className="border-b-[3px] border-ink">
              {["Team", "Route", "Progress", "Last scan", "Flagged", "Actions"].map((label) => <th key={label} scope="col" className="p-2">{label}</th>)}
            </tr>
          </thead>
          <tbody className="block space-y-4 md:table-row-group md:space-y-0">
            {sorted.map((team) => {
              const summary = stats.get(team.id);
              const flagged = summary?.flagged_count ?? 0;
              return (
                <tr key={team.id} className={`${card} block space-y-2 wrap-anywhere md:table-row md:space-y-0 md:border-0 md:border-b-2 md:border-ink/20 md:p-0 md:shadow-none`}>
                  <th scope="row" className="block text-lg md:table-cell md:p-2 md:text-base">{team.display_name}</th>
                  <td className="block md:table-cell md:p-2">{team.routes?.name ?? "Unassigned"}</td>
                  <td className="block font-semibold md:table-cell md:p-2">
                    {team.finished_at ? <>Finished <time className="block font-normal" dateTime={team.finished_at}>{clockTime(team.finished_at)}</time></>
                      : stepLabel(team.current_step_index, team.routes?.route_steps.length ?? 0)}
                  </td>
                  <td className="block tabular-nums md:table-cell md:p-2">
                    <span className="md:hidden">Last scan </span>{summary?.scanned_at ? clockTime(summary.scanned_at) : "—"}
                  </td>
                  <td className="block md:table-cell md:p-2">
                    <span className="md:hidden">Flagged </span><span className={flagged > 0 ? "rounded-md bg-tint-red px-2 py-1 font-bold" : ""}>{flagged}</span>
                  </td>
                  <td className="block md:table-cell md:p-2">
                    <div className="flex flex-wrap gap-2">
                      <ProgressButton action={advanceTeam.bind(null, id, team.id)} label="Advance" disabled={!live || !!team.finished_at}
                        message={`Advance ${team.display_name} by one step?`} />
                      <ProgressButton action={resetTeam.bind(null, id, team.id)} label="Reset" disabled={!live} danger
                        message={`Reset ${team.display_name} to the start and delete its scans?`} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <ScanFeed scans={feed} />

      <section className={`${card} space-y-3 bg-tint-red`}>
        <h2 className={sectionTitle}>Danger zone</h2>
        <p>All teams go back to the start, all scans are deleted, and the event returns to draft.</p>
        <ProgressButton action={resetEventProgress.bind(null, id)} label="Reset event progress" danger
          message="Return the event to draft, reset every team, and delete all scans?" />
      </section>
    </div>
  );
}
