import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Command } from "cmdk";
import type { Me } from "../api/types";
import { getUsers } from "../api/users";
import { useDebounced } from "../lib/hooks";
import { setTheme } from "../lib/theme";
import { Status } from "./ui/Status";

interface Props {
  me: Me;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const item =
  "flex h-9 cursor-default select-none items-center justify-between gap-4 rounded-md px-2 data-[selected=true]:bg-hover";

export function CommandMenu({ me, open, onOpenChange }: Props) {
  return (
    <Command.Dialog
      open={open}
      onOpenChange={onOpenChange}
      label="Search"
      shouldFilter={false} // the API filters users, and the pages are filtered below
      loop
      overlayClassName="fixed inset-0 z-40 animate-fade-in bg-black/40"
      contentClassName="fixed inset-x-4 top-[14vh] z-50 mx-auto max-w-xl animate-pop-in overflow-hidden rounded-xl bg-raised shadow-overlay focus:outline-none"
    >
      {open && <Contents isAdmin={me.role === "admin"} close={() => onOpenChange(false)} />}
    </Command.Dialog>
  );
}

function Contents({ isAdmin, close }: { isAdmin: boolean; close: () => void }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const search = useDebounced(query.trim(), 150);

  const users = useQuery({
    queryKey: ["users", "command", search],
    queryFn: ({ signal }) => getUsers({ search, limit: 6 }, signal),
    enabled: isAdmin && search !== "",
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

  const commands = [
    ...(isAdmin
      ? [
          { label: "Overview", run: go("/") },
          { label: "Users", run: go("/users") },
          { label: "Pending users", run: go("/users?status=pending") },
          { label: "Suspended users", run: go("/users?status=suspended") },
          { label: "Settings", run: go("/settings") },
        ]
      : []),
    { label: "Your account", run: go("/account") },
    { label: "Use light theme", run: theme("light") },
    { label: "Use dark theme", run: theme("dark") },
    { label: "Match system theme", run: theme("system") },
  ].filter(({ label }) => label.toLowerCase().includes(query.trim().toLowerCase()));

  // The last results stay up while the next ones load. Anyone who no longer matches has to go,
  // or pressing Enter right after typing would open them.
  const typed = query.trim().toLowerCase();
  const matches =
    typed && isAdmin
      ? (users.data?.items ?? []).filter(({ email }) => email?.toLowerCase().includes(typed))
      : [];
  const searching = query.trim() !== "" && isAdmin && (users.isFetching || search !== query.trim());

  return (
    <>
      <Command.Input
        value={query}
        onValueChange={setQuery}
        placeholder={isAdmin ? "Search users by email, or jump to a page" : "Jump to a page"}
        className="h-12 w-full border-b border-line bg-transparent px-4 text-[15px] placeholder:text-ink-3 focus-visible:outline-none"
      />
      <Command.List className="max-h-[min(380px,50vh)] overflow-y-auto p-2 pt-0">
        {matches.length > 0 && (
          <Command.Group heading="Users">
            {matches.map((user) => (
              <Command.Item key={user.id} value={user.id} onSelect={go(`/users/${user.id}`)} className={item}>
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
            {commands.map(({ label, run }) => (
              <Command.Item key={label} value={label} onSelect={run} className={item}>
                {label}
              </Command.Item>
            ))}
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
