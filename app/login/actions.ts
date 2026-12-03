"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Teams type a username (e.g. team01); their account email is team01@hunt.local.
// Admins type their real email.
function toEmail(login: string) {
  const v = login.trim().toLowerCase();
  return v.includes("@") ? v : `${v}@hunt.local`;
}

export async function signIn(_prev: string | null, form: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: toEmail(String(form.get("login") ?? "")),
    password: String(form.get("password") ?? ""),
  });
  if (error) return "Wrong username or password.";

  // Only allow same-site paths as the post-login destination.
  const next = String(form.get("next") ?? "");
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
