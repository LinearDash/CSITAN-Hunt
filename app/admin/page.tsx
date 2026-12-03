import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { EventRow } from "@/lib/types";
import { createEvent } from "./actions";
import { btn, card, input } from "./ui";

export default async function AdminHome() {
  const db = await createClient();
  const { data } = await db.from("events").select("*").order("created_at", { ascending: false });
  const events = (data ?? []) as EventRow[];

  return (
    <div className="space-y-6">
      <h1 className="font-heading text-2xl font-semibold">Events</h1>

      <form action={createEvent} className={`${card} flex items-end gap-3`}>
        <label className="flex-1 text-sm font-medium">
          New event name
          <input name="name" required className={input} placeholder="CSITAN Hunt 2027" />
        </label>
        <button className={btn}>Create event</button>
      </form>

      <ul className="space-y-3">
        {events.map((e) => (
          <li key={e.id}>
            <Link href={`/admin/events/${e.id}`} className={`${card} flex items-center justify-between`}>
              <span className="font-medium">{e.name}</span>
              <span className="rounded-full bg-tint-blue px-3 py-1 text-sm capitalize">{e.status}</span>
            </Link>
          </li>
        ))}
        {events.length === 0 && <li className="text-ink/60">No events yet.</li>}
      </ul>
    </div>
  );
}
