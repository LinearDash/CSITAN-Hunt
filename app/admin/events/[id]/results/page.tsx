import Link from "next/link";
import { btnPlain, card, sectionTitle } from "../../../ui";
import { EventRefresh } from "../event-refresh";
import { clockTime, progressColumns, readEvent, stepLabel, teamOrder, type TeamProgress } from "../progress";

const podiumColors = ["bg-amber", "bg-tint-blue", "bg-[#e8b18b]"];
const podiumPositions = ["sm:col-start-2 sm:min-h-52", "sm:col-start-1 sm:min-h-44", "sm:col-start-3 sm:min-h-40"];

function duration(start: string | null, finish: string) {
  if (!start) return "—";
  const seconds = Math.max(0, Math.floor((Date.parse(finish) - Date.parse(start)) / 1000));
  return [Math.floor(seconds / 3600), String(Math.floor(seconds / 60) % 60).padStart(2, "0"),
    String(seconds % 60).padStart(2, "0")].join(":");
}

export default async function ResultsPage({ params }: PageProps<"/admin/events/[id]/results">) {
  const { id } = await params;
  const { db, event } = await readEvent(id);
  const { data, error } = await db.from("teams").select(progressColumns).eq("event_id", id)
    .order("finished_at", { nullsFirst: false }).order("username");
  if (error) throw new Error(error.message);

  const teams = data as unknown as TeamProgress[];
  const unfinished = teams.filter((team) => !team.finished_at).sort((a, b) => teamOrder(a.username, b.username));
  let previous: string | undefined;
  let rank = 0;
  const ranked: (TeamProgress & { rank: number; finish: string; elapsed: string })[] = [];
  for (const team of teams) {
    const finish = team.finished_at;
    if (!finish) continue;
    if (finish !== previous) rank = ranked.length + 1;
    previous = finish;
    ranked.push({ ...team, rank, finish, elapsed: duration(event.started_at, finish) });
  }

  return (
    <div className="event-results space-y-7">
      {event.status === "live" && <EventRefresh />}
      <header className="space-y-3">
        <Link href={`/admin/events/${id}${event.status === "draft" ? "" : "/live"}`} className={btnPlain}>
          {event.status === "draft" ? "Back to event" : "Live dashboard"}
        </Link>
        <p className="text-lg font-bold wrap-anywhere">{event.name}</p>
        <h1 className="font-heading text-4xl font-bold sm:text-6xl">Results</h1>
      </header>
      {ranked.length === 0 ? <p className={`${card} text-xl font-bold`}>No teams have finished yet.</p> : (
        <>
          <ol aria-label="Podium" className="grid items-end gap-4 sm:grid-cols-3">
            {ranked.slice(0, 3).map((team, index) => (
              <li key={team.id} className={`rounded-2xl border-[3px] border-ink p-5 text-center shadow-pop sm:row-start-1 ${podiumPositions[index]} ${podiumColors[index]}`}>
                <p className="font-heading text-5xl font-bold">{team.rank}</p>
                <h2 className="mt-2 text-2xl font-bold wrap-anywhere">{team.display_name}</h2>
                <p className="mt-1 text-xl font-semibold tabular-nums">{team.elapsed}</p>
              </li>
            ))}
          </ol>
          <section className={`${card} space-y-3 px-3`}>
            <h2 className={sectionTitle}>Full ranking</h2>
            <table className="w-full table-fixed text-left tabular-nums sm:text-xl">
              <thead className="border-b-[3px] border-ink">
                <tr>
                  <th scope="col" className="w-12 py-2 sm:w-20">Rank</th>
                  <th scope="col">Team</th>
                  <th scope="col" className="w-[5rem] text-right sm:w-1/5">Duration</th>
                  <th scope="col" className="w-[5rem] text-right sm:w-1/5">Finish time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/20">
                {ranked.map((team) => (
                  <tr key={team.id}>
                    <td className="py-3 font-bold">{team.rank}</td>
                    <th scope="row" className="pr-2 wrap-anywhere">{team.display_name}</th>
                    <td className="text-right">{team.elapsed}</td>
                    <td className="text-right"><time dateTime={team.finish}>{clockTime(team.finish)}</time></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
      {unfinished.length > 0 && (
        <section className={`${card} space-y-3 text-ink/75`}>
          <h2 className={sectionTitle}>Not finished</h2>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {unfinished.map((team) => (
              <li key={team.id} className="flex flex-wrap justify-between gap-x-3 border-b border-ink/20 pb-1 wrap-anywhere">
                <strong>{team.display_name}</strong>
                <span>{stepLabel(team.current_step_index, team.routes?.route_steps.length ?? 0)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
