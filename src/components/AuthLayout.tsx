import type { ReactNode } from "react";
import { Logo } from "./Logo";

interface Props {
  title: string;
  description?: ReactNode;
  footer?: ReactNode;
  children?: ReactNode;
}

export function AuthLayout({ title, description, footer, children }: Props) {
  return (
    <main className="flex min-h-dvh flex-col items-center px-5 pb-16 pt-[16vh]">
      <title>{`${title} · Forge`}</title>
      <div className="w-full max-w-[340px]">
        <Logo className="size-9" />
        <h1 className="mt-6 text-title font-semibold">{title}</h1>
        {description && <div className="mt-1.5 text-ink-2">{description}</div>}
        {children && <div className="mt-6">{children}</div>}
        {footer && <div className="mt-6 text-ink-2">{footer}</div>}
      </div>
    </main>
  );
}

export function FormError({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="rounded-md border border-line-strong bg-panel px-3 py-2.5 text-bad-text"
    >
      {children}
    </div>
  );
}
