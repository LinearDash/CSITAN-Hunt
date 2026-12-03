import { redirect } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Logo } from "@/components/logo";
import { signOut } from "./login/actions";
import { btnPlain, card } from "./admin/ui";

// Admins go to /admin. Team home arrives in milestone 4; until then teams see a placeholder.
export default async function Home() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("is_admin").single();
  if (profile?.is_admin) redirect("/admin");

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6">
      <div className={`${card} space-y-3`}>
        <Logo height={56} />
        <h1 className="font-heading text-2xl font-bold">Signed in</h1>
        <p className="font-medium">The hunt screen is not built yet.</p>
        <form action={signOut} className="pt-2">
          <button className={btnPlain}><LogOut size={18} /> Log out</button>
        </form>
      </div>
    </main>
  );
}
