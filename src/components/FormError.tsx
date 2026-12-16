import type { ReactNode } from "react";

export function FormError({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="rounded-md border border-line-strong bg-panel px-3 py-2.5 text-bad-text">
      {children}
    </div>
  );
}
