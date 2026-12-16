import { useQuery } from "@tanstack/react-query";
import clsx from "clsx";
import { Check } from "lucide-react";
import { getApp } from "../api/tenant";
import { useTenant } from "../lib/hooks";
import { LoadError, Skeleton } from "./ui/States";
import { TextLink } from "./ui/TextLink";

/** What is left to do before anyone can sign up. Shown until the first user does. */
export function GettingStarted() {
  const { slug } = useTenant();
  const app = useQuery({ queryKey: [slug, "app"], queryFn: () => getApp(slug) });

  if (!app.data) {
    if (app.error) return <LoadError error={app.error} retry={() => app.refetch()} />;
    return <Skeleton className="h-64 max-w-2xl" />;
  }
  const { redirect_uris, has_secret, is_public } = app.data;
  const steps = [
    {
      title: "Say where your app lives",
      text: "Add its redirect URL, the address people return to after signing in.",
      link: <TextLink to={`/t/${slug}/app`}>Add a redirect URL</TextLink>,
      done: redirect_uris.length > 0,
    },
    {
      title: "Create a client secret",
      text: "It proves to Forge that a request comes from your server. Apps without a server don't need one.",
      link: <TextLink to={`/t/${slug}/app`}>Create a secret</TextLink>,
      done: has_secret || is_public,
    },
    {
      title: "Sign up as the first user",
      text: "Your sign-in page works already. Try it before you connect your app.",
      link: (
        <a
          href={`/auth/${slug}/signup`}
          target="_blank"
          rel="noreferrer"
          className="rounded font-medium text-link hover:underline"
        >
          Open the sign-up page
        </a>
      ),
      done: false,
    },
  ];

  return (
    <section className="max-w-2xl">
      <h2 className="text-[15px] font-semibold">Get your first sign-up</h2>
      <p className="mt-1 text-ink-2">This page shows your sign-ups once there are any.</p>
      <ol className="mt-6 divide-y divide-line rounded-lg border border-line">
        {steps.map(({ title, text, link, done }, index) => (
          <li key={title} className="flex gap-4 p-4">
            <span
              className={clsx(
                "flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-medium tabular-nums",
                done ? "bg-solid text-on-solid" : "border border-control text-ink-2",
              )}
            >
              {done ? <Check className="size-3.5" strokeWidth={2.5} role="img" aria-label="Done" /> : index + 1}
            </span>
            <div className="min-w-0">
              <h3 className={clsx("font-medium leading-6", done && "text-ink-2")}>{title}</h3>
              {!done && (
                <>
                  <p className="text-ink-2">{text}</p>
                  <p className="mt-1.5">{link}</p>
                </>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
