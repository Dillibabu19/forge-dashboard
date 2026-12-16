import type { ReactNode } from "react";
import clsx from "clsx";
import { errorMessage } from "../../api/axios";
import { Button } from "./Button";

export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx("animate-pulse rounded bg-hover", className)} aria-hidden />;
}

interface MessageProps {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}

export function Message({ title, children, action }: MessageProps) {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <h2 className="text-[15px] font-medium">{title}</h2>
      {children && <div className="mt-1 max-w-sm text-ink-2">{children}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LoadError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <div role="alert">
      <Message title="This didn't load" action={<Button onClick={retry}>Try again</Button>}>
        {errorMessage(error)}
      </Message>
    </div>
  );
}
