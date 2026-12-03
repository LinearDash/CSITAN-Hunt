import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, QrCode, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { Checkpoint, EventRow, Route } from "@/lib/types";
import { deleteEvent, updateEvent } from "../../actions";
import { ConfirmButton } from "../../confirm-button";
import { StatusBadge } from "../../status-badge";
import { btn, btnDanger, btnPlain, card, input, label, sectionTitle } from "../../ui";
import { Checkpoints } from "./checkpoints";
import { EventControls } from "./event-controls";
import { Routes } from "./routes";

export default async function EventPage({ params }: PageProps<"/admin/events/[id]">) {
  const { id } = await params;
  const db = await createClient();

  const [event, checkpoints, routes] = await Promise.all([
    db.from("events").select("*").eq("id", id).maybeSingle(),
    db.from("checkpoints").select("*").eq("event_id", id).order("created_at"),
    db.from("routes").select("id, name, route_steps(checkpoint_id, step_order)").eq("event_id", id).order("created_at"),
  ]);
  if (!event.data) notFound();

  const e = event.data as EventRow & { started_at: string | null };
  const locked = e.status !== "draft";
  const readiness = locked ? null : await db.rpc("event_problems", { p_event: id });
  const problems: string[] = readiness?.error
    ? [readiness.error.message]
    : readiness?.data ?? [];

  return (
    <div className="space-y-10">
      <div className="space-y-4">
        <Link href="/admin" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink/80 hover:text-ink">
          <ArrowLeft size={16} /> All events
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-heading text-3xl font-bold">{e.name}</h1>
          <StatusBadge status={e.status} />
        </div>
        <EventControls key={e.status} eventId={id} status={e.status} startedAt={e.started_at} problems={problems} />
        <div className="flex flex-wrap gap-3">
          <Link href={`/admin/events/${id}/teams`} className={btnPlain}><Users size={18} /> Teams</Link>
          <Link href={`/admin/events/${id}/qr`} className={btnPlain}><QrCode size={18} /> QR print page</Link>
          {locked && <Link href={`/admin/events/${id}/live`} className={btnPlain}>Live dashboard</Link>}
          {e.status === "ended" && <Link href={`/admin/events/${id}/results`} className={btnPlain}>Results</Link>}
        </div>
      </div>

      <section className="space-y-3">
        <h2 className={sectionTitle}>Event details</h2>
        <form action={updateEvent.bind(null, id)} className={`${card} space-y-4`}>
          <label className={label}>
            Name
            <input name="name" defaultValue={e.name} required className={input} />
          </label>
          <label className={label}>
            Description
            <textarea name="description" defaultValue={e.description ?? ""} rows={2} className={input} />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={label}>
              Finish instruction
              <input name="finish_instruction" defaultValue={e.finish_instruction ?? ""} placeholder="the main hall" className={input} />
              <span className="mt-1 block text-xs text-ink/80">Finished teams see: go to this place and wait for the results.</span>
            </label>
            <label className={label}>
              Minimum seconds between scans
              <input name="min_scan_interval_seconds" type="number" min={0} defaultValue={e.min_scan_interval_seconds} className={input} />
              <span className="mt-1 block text-xs text-ink/80">Faster scans are flagged, never blocked.</span>
            </label>
          </div>
          <button className={btn}>Save details</button>
        </form>
      </section>

      <Checkpoints eventId={id} checkpoints={(checkpoints.data ?? []) as Checkpoint[]} locked={locked} />
      <Routes eventId={id} routes={(routes.data ?? []) as Route[]} checkpoints={(checkpoints.data ?? []) as Checkpoint[]} locked={locked} />

      {e.status !== "live" && (
        <section className="rounded-2xl border-[3px] border-ink bg-tint-red p-5 shadow-pop sm:p-6">
          <h2 className="font-heading text-lg font-bold text-brand-red">Delete event</h2>
          <p className="mt-1 text-sm text-ink/80">Removes the event with its checkpoints, routes and teams. This cannot be undone.</p>
          <form action={deleteEvent.bind(null, id)} className="mt-4">
            <ConfirmButton message={`Delete event "${e.name}" and everything in it?`} className={btnDanger}>Delete event</ConfirmButton>
          </form>
        </section>
      )}
    </div>
  );
}
