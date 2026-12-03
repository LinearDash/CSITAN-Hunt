"use client";

import { useActionState, useState } from "react";
import type { EventRow } from "@/lib/types";
import { endEvent, startEvent } from "../../actions";
import { btn, btnPlain, card } from "../../ui";

export function EventControls({ eventId, status, startedAt, problems }: {
  eventId: string;
  status: EventRow["status"];
  startedAt: string | null;
  problems: string[];
}) {
  const draft = status === "draft";
  const [confirming, setConfirming] = useState(false);
  const [state, action, pending] = useActionState((draft ? startEvent : endEvent).bind(null, eventId), {});

  if (status === "ended") return <p className="font-semibold">Event ended</p>;

  return (
    <div className="space-y-3">
      {draft && problems.length > 0 && (
        <section className={card}>
          <h2 className="font-bold">Before you can start:</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {problems.map((problem) => <li key={problem}>{problem}</li>)}
          </ul>
        </section>
      )}
      {!draft && (
        <p className="font-semibold">
          Event is live.{startedAt && <> Started at <time dateTime={startedAt}>{new Date(startedAt).toLocaleString("en-GB", { timeZone: "Asia/Kathmandu", timeZoneName: "short" })}</time></>}
        </p>
      )}
      {confirming ? (
        <form action={action} className="space-y-2">
          <p className="font-semibold">{draft ? "Start now? This locks checkpoints, routes and team assignments." : "End now? Teams will be unable to scan checkpoints."}</p>
          <div className="flex flex-wrap gap-2">
            <button className={btn} disabled={pending || problems.length > 0}>{pending ? "Saving..." : "Confirm"}</button>
            <button type="button" className={btnPlain} disabled={pending} onClick={() => setConfirming(false)}>Cancel</button>
          </div>
        </form>
      ) : (
        <button type="button" className={btn} disabled={draft && problems.length > 0} onClick={() => setConfirming(true)}>
          {draft ? "Start event" : "End event"}
        </button>
      )}
      {state.error && <p role="alert" className="rounded-xl border-[3px] border-ink bg-tint-red p-3 font-semibold">{state.error}</p>}
    </div>
  );
}
