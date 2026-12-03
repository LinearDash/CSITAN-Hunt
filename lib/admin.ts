import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Returns a Supabase client for the logged-in admin, or redirects.
// Every admin server action must call this first (layouts do not re-run on actions).
// RLS enforces the same rule in the database as a second layer.
export async function requireAdmin() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("is_admin").eq("id", data.user.id).single();
  if (!profile?.is_admin) redirect("/");
  return supabase;
}
