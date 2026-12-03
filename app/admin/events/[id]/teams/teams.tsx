"use client";

import { useActionState } from "react";
import { ConfirmButton } from "@/app/admin/confirm-button";
import { btn, btnDanger, btnPlain, card, input } from "@/app/admin/ui";
import { assignEvenly, createTeams, resetPassword, saveTeam, type Slip } from "./actions";
import { Slips } from "./slips";

type Team = { id: string; username: string; display_name: string; route_id: string | null };
type Route = { id: string; name: string };

export function Teams({ eventId, eventName, draft, teams, routes, loginUrl }: {
  eventId: string;
  eventName: string;
  draft: boolean;
  teams: Team[];
  routes: Route[];
  loginUrl: string;
}) {
  const [result, issueCredentials, pending] = useActionState(
    (_previous: { slips: Slip[] } | null, form: FormData) =>
      form.has("teamId") ? resetPassword(eventId, form) : createTeams(eventId, form),
    null,
  );

  return (
    <>
      {result && !pending && <Slips slips={result.slips} loginUrl={loginUrl} />}
      <div className="space-y-4 print:hidden">
        <h1 className="font-heading text-2xl font-semibold">{eventName} teams</h1>
        {draft && (
          <form action={issueCredentials} className={`${card} flex flex-wrap items-end gap-3`}>
            <label className="text-sm font-medium">
              Number of teams
              <input name="count" type="number" min={1} max={60} required className={`${input} block`} />
            </label>
            <button className={btn} disabled={pending}>Create teams</button>
          </form>
        )}
        <section className={card}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-heading text-lg font-semibold">Teams</h2>
            {draft ? (
              <form action={assignEvenly.bind(null, eventId)}>
                <button className={`${btnPlain} disabled:opacity-50`} disabled={!teams.length || !routes.length}>
                  Assign evenly
                </button>
              </form>
            ) : <p className="text-sm text-ink/70">Locked: route assignments cannot change.</p>}
          </div>
          {teams.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr>
                    <th scope="col" className="px-2 py-2">Username</th>
                    <th scope="col" className="px-2 py-2">Display name</th>
                    <th scope="col" className="px-2 py-2">Route</th>
                    <th scope="col" className="px-2 py-2">Save changes</th>
                    <th scope="col" className="px-2 py-2">Reset password</th>
                  </tr>
                </thead>
                <tbody>
                  {teams.map((team) => {
                    const formId = `team-${team.id}`;
                    return (
                      <tr key={team.id} className="border-t border-ink/10">
                        <th scope="row" className="px-2 py-2 font-mono">{team.username}</th>
                        <td className="px-2 py-2">
                          <input key={team.display_name} form={formId} name="displayName" required
                            aria-label={`Display name for ${team.username}`} defaultValue={team.display_name}
                            className={`${input} min-w-32`} />
                        </td>
                        <td className="px-2 py-2">
                          {draft ? (
                            <select key={team.route_id} form={formId} name="routeId" defaultValue={team.route_id ?? ""}
                              aria-label={`Route for ${team.username}`} className={input}>
                              <option value="">No route</option>
                              {routes.map((route) => <option key={route.id} value={route.id}>{route.name}</option>)}
                            </select>
                          ) : routes.find((route) => route.id === team.route_id)?.name ?? "No route"}
                        </td>
                        <td className="px-2 py-2">
                          <form id={formId} action={saveTeam.bind(null, eventId, team.id)}>
                            <button className={btnPlain}>Save</button>
                          </form>
                        </td>
                        <td className="px-2 py-2">
                          <form action={issueCredentials}>
                            <input type="hidden" name="teamId" value={team.id} />
                            <fieldset disabled={pending} className="disabled:opacity-50">
                              <ConfirmButton className={btnDanger} message={`Reset the password for ${team.username}?`}>
                                Reset password
                              </ConfirmButton>
                            </fieldset>
                          </form>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : <p className="text-sm text-ink/70">No teams yet.</p>}
        </section>
      </div>
    </>
  );
}
