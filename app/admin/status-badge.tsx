const styles = {
  draft: "bg-white text-ink",
  live: "bg-success text-ink",
  ended: "bg-ink text-white",
} as const;

export function StatusBadge({ status }: { status: keyof typeof styles }) {
  return (
    <span className={`rounded-lg border-2 border-ink px-3 py-1 text-sm font-bold uppercase tracking-wide ${styles[status]}`}>
      {status}
    </span>
  );
}
