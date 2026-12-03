import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { EventRow } from "@/lib/types";

export const progressColumns = "id, username, display_name, current_step_index, finished_at, routes(name, route_steps(step_order))";

export async function readEvent(id: string) {
  const db = await createClient();
  const { data, error } = await db.from("events").select("id, name, status, started_at").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) notFound();
  return { db, event: data as Pick<EventRow, "id" | "name" | "status"> & { started_at: string | null } };
}

export const teamOrder = new Intl.Collator("en", { numeric: true }).compare;

export function stepLabel(index: number, total: number) {
  return total ? `Step ${Math.min(index + 1, total)} of ${total}` : "No route";
}

export function clockTime(value: string | number = Date.now()) {
  return new Date(value).toLocaleTimeString("en-GB", { timeZone: "Asia/Kathmandu" });
}

export type TeamProgress = {
  id: string;
  username: string;
  display_name: string;
  current_step_index: number;
  finished_at: string | null;
  routes: { name: string; route_steps: { step_order: number }[] } | null;
};
