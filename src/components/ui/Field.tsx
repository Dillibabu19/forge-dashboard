import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from "react";
import clsx from "clsx";

// 16px on phones, because iOS zooms the page when a smaller input is focused.
export const inputClass =
  "h-9 w-full min-w-0 rounded-md border border-line-strong bg-raised px-2.5 text-base text-ink placeholder:text-ink-3 " +
  "focus-visible:border-accent focus-visible:outline-offset-0 disabled:bg-panel disabled:text-ink-3 md:text-ui " +
  "aria-[invalid=true]:border-bad";

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: ReactNode;
  action?: ReactNode;
  ref?: Ref<HTMLInputElement>;
}

export function Field({ label, error, hint, action, className, ...props }: Props) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-medium">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={note ? `${id}-note` : undefined}
          className={clsx(inputClass, action && "pr-16")}
          {...props}
        />
        {action && <div className="absolute inset-y-0 right-1 flex items-center">{action}</div>}
      </div>
      {note && (
        <p id={`${id}-note`} className={clsx("mt-1.5", error ? "text-bad-text" : "text-ink-3")}>
          {note}
        </p>
      )}
    </div>
  );
}
