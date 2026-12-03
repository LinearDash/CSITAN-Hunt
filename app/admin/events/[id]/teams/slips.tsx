"use client";

import { btnPlain } from "@/app/admin/ui";
import type { Slip } from "./actions";

export function Slips({ slips, loginUrl }: { slips: Slip[]; loginUrl: string }) {
  return (
    <section aria-labelledby="credential-slips" className="mt-6 print:mt-0 print:text-black">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h2 id="credential-slips" className="font-heading text-lg font-semibold">Credential slips</h2>
          <p className="text-sm">Passwords are shown only now. If lost, use Reset password.</p>
        </div>
        <button type="button" className={btnPlain} onClick={() => window.print()}>Print</button>
      </div>
      {slips.map(({ username, displayName, password }) => (
        <article key={username} className="mb-3 break-inside-avoid border border-dashed border-ink/50 bg-white p-4">
          <h3 className="text-lg font-semibold">{displayName}</h3>
          <p className="break-all">{loginUrl}</p>
          <dl className="mt-2 flex flex-wrap gap-x-8 gap-y-2">
            <div>
              <dt>Username</dt>
              <dd className="font-mono text-2xl">{username}</dd>
            </div>
            <div>
              <dt>Password</dt>
              <dd className="font-mono text-2xl">{password}</dd>
            </div>
          </dl>
        </article>
      ))}
    </section>
  );
}
