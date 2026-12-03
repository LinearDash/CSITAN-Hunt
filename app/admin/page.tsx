import Link from "next/link";
import { CalendarDays, ChevronRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { EventRow } from "@/lib/types";
import { createEvent } from "./actions";
import { StatusBadge } from "./status-badge";
import { btn, card, input, label } from "./ui";

export default async function AdminHome() {
  const db = await createClient();
  const { data } = await db.from("events").select("*").order("created_at", { ascending: false });
  const events = (data ?? []) as EventRow[];

  return (
    <div className="space-y-8">
      <h1 className="font-heading text-3xl font-semibold">Events</h1>

      <form action={createEvent} className={`${card} flex flex-col gap-4 sm:flex-row sm:items-end`}>
        <label className={`${label} flex-1`}>
          New event name
          <input name="name" required className={input} placeholder="CSITAN Hunt 2027" />
        </label>
        <button className={btn}>Create event</button>
      </form>

      <ul className="space-y-3">
        {events.map((e) => (
          <li key={e.id}>
            <Link href={`/admin/events/${e.id}`} className={`${card} flex items-center gap-4 transition hover:border-brand-blue/40`}>
              <div className="min-w-0 flex-1">
                <p className="truncate text-lg font-semibold">{e.name}</p>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-ink/60">
                  <CalendarDays size={14} />
                  Created {new Date(e.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                </p>
              </div>
              <StatusBadge status={e.status} />
              <ChevronRight size={20} className="text-ink/40" />
            </Link>
          </li>
        ))}
        {events.length === 0 && (
          <li className="rounded-2xl border border-dashed border-ink/20 p-8 text-center text-ink/60">
            No events yet. Create the first one above.
          </li>
        )}
      </ul>
    </div>
  );
}
