import { ArrowDown, ArrowUp, Flag } from "lucide-react";
import type { Checkpoint, Route } from "@/lib/types";
import { addRoute, deleteRoute, moveStep } from "../../actions";
import { ConfirmButton } from "../../confirm-button";
import { btn, btnDanger, card, input, label, sectionTitle } from "../../ui";

// Every route holds every checkpoint; the final checkpoint is always last and cannot move.
export function Routes({ eventId, routes, checkpoints, locked }: { eventId: string; routes: Route[]; checkpoints: Checkpoint[]; locked: boolean }) {
  const byId = new Map(checkpoints.map((c) => [c.id, c]));
  const arrow = "grid h-11 w-11 place-items-center rounded-xl border-[3px] border-ink bg-white shadow-pop-sm active:translate-x-[3px] active:translate-y-[3px] active:shadow-none";

  return (
    <section className="space-y-3">
      <div className="flex items-baseline gap-3">
        <h2 className={sectionTitle}>Routes</h2>
        <span className="rounded-lg border-2 border-ink bg-white px-2.5 py-0.5 text-sm font-bold">{routes.length}</span>
      </div>
      <p className="text-sm text-ink/80">Each route visits all checkpoints in a different order and ends at the final one.</p>

      {routes.map((r) => {
        const steps = [...r.route_steps].sort((a, b) => a.step_order - b.step_order);
        return (
          <div key={r.id} className={card}>
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-heading text-lg font-bold">{r.name}</h3>
              {!locked && (
                <form action={deleteRoute.bind(null, r.id, eventId)}>
                  <ConfirmButton message={`Delete route "${r.name}"?`} className={btnDanger}>Delete route</ConfirmButton>
                </form>
              )}
            </div>
            <ol className="mt-4 space-y-2">
              {steps.map((s, i) => {
                const c = byId.get(s.checkpoint_id);
                return (
                  <li key={s.checkpoint_id} className="flex items-center gap-3 rounded-xl border-2 border-ink bg-paper p-2">
                    <span
                      className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-ink text-sm font-bold ${
                        c?.is_final ? "bg-brand-red text-white" : "bg-brand-blue text-ink"
                      }`}
                    >
                      {c?.is_final ? <Flag size={16} /> : i + 1}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-medium">
                      {c?.name}
                      {c?.is_final && <span className="ml-2 text-sm font-normal text-ink/80">final</span>}
                    </span>
                    {!locked && c && !c.is_final && (
                      <div className="flex gap-2">
                        <form action={moveStep.bind(null, r.id, c.id, -1, eventId)}>
                          <button className={arrow} aria-label={`Move ${c.name} up`}><ArrowUp size={18} /></button>
                        </form>
                        <form action={moveStep.bind(null, r.id, c.id, 1, eventId)}>
                          <button className={arrow} aria-label={`Move ${c.name} down`}><ArrowDown size={18} /></button>
                        </form>
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        );
      })}
      {routes.length === 0 && (
        <p className="rounded-2xl border-[3px] border-dashed border-ink bg-white/60 p-6 text-center">No routes yet.</p>
      )}

      {!locked && (
        <form action={addRoute.bind(null, eventId)} className={`${card} flex flex-col gap-4 sm:flex-row sm:items-end`}>
          <label className={`${label} flex-1`}>
            New route name
            <input name="name" required className={input} placeholder="Route A" />
          </label>
          <button className={btn}>Add route</button>
        </form>
      )}
    </section>
  );
}
