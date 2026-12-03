import Link from "next/link";
import { LogOut } from "lucide-react";
import { requireAdmin } from "@/lib/admin";
import { signOut } from "../login/actions";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await requireAdmin();
  return (
    <>
      <header className="sticky top-0 z-10 border-b border-ink/10 bg-white/90 backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
          <Link href="/admin" className="flex items-center gap-2 font-heading text-lg font-semibold">
            <span className="h-3 w-3 rounded-full bg-brand-red" />
            CSITAN Hunt
            <span className="rounded-md bg-tint-blue px-2 py-0.5 text-xs font-semibold text-brand-blue">Admin</span>
          </Link>
          <form action={signOut}>
            <button className="flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-medium text-ink/70 hover:bg-ink/5">
              <LogOut size={16} /> Log out
            </button>
          </form>
        </div>
      </header>
      <div className="mx-auto max-w-4xl px-4 py-8">{children}</div>
    </>
  );
}
