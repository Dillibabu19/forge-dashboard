import { useState } from "react";
import clsx from "clsx";

interface Props {
  name: string;
  url: string | null;
  className?: string;
}

/** The tenant's own logo, or the first letter of its name. */
export function TenantLogo({ name, url, className }: Props) {
  const [failedUrl, setFailedUrl] = useState<string>();
  if (url && url !== failedUrl) {
    return (
      <img
        src={url}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setFailedUrl(url)}
        className={clsx("shrink-0 rounded-md object-contain", className)}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={clsx("flex shrink-0 items-center justify-center rounded-md bg-solid font-semibold uppercase text-on-solid", className)}
    >
      {[...name][0]}
    </span>
  );
}
