import { formatDateTime, formatRelative } from "../../lib/format";

/** A relative time, with the exact one on hover. */
export function Time({ value, fallback = "Never" }: { value: string | null; fallback?: string }) {
  if (!value) return <span className="text-ink-3">{fallback}</span>;
  return (
    <time dateTime={value} title={formatDateTime(value)}>
      {formatRelative(value)}
    </time>
  );
}
