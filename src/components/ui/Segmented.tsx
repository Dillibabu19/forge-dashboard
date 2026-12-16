import type { ReactNode } from "react";
import { ToggleGroup } from "radix-ui";

interface Props<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (value: T) => void;
}

export function Segmented<T extends string>({ label, value, options, onChange }: Props<T>) {
  return (
    <ToggleGroup.Root
      type="single"
      aria-label={label}
      value={value}
      // Radix sends "" when the selected option is pressed again.
      onValueChange={(next) => next && onChange(next as T)}
      className="inline-flex max-w-full gap-0.5 overflow-x-auto rounded-lg bg-hover p-0.5"
    >
      {options.map((option) => (
        <ToggleGroup.Item
          key={option.value}
          value={option.value}
          className="group h-8 whitespace-nowrap rounded-md px-2.5 text-ink-2 transition-colors hover:text-ink focus-visible:outline-offset-0 data-[state=on]:bg-raised data-[state=on]:font-medium data-[state=on]:text-ink data-[state=on]:shadow-sm dark:data-[state=on]:bg-line-strong md:h-7"
        >
          {option.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}
