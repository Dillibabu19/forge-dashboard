import { useState } from "react";
import { CopyButton } from "./ui/CopyButton";
import { Segmented } from "./ui/Segmented";

interface Props {
  label: string;
  tabs: { label: string; code: string }[];
}

export function CodeTabs({ label, tabs }: Props) {
  const [shown, setShown] = useState(tabs[0].label);
  const { code } = tabs.find((tab) => tab.label === shown)!;
  return (
    <div className="overflow-hidden rounded-lg border border-line">
      <div className="flex min-h-11 items-center justify-between gap-2 border-b border-line p-1.5">
        {tabs.length > 1 ? (
          <Segmented
            label={label}
            value={shown}
            options={tabs.map((tab) => ({ value: tab.label, label: tab.label }))}
            onChange={setShown}
          />
        ) : (
          <span className="px-2.5 text-ink-2">{shown}</span>
        )}
        <CopyButton value={code} label="Copy" />
      </div>
      {/* Focusable, so the arrow keys can scroll it sideways. */}
      <pre
        tabIndex={0}
        role="region"
        aria-label={shown}
        className="overflow-x-auto bg-panel p-4 font-mono text-xs leading-5 focus-visible:-outline-offset-2"
      >
        {code}
      </pre>
    </div>
  );
}
