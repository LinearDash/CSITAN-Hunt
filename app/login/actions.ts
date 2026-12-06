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
  const { data, error } = await supabase.auth.signInWithPassword({
    email: toEmail(String(form.get("login") ?? "")),
    password: String(form.get("password") ?? ""),
  });
  if (error) return "Wrong username or password.";

  // Only allow same-site paths as the post-login destination.
  const next = String(form.get("next") ?? "");
  const destination = next.startsWith("/") && !next.startsWith("//") && !/[\\\x00-\x1f\x7f-\x9f]/.test(next) ? next : "/";

  if (data.user) {
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("is_admin")
      .eq("id", data.user.id)
      .maybeSingle();

    if (!profileError && profile?.is_admin) {
      const adminNext = destination.startsWith("/admin") &&
        new URL(destination, "http://localhost").pathname.startsWith("/admin");
      redirect(adminNext ? destination : "/admin");
    }
  }

  redirect(destination);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
