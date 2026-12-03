"use client";

import { useActionState } from "react";
import { signIn } from "./actions";

export function LoginForm({ next }: { next: string }) {
  const [error, action, pending] = useActionState(signIn, null);
  const field = "mt-1 w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-lg";

  return (
    <form action={action} className="mt-8 space-y-5 rounded-2xl bg-white p-6 shadow-card">
      <input type="hidden" name="next" value={next} />
      <label className="block text-sm font-medium">
        Username
        <input name="login" required autoCapitalize="none" autoCorrect="off" autoComplete="username" className={field} />
      </label>
      <label className="block text-sm font-medium">
        Password
        <input name="password" type="password" required autoComplete="current-password" className={field} />
      </label>
      {error && <p className="rounded-lg bg-tint-red px-3 py-2 text-sm text-brand-red">{error}</p>}
      <button
        disabled={pending}
        className="w-full rounded-xl bg-brand-red py-4 text-lg font-semibold text-white disabled:opacity-60"
      >
        {pending ? "Logging in..." : "Log in"}
      </button>
    </form>
  );
}
