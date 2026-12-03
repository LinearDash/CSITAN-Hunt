import { ArrowDown, ArrowUp } from "lucide-react";
import type { Checkpoint, Route } from "@/lib/types";
import { addRoute, deleteRoute, moveStep } from "../../actions";
import { ConfirmButton } from "../../confirm-button";
import { btn, btnDanger, card, input } from "../../ui";

// Every route holds every checkpoint; the final checkpoint is always last and cannot move.
export function Routes({ eventId, routes, checkpoints, locked }: { eventId: string; routes: Route[]; checkpoints: Checkpoint[]; locked: boolean }) {
  const byId = new Map(checkpoints.map((c) => [c.id, c]));
  const arrow = "rounded-lg border border-ink/20 p-2";

  return (
    <section className="space-y-3">
      <h2 className="font-heading text-xl font-semibold">Routes</h2>
      <p className="text-sm text-ink/70">Each route visits all checkpoints in a different order and ends at the final one.</p>

      {routes.map((r) => {
        const steps = [...r.route_steps].sort((a, b) => a.step_order - b.step_order);
        return (
          <div key={r.id} className={card}>
            <div className="flex items-center justify-between">
              <h3 className="font-medium">{r.name}</h3>
              {!locked && (
                <form action={deleteRoute.bind(null, r.id, eventId)}>
                  <ConfirmButton message={`Delete route "${r.name}"?`} className={btnDanger}>Delete route</ConfirmButton>
                </form>
              )}
            </div>
            <ol className="mt-3 space-y-2">
              {steps.map((s, i) => {
                const c = byId.get(s.checkpoint_id);
                return (
                  <li key={s.checkpoint_id} className="flex items-center gap-3">
                    <span className="w-6 text-right text-ink/50">{i + 1}.</span>
                    <span className="flex-1">{c?.name}{c?.is_final && " (final)"}</span>
                    {!locked && c && !c.is_final && (
                      <>
                        <form action={moveStep.bind(null, r.id, c.id, -1, eventId)}>
                          <button className={arrow} aria-label={`Move ${c.name} up`}><ArrowUp size={16} /></button>
                        </form>
                        <form action={moveStep.bind(null, r.id, c.id, 1, eventId)}>
                          <button className={arrow} aria-label={`Move ${c.name} down`}><ArrowDown size={16} /></button>
                        </form>
                      </>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        );
      })}

      {!locked && (
        <form action={addRoute.bind(null, eventId)} className={`${card} flex items-end gap-3`}>
          <label className="flex-1 text-sm font-medium">
            New route name
            <input name="name" required className={input} placeholder="Route A" />
          </label>
          <button className={btn}>Add route</button>
        </form>
      )}
    </section>
  );
}
