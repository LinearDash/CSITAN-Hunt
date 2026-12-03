import type { ReactNode } from "react";
import { Logo } from "@/components/logo";

export const huntButton = "min-h-20 w-full rounded-xl border-[3px] border-ink bg-brand-red px-4 py-3 font-bold text-white shadow-pop active:translate-x-[5px] active:translate-y-[5px] active:shadow-none";
export const resultTitle = "text-[26px] leading-tight font-bold";
export const badge = "mx-auto grid size-[120px] place-items-center rounded-2xl border-4 border-ink shadow-[6px_6px_0_var(--color-ink)]";

export function HuntFrame({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 pt-[max(1rem,env(safe-area-inset-top))] pr-[max(1.25rem,env(safe-area-inset-right))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1.25rem,env(safe-area-inset-left))]">
      <div className="w-fit rounded-xl border-[3px] border-ink bg-white p-1.5 shadow-pop-sm">
        <Logo height={32} />
      </div>
      {children}
    </main>
  );
}
