"use client";

import { Printer } from "lucide-react";
import { Logo } from "@/components/logo";
import { btn } from "@/app/admin/ui";
import type { Slip } from "./actions";

export function Slips({ slips, loginUrl }: { slips: Slip[]; loginUrl: string }) {
  return (
    <section aria-labelledby="credential-slips" className="mt-6 print:mt-0 print:text-black">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h2 id="credential-slips" className="font-heading text-2xl font-semibold">Credential slips</h2>
          <p className="mt-1 rounded-lg border-2 border-ink bg-tint-red px-3 py-2 text-sm font-bold text-brand-red">Passwords are shown only now. If lost, use Reset password.</p>
        </div>
        <button type="button" className={btn} onClick={() => window.print()}><Printer size={18} /> Print slips</button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
      {slips.map(({ username, displayName, password }) => (
        <article key={username} className="break-inside-avoid rounded-xl border-[3px] border-dashed border-ink bg-white p-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-heading text-lg font-semibold">{displayName}</h3>
            <Logo height={28} />
          </div>
          <p className="break-all text-sm text-ink/80">{loginUrl}</p>
          <dl className="mt-3 space-y-2 text-sm text-ink/80">
            <div>
              <dt>Username</dt>
              <dd className="font-mono text-2xl font-semibold tracking-wide text-ink">{username}</dd>
            </div>
            <div>
              <dt>Password</dt>
              <dd className="font-mono text-2xl font-semibold tracking-widest text-ink">{password}</dd>
            </div>
          </dl>
        </article>
      ))}
      </div>
    </section>
  );
}
