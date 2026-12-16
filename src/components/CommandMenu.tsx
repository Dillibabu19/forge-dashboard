import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Command } from "cmdk";
import { Dialog as Radix } from "radix-ui";
import type { MyTenant } from "../api/types";
import { getUsers } from "../api/users";
import { returnFocus } from "../lib/focus";
import { useDebounced, useMyTenants } from "../lib/hooks";
import { TENANT_PAGES } from "../lib/pages";
import { setTheme } from "../lib/theme";
import { Status } from "./ui/Status";

interface Props {
  tenant?: MyTenant;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const item =
  "flex h-9 cursor-default select-none items-center justify-between gap-4 rounded-md px-2 data-[selected=true]:bg-hover";

// Not cmdk's own dialog, which loses the keyboard focus when it closes.
export function CommandMenu({ tenant, open, onOpenChange }: Props) {
  return (
    <Radix.Root open={open} onOpenChange={onOpenChange}>
      <Radix.Portal>
        <Radix.Overlay className="fixed inset-0 z-40 animate-fade-in bg-black/40" />
        <Radix.Content
          aria-describedby={undefined}
          onCloseAutoFocus={returnFocus}
          className="fixed inset-x-4 top-[14vh] z-50 mx-auto max-w-xl animate-pop-in overflow-hidden rounded-xl bg-raised shadow-overlay focus:outline-none"
        >
          <Radix.Title className="sr-only">Search</Radix.Title>
          {/* The API filters users, and the pages are filtered below. */}
          <Command label="Search" shouldFilter={false} loop>
            <Contents tenant={tenant} close={() => onOpenChange(false)} />
          </Command>
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  );
}

function Contents({ tenant, close }: { tenant?: MyTenant; close: () => void }) {
  const navigate = useNavigate();
  const { tenants = [] } = useMyTenants().data ?? {};
  const [query, setQuery] = useState("");
  const search = useDebounced(query.trim(), 150);
  const canSearch = tenant?.is_active ?? false;

  const users = useQuery({
    queryKey: [tenant?.slug, "users", "command", search],
    queryFn: ({ signal }) => getUsers(tenant!.slug, { search, limit: 6 }, signal),
    enabled: canSearch && search !== "",
    placeholderData: (previous) => previous,
  });

  const go = (path: string) => () => {
    close();
    navigate(path);
  };
  const theme = (value: "light" | "dark" | "system") => () => {
    close();
    setTheme(value);
  };
  const home = `/t/${tenant?.slug}`;

  const commands = [
    ...(tenant
      ? [
          ...TENANT_PAGES.map(({ path, label }) => ({ label, run: go(home + path) })),
          { label: "Pending users", run: go(`${home}/users?status=pending`) },
          { label: "Suspended users", run: go(`${home}/users?status=suspended`) },
        ]
      : []),
    ...tenants
      .filter(({ slug }) => slug !== tenant?.slug)
      .map(({ slug, name }) => ({ label: `Switch to ${name ?? slug}`, key: slug, run: go(`/t/${slug}`) })),
    { label: "New tenant", run: go("/new") },
    { label: "Your account", run: go("/account") },
    { label: "Use light theme", run: theme("light") },
    { label: "Use dark theme", run: theme("dark") },
    { label: "Match system theme", run: theme("system") },
  ].filter(({ label }) => label.toLowerCase().includes(query.trim().toLowerCase()));

  // The last results stay up while the next ones load. Anyone who no longer matches has to go,
  // or pressing Enter right after typing would open them.
  const typed = query.trim().toLowerCase();
  const matches =
    typed && canSearch
      ? (users.data?.items ?? []).filter(({ email }) => email?.toLowerCase().includes(typed))
      : [];
  const searching = query.trim() !== "" && canSearch && (users.isFetching || search !== query.trim());

  return (
    <>
      <Command.Input
        value={query}
        onValueChange={setQuery}
        placeholder={canSearch ? "Search users by email, or jump to a page" : "Jump to a page"}
        className="h-12 w-full border-b border-line bg-transparent px-4 text-[15px] placeholder:text-ink-3 focus-visible:outline-none"
      />
      <Command.List className="max-h-[min(380px,50vh)] overflow-y-auto p-2 pt-0">
        {matches.length > 0 && (
          <Command.Group heading="Users">
            {matches.map((user) => (
              <Command.Item key={user.id} value={user.id} onSelect={go(`${home}/users/${user.id}`)} className={item}>
                <span className="truncate">{user.email}</span>
                <span className="text-ink-2">
                  <Status value={user.status} />
                </span>
              </Command.Item>
            ))}
          </Command.Group>
        )}
        {commands.length > 0 && (
          <Command.Group heading="Go to">
            {commands.map(({ label, run, ...rest }) => {
              const key = "key" in rest ? `tenant ${rest.key}` : label; // two tenants may share a name
              return (
                <Command.Item key={key} value={key} onSelect={run} className={item}>
                  {label}
                </Command.Item>
              );
            })}
          </Command.Group>
        )}
        {matches.length === 0 && commands.length === 0 && (
          <p className="px-2 py-8 text-center text-ink-2" role="status">
            {searching ? "Searching…" : `Nothing matches “${query.trim()}”`}
          </p>
        )}
      </Command.List>
    </>
  );
}
