"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/server";

type AdminDb = Awaited<ReturnType<typeof requireAdmin>>;
export type Slip = { username: string; displayName: string; password: string };

function password() {
  const alphabet = "ACDEFHJKMNPQRTUVWXY34679";
  const limit = 256 - (256 % alphabet.length);
  let result = "";
  while (result.length < 8) {
    for (const byte of randomBytes(8)) {
      if (byte < limit) result += alphabet[byte % alphabet.length];
      if (result.length === 8) break;
    }
  }
  return result;
}

async function requireDraft(db: AdminDb, eventId: string) {
  const { data, error } = await db.from("events").select("status").eq("id", eventId).single();
  if (error) throw new Error(error.message);
  if (data.status !== "draft") throw new Error("The event must be draft.");
}

const refresh = (eventId: string) => revalidatePath(`/admin/events/${eventId}/teams`);

export async function createTeams(eventId: string, form: FormData) {
  const db = await requireAdmin();
  const count = Number(form.get("count"));
  if (!Number.isInteger(count) || count < 1 || count > 60) {
    throw new Error("Enter a whole number from 1 to 60.");
  }
  await requireDraft(db, eventId);

  const { data: highest, error } = await db.rpc("highest_team_number");
  if (error) throw new Error(error.message);
  const first = BigInt(highest) + BigInt(1);
  const auth = createAdminClient().auth.admin;
  const slips: Slip[] = [];
  const rows: { event_id: string; user_id: string; display_name: string; username: string }[] = [];

  try {
    for (let index = 0; index < count; index++) {
      const suffix = String(first + BigInt(index)).padStart(2, "0");
      const slip = { username: `team${suffix}`, displayName: `Team ${suffix}`, password: password() };
      const { data, error } = await auth.createUser({
        email: `${slip.username}@hunt.local`,
        email_confirm: true,
        password: slip.password,
        user_metadata: { display_name: slip.displayName },
      });
      if (error) throw new Error(error.message);
      rows.push({ event_id: eventId, user_id: data.user.id, display_name: slip.displayName, username: slip.username });
      slips.push(slip);
    }

    // One insert commits the entire batch or leaves only the Auth users to clean up.
    const { error } = await db.from("teams").insert(rows);
    if (error) throw new Error(error.message);
  } catch (error) {
    const cleanup = await Promise.allSettled(rows.map(({ user_id }) => auth.deleteUser(user_id)));
    const failed = cleanup.some((result) => result.status === "rejected" || result.value.error);
    if (failed) throw new Error("Team creation failed and some Auth accounts could not be removed.", { cause: error });
    throw error;
  }

  refresh(eventId);
  return { slips };
}

export async function resetPassword(eventId: string, form: FormData) {
  const db = await requireAdmin();
  const teamId = String(form.get("teamId") ?? "");
  const { data: team, error } = await db.from("teams").select("username, display_name, user_id")
    .eq("event_id", eventId).eq("id", teamId).single();
  if (error) throw new Error(error.message);

  const nextPassword = password();
  const { error: resetError } = await createAdminClient().auth.admin.updateUserById(team.user_id, {
    password: nextPassword,
  });
  if (resetError) throw new Error(resetError.message);
  return { slips: [{ username: team.username, displayName: team.display_name, password: nextPassword }] };
}

export async function saveTeam(eventId: string, teamId: string, form: FormData) {
  const db = await requireAdmin();
  const displayName = String(form.get("displayName") ?? "").trim();
  if (!displayName) throw new Error("Enter a team display name.");

  const changes: { display_name: string; route_id?: string | null } = { display_name: displayName };
  if (form.has("routeId")) {
    await requireDraft(db, eventId);
    const routeId = String(form.get("routeId") ?? "");
    if (routeId) {
      const { error } = await db.from("routes").select("id").eq("event_id", eventId).eq("id", routeId).single();
      if (error) throw new Error("Choose a route from this event.");
    }
    changes.route_id = routeId || null;
  }

  const { error } = await db.from("teams").update(changes)
    .eq("event_id", eventId).eq("id", teamId).select("id").single();
  if (error) throw new Error(error.message);
  refresh(eventId);
}

export async function assignEvenly(eventId: string) {
  const db = await requireAdmin();
  await requireDraft(db, eventId);
  const { error } = await db.rpc("assign_routes_evenly", { p_event: eventId });
  if (error) throw new Error(error.message);
  refresh(eventId);
}
