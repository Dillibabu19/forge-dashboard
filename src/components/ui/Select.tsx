import { Select as Radix } from "radix-ui";
import clsx from "clsx";
import { Check, ChevronDown } from "lucide-react";

interface Props {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
}

export function Select({ label, value, options, onChange, disabled, className }: Props) {
  return (
    <Radix.Root value={value} onValueChange={onChange} disabled={disabled}>
      <Radix.Trigger
        aria-label={label}
        className={clsx(
          "inline-flex h-9 items-center justify-between gap-2 whitespace-nowrap rounded-md border border-line-strong bg-raised pl-3 pr-2 transition-colors hover:bg-hover md:h-8",
          "disabled:cursor-not-allowed disabled:bg-panel disabled:text-ink-3",
          className,
        )}
      >
        <Radix.Value />
        <ChevronDown className="size-3.5 text-ink-3" aria-hidden />
      </Radix.Trigger>
      <Radix.Portal>
        <Radix.Content
          position="popper"
          sideOffset={4}
          className="z-50 min-w-[var(--radix-select-trigger-width)] animate-pop-in rounded-lg bg-raised p-1 shadow-overlay"
        >
          <Radix.Viewport>
            {options.map((option) => (
              <Radix.Item
                key={option.value}
                value={option.value}
                className="flex h-8 cursor-default select-none items-center justify-between gap-6 rounded-md px-2 outline-none data-[highlighted]:bg-hover"
              >
                <Radix.ItemText>{option.label}</Radix.ItemText>
                <Radix.ItemIndicator>
                  <Check className="size-3.5" aria-hidden />
                </Radix.ItemIndicator>
              </Radix.Item>
            ))}
          </Radix.Viewport>
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  );
}
