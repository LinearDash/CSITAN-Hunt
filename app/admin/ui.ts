// Shared Tailwind class strings for admin screens. Tap targets are at least 48px tall.
export const card = "rounded-2xl border border-ink/5 bg-white p-5 shadow-card sm:p-6";
export const label = "block text-sm font-medium text-ink";
export const input =
  "mt-1.5 block min-h-12 w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-base outline-none transition focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/20 disabled:bg-ink/5 disabled:text-ink/50";
const button = "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 py-3 text-base transition active:scale-[0.98] disabled:opacity-60";
export const btn = `${button} bg-brand-red font-semibold text-white hover:bg-brand-red/90`;
export const btnPlain = `${button} border border-ink/20 bg-white font-medium hover:bg-ink/5`;
export const btnDanger = `${button} border border-brand-red/40 bg-white font-medium text-brand-red hover:bg-tint-red`;
export const sectionTitle = "font-heading text-xl font-semibold";
