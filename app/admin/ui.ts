// Shared Tailwind class strings. Look: "Arcade Pop" (thick ink outlines, hard shadows, flat colour).
// Tap targets are at least 48px tall.
export const card = "rounded-2xl border-[3px] border-ink bg-white p-5 shadow-pop sm:p-6";
export const label = "block text-sm font-bold text-ink";
export const input =
  "mt-1.5 block min-h-12 w-full rounded-xl border-[3px] border-ink bg-white px-4 py-3 text-base outline-none focus:ring-4 focus:ring-brand-blue disabled:bg-ink/10 disabled:text-ink/60";
const button =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border-[3px] border-ink px-5 py-3 text-base font-bold shadow-pop-sm transition active:translate-x-[3px] active:translate-y-[3px] active:shadow-none disabled:opacity-60";
export const btn = `${button} bg-brand-red text-white`;
export const btnPlain = `${button} bg-white text-ink`;
export const btnDanger = `${button} bg-white text-brand-red hover:bg-tint-red`;
export const sectionTitle = "font-heading text-xl font-bold";
// Small sticker used for counts and labels.
export const sticker = "rounded-lg border-2 border-ink bg-white px-2.5 py-0.5 text-sm font-bold";
