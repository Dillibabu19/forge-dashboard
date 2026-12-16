import type { ButtonHTMLAttributes } from "react";
import clsx from "clsx";
import { LoaderCircle } from "lucide-react";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "danger-quiet";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-solid text-on-solid hover:bg-solid-hover",
  secondary: "border border-line-strong bg-raised text-ink hover:bg-hover",
  ghost: "text-ink-2 hover:bg-hover hover:text-ink",
  danger: "bg-bad-solid text-white hover:brightness-110",
  "danger-quiet": "border border-line-strong bg-raised text-bad-text hover:bg-hover",
};

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  loading?: boolean;
  icon?: boolean;
}

export function Button({
  variant = "secondary",
  loading = false,
  icon = false,
  type = "button",
  className,
  onClick,
  children,
  ...props
}: Props) {
  return (
    <button
      type={type}
      // Not `disabled`, which would drop the keyboard focus while something loads.
      aria-disabled={loading || undefined}
      onClick={loading ? (event) => event.preventDefault() : onClick}
      className={clsx(
        "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md font-medium transition-colors md:h-8",
        "disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-progress aria-disabled:opacity-50",
        icon ? "w-9 md:w-8" : "px-3",
        VARIANTS[variant],
        className,
      )}
      {...props}
    >
      {loading && <LoaderCircle className="size-3.5 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}
