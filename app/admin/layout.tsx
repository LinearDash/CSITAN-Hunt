import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { signOut } from "../login/actions";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await requireAdmin();
  return (
    <>
      <header className="border-b border-ink/10 bg-white print:hidden">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
          <Link href="/admin" className="font-heading text-lg font-semibold text-brand-red">CSITAN Hunt Admin</Link>
          <form action={signOut}>
            <button className="text-sm font-medium text-ink/70 underline">Log out</button>
          </form>
        </div>
      </header>
      <div className="mx-auto max-w-4xl px-4 py-6">{children}</div>
    </>
  );
}
