import { ChevronDown, Flag, ImageIcon } from "lucide-react";
import type { Checkpoint } from "@/lib/types";
import { addCheckpoint, deleteCheckpoint, setFinal, updateCheckpoint } from "../../actions";
import { ConfirmButton } from "../../confirm-button";
import { btn, btnDanger, btnPlain, card, input, label, sectionTitle } from "../../ui";
import { CheckpointAddForm, PhotoField } from "./photo-field";

// When locked (event not draft) only hint text and photo can change.
export function Checkpoints({ eventId, checkpoints, locked }: { eventId: string; checkpoints: Checkpoint[]; locked: boolean }) {
  return (
    <section className="space-y-3">
      <div className="flex items-baseline gap-3">
        <h2 className={sectionTitle}>Checkpoints</h2>
        <span className="rounded-lg border-2 border-ink bg-white px-2.5 py-0.5 text-sm font-bold">{checkpoints.length}</span>
      </div>
      <p className="text-sm text-ink/80">
        Exactly one checkpoint must be the final one. {locked && "The event has started, so only hints can be edited."}
      </p>

      {checkpoints.map((c) => (
        <details key={c.id} className={`${card} group p-0 sm:p-0`}>
          <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 p-4 sm:px-6 [&::-webkit-details-marker]:hidden">
            {c.hint_photo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={c.hint_photo_url} alt="" className="h-12 w-12 rounded-lg border-2 border-ink object-cover" />
            ) : (
              <span className="grid h-12 w-12 place-items-center rounded-lg border-2 border-ink bg-tint-blue text-ink/70"><ImageIcon size={20} /></span>
            )}
            <span className="min-w-0 flex-1 truncate font-semibold">{c.name}</span>
            {c.is_final && (
              <span className="flex items-center gap-1 rounded-lg border-2 border-ink bg-brand-red px-2.5 py-1 text-xs font-bold text-white">
                <Flag size={12} /> Final
              </span>
            )}
            <ChevronDown size={20} className="text-ink/40 transition group-open:rotate-180" />
          </summary>

          <div className="border-t-[3px] border-ink p-4 sm:p-6">
            <form action={updateCheckpoint.bind(null, c.id, eventId)} className="space-y-4">
              <label className={label}>
                Name
                <input name="name" defaultValue={c.name} required disabled={locked} className={input} />
              </label>
              <label className={label}>
                Hint text
                <textarea name="hint_text" defaultValue={c.hint_text} rows={3} className={input} />
              </label>
              <PhotoField eventId={eventId} initialUrl={c.hint_photo_url} />
              <button className={btn}>Save checkpoint</button>
            </form>
            {!locked && (
              <div className="mt-5 flex flex-wrap gap-3 border-t-2 border-ink/20 pt-5">
                {!c.is_final && (
                  <form action={setFinal.bind(null, c.id, eventId)}>
                    <button className={btnPlain}><Flag size={16} /> Make final</button>
                  </form>
                )}
                <form action={deleteCheckpoint.bind(null, c.id, eventId)}>
                  <ConfirmButton message={`Delete checkpoint "${c.name}"?`} className={btnDanger}>Delete</ConfirmButton>
                </form>
              </div>
            )}
          </div>
        </details>
      ))}
      {checkpoints.length === 0 && (
        <p className="rounded-2xl border-[3px] border-dashed border-ink bg-white/60 p-6 text-center">No checkpoints yet.</p>
      )}

      {!locked && (
        <CheckpointAddForm action={addCheckpoint.bind(null, eventId)} className={`${card} space-y-4`}>
          <h3 className="font-heading text-lg font-semibold">Add checkpoint</h3>
          <label className={label}>
            Name
            <input name="name" required className={input} />
          </label>
          <label className={label}>
            Hint text
            <textarea name="hint_text" rows={3} className={input} />
            <span className="mt-1 block text-xs text-ink/80">Shown to the team that is heading here.</span>
          </label>
          <PhotoField eventId={eventId} initialUrl={null} />
          <button className={btn}>Add checkpoint</button>
        </CheckpointAddForm>
      )}
    </section>
  );
}
