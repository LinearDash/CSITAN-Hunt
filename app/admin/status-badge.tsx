const styles = {
  draft: "bg-amber/20 text-[#8a5a00]",
  live: "bg-success/15 text-[#23702f]",
  ended: "bg-ink/10 text-ink/70",
} as const;

export function StatusBadge({ status }: { status: keyof typeof styles }) {
  return <span className={`rounded-full px-3 py-1 text-sm font-semibold capitalize ${styles[status]}`}>{status}</span>;
}
