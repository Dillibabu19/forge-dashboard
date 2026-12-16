import clsx from "clsx";
import type { UserStatus } from "../../api/types";

const STATUS: Record<UserStatus, { label: string; color: string }> = {
  active: { label: "Active", color: "bg-good" },
  pending: { label: "Pending", color: "bg-warn" },
  suspended: { label: "Suspended", color: "bg-bad" },
};

export function Status({ value }: { value: UserStatus }) {
  const { label, color } = STATUS[value];
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span className={clsx("size-2 rounded-full", color)} aria-hidden />
      {label}
    </span>
  );
}
