"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/server";

const str = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

function check(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

const refresh = (eventId: string) => revalidatePath(`/admin/events/${eventId}`);

// ---------- events ----------

export async function createEvent(form: FormData) {
  const db = await requireAdmin();
  const { data, error } = await db.from("events").insert({ name: str(form, "name") }).select("id").single();
  check(error);
  redirect(`/admin/events/${data!.id}`);
}

export async function updateEvent(eventId: string, form: FormData) {
  const db = await requireAdmin();
  const { error } = await db.from("events").update({
    name: str(form, "name"),
    description: str(form, "description") || null,
    finish_instruction: str(form, "finish_instruction") || null,
    min_scan_interval_seconds: Number(str(form, "min_scan_interval_seconds")) || 0,
  }).eq("id", eventId);
  check(error);
  refresh(eventId);
}

export async function deleteEvent(eventId: string) {
  const db = await requireAdmin();
  const { data: teams, error } = await db.from("teams").select("user_id").eq("event_id", eventId);
  check(error);
  check((await db.from("events").delete().eq("id", eventId)).error); // database blocks live events
  // Team logins belong to the event. Remove them too so usernames are not left reserved.
  const auth = createAdminClient().auth.admin;
  const results = await Promise.all((teams ?? []).map(async (t) => {
    const { error } = await auth.deleteUser(t.user_id);
    return error ? `${t.user_id}: ${error.message}` : null;
  }));
  const failures = results.filter(Boolean);
  check(failures.length ? { message: `Event deleted, but these team logins could not be removed: ${failures.join("; ")}` } : null);
  redirect("/admin");
}

// ---------- checkpoints ----------
// Every change re-syncs the routes so each route still contains every checkpoint once.

export async function addCheckpoint(eventId: string, form: FormData) {
  const db = await requireAdmin();
  check((await db.from("checkpoints").insert({
    event_id: eventId,
    name: str(form, "name"),
    hint_text: str(form, "hint_text"),
    hint_photo_url: str(form, "hint_photo_url") || null,
  })).error);
  check((await db.rpc("resync_routes", { p_event: eventId })).error);
  refresh(eventId);
}

export async function updateCheckpoint(checkpointId: string, eventId: string, form: FormData) {
  const db = await requireAdmin();
  const changes: Record<string, string | null> = {
    hint_text: str(form, "hint_text"),
    hint_photo_url: str(form, "hint_photo_url") || null,
  };
  // The name field is disabled (not submitted) once the event is live.
  if (form.has("name")) changes.name = str(form, "name");
  check((await db.from("checkpoints").update(changes).eq("id", checkpointId)).error);
  refresh(eventId);
}

export async function deleteCheckpoint(checkpointId: string, eventId: string) {
  const db = await requireAdmin();
  check((await db.from("checkpoints").delete().eq("id", checkpointId)).error);
  check((await db.rpc("resync_routes", { p_event: eventId })).error);
  refresh(eventId);
}

export async function setFinal(checkpointId: string, eventId: string) {
  const db = await requireAdmin();
  check((await db.rpc("set_final_checkpoint", { p_checkpoint: checkpointId })).error);
  refresh(eventId);
}

// ---------- routes ----------

export async function addRoute(eventId: string, form: FormData) {
  const db = await requireAdmin();
  const { data, error } = await db.from("routes").insert({ event_id: eventId, name: str(form, "name") }).select("id").single();
  check(error);
  check((await db.rpc("resync_routes", { p_event: eventId })).error);
  check((await db.rpc("shuffle_route", { p_route: data!.id })).error);
  refresh(eventId);
}

export async function deleteRoute(routeId: string, eventId: string) {
  const db = await requireAdmin();
  check((await db.from("routes").delete().eq("id", routeId)).error);
  refresh(eventId);
}

export async function moveStep(routeId: string, checkpointId: string, dir: number, eventId: string) {
  const db = await requireAdmin();
  check((await db.rpc("move_route_step", { p_route: routeId, p_checkpoint: checkpointId, p_dir: dir })).error);
  refresh(eventId);
}

export async function startEvent(eventId: string): Promise<{ error?: string }> {
  const db = await requireAdmin();
  const { error } = await db.rpc("start_event", { p_event: eventId });
  if (error) return { error: error.message };
  refresh(eventId);
  revalidatePath("/admin");
  return {};
}

export async function endEvent(eventId: string): Promise<{ error?: string }> {
  const db = await requireAdmin();
  const { error } = await db.rpc("end_event", { p_event: eventId });
  if (error) return { error: error.message };
  refresh(eventId);
  revalidatePath("/admin");
  return {};
}

export async function advanceTeam(eventId: string, teamId: string): Promise<{ error?: string }> {
  const db = await requireAdmin();
  const { error } = await db.rpc("advance_team", { p_team: teamId });
  if (error) return { error: error.message };
  revalidatePath(`/admin/events/${eventId}/live`);
  revalidatePath(`/admin/events/${eventId}/results`);
  return {};
}

export async function resetTeam(eventId: string, teamId: string): Promise<{ error?: string }> {
  const db = await requireAdmin();
  const { error } = await db.rpc("reset_team", { p_team: teamId });
  if (error) return { error: error.message };
  revalidatePath(`/admin/events/${eventId}/live`);
  revalidatePath(`/admin/events/${eventId}/results`);
  return {};
}

export async function resetEventProgress(eventId: string): Promise<{ error?: string }> {
  const db = await requireAdmin();
  const { error } = await db.rpc("reset_event_progress", { p_event: eventId });
  if (error) return { error: error.message };
  refresh(eventId);
  revalidatePath(`/admin/events/${eventId}/live`);
  revalidatePath(`/admin/events/${eventId}/results`);
  revalidatePath("/admin");
  return {};
}
