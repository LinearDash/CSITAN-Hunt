import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "./login/actions";

// Milestone 1 placeholder: proves login and the admin/team split work.
// Milestones 2 and 4 replace this with redirects to /admin and /hunt.
export default async function Home() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("is_admin").single();

  return (
    <main className="mx-auto max-w-sm px-6 py-16">
      <h1 className="font-heading text-2xl font-semibold">Signed in</h1>
      <p className="mt-2 text-ink/70">
        You are logged in as {profile?.is_admin ? "an admin" : "a team"}.
      </p>
      <form action={signOut} className="mt-6">
        <button className="rounded-xl border border-ink/20 bg-white px-5 py-3 font-medium">Log out</button>
      </form>
    </main>
  );
}
