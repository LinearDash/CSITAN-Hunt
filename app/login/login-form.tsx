"use client";

import { useActionState } from "react";
import { signIn } from "./actions";
import { btn, card, input, label } from "@/app/admin/ui";

export function LoginForm({ next }: { next: string }) {
  const [error, action, pending] = useActionState(signIn, null);

  return (
    <form action={action} className={`${card} space-y-5`}>
      <input type="hidden" name="next" value={next} />
      <label className={label}>
        Username
        <input name="login" required autoCapitalize="none" autoCorrect="off" autoComplete="username" className={`${input} text-lg`} />
      </label>
      <label className={label}>
        Password
        <input name="password" type="password" required autoComplete="current-password" className={`${input} text-lg`} />
      </label>
      {error && (
        <p role="alert" className="rounded-xl border-[3px] border-ink bg-tint-red px-4 py-3 text-sm font-bold text-brand-red">{error}</p>
      )}
      <button disabled={pending} className={`${btn} w-full text-lg`}>
        {pending ? "Logging in..." : "Log in"}
      </button>
    </form>
  );
}
