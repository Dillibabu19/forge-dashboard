import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";

interface Props {
  title: string;
  /** Shown before the title, for pages inside a list. */
  parent?: { label: string; to: string };
  actions?: ReactNode;
  children: ReactNode;
}

export function Page({ title, parent, actions, children }: Props) {
  return (
    <main className="mx-auto w-full max-w-[1120px] px-4 pb-20 pt-6 md:px-8 md:pt-8">
      <title>{`${title} · Forge`}</title>
      <header className="mb-6 flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="flex min-w-0 items-center gap-1.5 text-title">
          {parent && (
            <>
              <Link to={parent.to} className="rounded text-ink-3 hover:text-ink">
                {parent.label}
              </Link>
              <ChevronRight className="size-4 shrink-0 text-ink-3" aria-hidden />
            </>
          )}
          {/* Focusable by code: focus lands here when a dialog closes and its button is gone. */}
          <h1 className="truncate font-semibold focus:outline-none" title={title} tabIndex={-1}>
            {title}
          </h1>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </header>
      {children}
    </main>
  );
}

interface SectionProps {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}

/** A settings row: what it is on the left, the controls on the right. */
export function Section({ title, description, actions, children }: SectionProps) {
  return (
    <section className="grid gap-x-12 gap-y-4 border-t border-line py-8 md:grid-cols-[240px_minmax(0,1fr)]">
      <div>
        <h2 className="font-semibold">{title}</h2>
        {description && <div className="mt-1 text-ink-2">{description}</div>}
        {actions && <div className="mt-3">{actions}</div>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
