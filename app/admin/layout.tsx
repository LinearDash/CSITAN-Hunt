import Link from "next/link";
import { LogOut } from "lucide-react";
import { Logo } from "@/components/logo";
import { requireAdmin } from "@/lib/admin";
import { signOut } from "../login/actions";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await requireAdmin();
  return (
    <>
      <header className="sticky top-0 z-10 border-b-[3px] border-ink bg-teal text-white print:hidden">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
          <Link href="/admin" className="flex items-center gap-2 font-heading text-xl font-bold">
            <span className="rounded-lg border-2 border-ink bg-white px-2 py-1">
              <Logo height={30} />
            </span>
            <span className="hidden sm:inline">CSITAN Hunt</span>
            <span className="rounded-md border-2 border-ink bg-white px-2 py-0.5 text-xs font-bold text-ink">Admin</span>
          </Link>
          <form action={signOut}>
            <button className="flex min-h-11 items-center gap-2 rounded-xl border-2 border-ink bg-white px-3 text-sm font-bold text-ink">
              <LogOut size={16} /> Log out
            </button>
          </form>
        </div>
      </header>
      <div className="mx-auto max-w-4xl px-4 py-8 has-[.event-results]:max-w-7xl has-[.event-live]:max-w-none has-[.event-live]:p-0">{children}</div>
    </>
  );
}
