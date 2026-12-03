import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Checkpoint, EventRow, Route } from "@/lib/types";
import { deleteEvent, updateEvent } from "../../actions";
import { ConfirmButton } from "../../confirm-button";
import { btn, btnDanger, btnPlain, card, input } from "../../ui";
import { Checkpoints } from "./checkpoints";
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

  const e = event.data as EventRow;
  const locked = e.status !== "draft";

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-2xl font-semibold">{e.name}</h1>
        <span className="rounded-full bg-tint-blue px-3 py-1 text-sm capitalize">{e.status}</span>
      </div>

      <form action={updateEvent.bind(null, id)} className={`${card} space-y-3`}>
        <label className="block text-sm font-medium">
          Name
          <input name="name" defaultValue={e.name} required className={input} />
        </label>
        <label className="block text-sm font-medium">
          Description
          <textarea name="description" defaultValue={e.description ?? ""} rows={2} className={input} />
        </label>
        <label className="block text-sm font-medium">
          Finish instruction (shown to finished teams, e.g. &quot;the main hall&quot;)
          <input name="finish_instruction" defaultValue={e.finish_instruction ?? ""} className={input} />
        </label>
        <label className="block text-sm font-medium">
          Minimum seconds between scans (faster scans are flagged, never blocked)
          <input name="min_scan_interval_seconds" type="number" min={0} defaultValue={e.min_scan_interval_seconds} className={input} />
        </label>
        <button className={btn}>Save details</button>
      </form>

      <Checkpoints eventId={id} checkpoints={(checkpoints.data ?? []) as Checkpoint[]} locked={locked} />
      <Routes eventId={id} routes={(routes.data ?? []) as Route[]} checkpoints={(checkpoints.data ?? []) as Checkpoint[]} locked={locked} />

      <div className="flex gap-3">
        <Link href={`/admin/events/${id}/qr`} className={btnPlain}>QR print page</Link>
        {e.status !== "live" && (
          <form action={deleteEvent.bind(null, id)}>
            <ConfirmButton message={`Delete event "${e.name}" and everything in it?`} className={btnDanger}>Delete event</ConfirmButton>
          </form>
        )}
      </div>
    </div>
  );
}
