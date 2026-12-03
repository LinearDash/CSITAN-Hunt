"use client";

import { useActionState, useState } from "react";
import type { EventRow } from "@/lib/types";
import { endEvent, startEvent } from "../../actions";
import { btn, btnPlain, card } from "../../ui";

export function EventControls({ eventId, status, startedAt, problems, compact = false }: {
  eventId: string;
  status: EventRow["status"];
  startedAt: string | null;
  problems: string[];
  compact?: boolean;
}) {
  const draft = status === "draft";
  const [confirming, setConfirming] = useState(false);
  const [state, action, pending] = useActionState((draft ? startEvent : endEvent).bind(null, eventId), {});

  if (status === "ended") return <p className="font-semibold">Event ended</p>;

  return (
    <div className={compact ? "relative" : "space-y-3"}>
      {draft && problems.length > 0 && (
        <section className={card}>
          <h2 className="font-bold">Before you can start:</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {problems.map((problem) => <li key={problem}>{problem}</li>)}
          </ul>
        </section>
      )}
      {!draft && !compact && (
        <p className="font-semibold">
          Event is live.{startedAt && <> Started at <time dateTime={startedAt}>{new Date(startedAt).toLocaleString("en-GB", { timeZone: "Asia/Kathmandu", timeZoneName: "short" })}</time></>}
        </p>
      )}
      {(!confirming || compact) && (
        <button type="button" className={compact ? "inline-flex min-h-11 items-center rounded-xl border-[3px] border-ink bg-red-700 px-2 text-sm font-bold text-white shadow-pop-sm" : btn}
          disabled={draft && problems.length > 0} aria-expanded={compact ? confirming : undefined}
          onClick={() => setConfirming(!confirming)}>
          {draft ? "Start event" : "End event"}
        </button>
      )}
      {confirming && (
        <form action={action} className={compact ? `${card} absolute -right-12 top-full z-10 mt-2 w-72 space-y-2 text-sm` : "space-y-2"}>
          <p className="font-semibold">{draft ? "Start now? This locks checkpoints, routes and team assignments." : "End now? Teams will be unable to scan checkpoints."}</p>
          <div className="flex flex-wrap gap-2">
            <button className={btn} disabled={pending || problems.length > 0}>{pending ? "Saving..." : "Confirm"}</button>
            <button type="button" className={btnPlain} disabled={pending} onClick={() => setConfirming(false)}>Cancel</button>
          </div>
          {compact && state.error && <p role="alert" className="font-semibold text-red-800">{state.error}</p>}
        </form>
      )}
      {!compact && state.error && <p role="alert" className="rounded-xl border-[3px] border-ink bg-tint-red p-3 font-semibold">{state.error}</p>}
    </div>
  );
}
