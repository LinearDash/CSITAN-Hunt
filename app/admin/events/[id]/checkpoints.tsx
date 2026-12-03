import type { Checkpoint } from "@/lib/types";
import { addCheckpoint, deleteCheckpoint, setFinal, updateCheckpoint } from "../../actions";
import { ConfirmButton } from "../../confirm-button";
import { btn, btnDanger, btnPlain, card, input } from "../../ui";
import { PhotoField } from "./photo-field";

// When locked (event not draft) only hint text and photo can change.
export function Checkpoints({ eventId, checkpoints, locked }: { eventId: string; checkpoints: Checkpoint[]; locked: boolean }) {
  return (
    <section className="space-y-3">
      <h2 className="font-heading text-xl font-semibold">Checkpoints</h2>
      <p className="text-sm text-ink/70">
        Exactly one checkpoint must be the final one. {locked && "The event has started, so only hints can be edited."}
      </p>

      {checkpoints.map((c) => (
        <details key={c.id} className={card}>
          <summary className="cursor-pointer font-medium">
            {c.name}
            {c.is_final && <span className="ml-2 rounded-full bg-tint-red px-2 py-0.5 text-xs text-brand-red">Final</span>}
          </summary>
          <form action={updateCheckpoint.bind(null, c.id, eventId)} className="mt-4 space-y-3">
            <label className="block text-sm font-medium">
              Name
              <input name="name" defaultValue={c.name} required disabled={locked} className={input} />
            </label>
            <label className="block text-sm font-medium">
              Hint text
              <textarea name="hint_text" defaultValue={c.hint_text} rows={3} className={input} />
            </label>
            <PhotoField eventId={eventId} initialUrl={c.hint_photo_url} />
            <button className={btn}>Save</button>
          </form>
          {!locked && (
            <div className="mt-4 flex gap-3 border-t border-ink/10 pt-4">
              {!c.is_final && (
                <form action={setFinal.bind(null, c.id, eventId)}>
                  <button className={btnPlain}>Make final</button>
                </form>
              )}
              <form action={deleteCheckpoint.bind(null, c.id, eventId)}>
                <ConfirmButton message={`Delete checkpoint "${c.name}"?`} className={btnDanger}>Delete</ConfirmButton>
              </form>
            </div>
          )}
        </details>
      ))}

      {!locked && (
        <form action={addCheckpoint.bind(null, eventId)} className={`${card} space-y-3`}>
          <h3 className="font-medium">Add checkpoint</h3>
          <label className="block text-sm font-medium">
            Name
            <input name="name" required className={input} />
          </label>
          <label className="block text-sm font-medium">
            Hint text (shown to the team heading here)
            <textarea name="hint_text" rows={3} className={input} />
          </label>
          <PhotoField eventId={eventId} initialUrl={null} />
          <button className={btn}>Add checkpoint</button>
        </form>
      )}
    </section>
  );
}
