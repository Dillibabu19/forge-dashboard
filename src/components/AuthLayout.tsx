import type { ReactNode } from "react";
import { useAuthSite } from "../lib/authSite";
import { Logo } from "./Logo";
import { TenantLogo } from "./TenantLogo";

interface Props {
  title: string;
  description?: ReactNode;
  footer?: ReactNode;
  children?: ReactNode;
}

export function AuthLayout({ title, description, footer, children }: Props) {
  const { name, logo_url, isForge } = useAuthSite();
  return (
    <main className="flex min-h-dvh flex-col items-center px-5 pb-8 pt-[16vh]">
      <title>{`${title} · ${name}`}</title>
      <div className="w-full max-w-[340px]">
        {isForge ? (
          <Logo className="size-9" />
        ) : (
          <div className="flex items-center gap-2.5">
            <TenantLogo name={name} url={logo_url} className="size-9 text-base" />
            <span className="truncate font-medium">{name}</span>
          </div>
        )}
        <h1 className="mt-6 text-title font-semibold">{title}</h1>
        {description && <div className="mt-1.5 text-ink-2">{description}</div>}
        {children && <div className="mt-6">{children}</div>}
        {footer && <div className="mt-6 text-ink-2">{footer}</div>}
      </div>
      {!isForge && (
        <p className="mt-auto flex items-center gap-1.5 pt-12 text-xs text-ink-3">
          <Logo className="size-3.5" />
          Sign-in by Forge
        </p>
      )}
    </main>
  );
}
