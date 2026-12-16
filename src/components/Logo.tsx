import clsx from "clsx";

/** An anvil. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={clsx("shrink-0", className)} aria-hidden>
      <rect width="32" height="32" rx="7" fill="var(--solid)" />
      <path
        fill="var(--on-solid)"
        d="M6 10h20v3.200c-4.300 0-7.200 1.700-8 5.300h2.600V22H10.400v-3.500H13c-.5-2.900-3-4.700-7-5.100z"
      />
    </svg>
  );
}
