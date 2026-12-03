import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function requireTeam() {
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile, error } = await db.from("profiles")
    .select("is_admin").eq("id", user.id).maybeSingle();
  if (error) throw new Error("Could not verify account role.");
  if (profile?.is_admin) redirect("/admin");
  return db;
}
