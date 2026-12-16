import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import clsx from "clsx";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import type { User, UserStatus } from "../api/types";
import { getUsers, type UserSort } from "../api/users";
import { Page } from "../components/Page";
import { Button } from "../components/ui/Button";
import { inputClass } from "../components/ui/Field";
import { Segmented } from "../components/ui/Segmented";
import { Select } from "../components/ui/Select";
import { LoadError, Message, Skeleton } from "../components/ui/States";
import { Status } from "../components/ui/Status";
import { Time } from "../components/ui/Time";
import { capitalize, formatDate, formatNumber, plural } from "../lib/format";
import { useRoles } from "../lib/hooks";

const PAGE_SIZE = 25;

const COLUMNS: { key: string; label: string; sort?: UserSort; className?: string }[] = [
  { key: "email", label: "Email", sort: "email" },
  { key: "status", label: "Status", className: "w-[120px]" },
  { key: "role", label: "Role", className: "hidden w-[100px] sm:table-cell" },
  { key: "last_active_at", label: "Last active", sort: "last_active_at", className: "hidden w-[150px] md:table-cell" },
  { key: "created_at", label: "Joined", sort: "created_at", className: "hidden w-[130px] md:table-cell" },
];

const isSort = (value: string | null): value is UserSort => COLUMNS.some(({ sort }) => sort === value);
const isStatus = (value: string | null): value is UserStatus =>
  value === "active" || value === "pending" || value === "suspended";

/** Filters, sorting and the page live in the URL, so a view can be shared or reloaded. */
function useUserFilters() {
  const [params, setParams] = useSearchParams();
  const status = params.get("status");
  const sort = params.get("sort");
  const filters = {
    search: params.get("q") ?? "",
    status: isStatus(status) ? status : undefined,
    role: params.get("role") ?? "",
    sort: isSort(sort) ? sort : "created_at",
    order: params.get("order") === "asc" ? ("asc" as const) : ("desc" as const),
    page: Math.max(1, Math.floor(Number(params.get("page"))) || 1),
  };

  const update = (changes: Record<string, string | undefined>) =>
    setParams(
      () => {
        // The address bar is always current. The router's own copy waits for the next render,
        // which would lose the first of two quick changes.
        const next = new URLSearchParams(window.location.search);
        next.delete("page"); // a new filter starts at page 1
        for (const [key, value] of Object.entries(changes)) {
          if (value) next.set(key, value);
          else next.delete(key);
        }
        return next;
      },
      // Filters refine one view, while each page is a step Back should return to.
      { replace: !("page" in changes) },
    );

  return { filters, update };
}

export default function Users() {
  const { filters, update } = useUserFilters();
  const roles = useRoles();

  const query = {
    search: filters.search || undefined,
    status: filters.status,
    role_id: filters.role || undefined,
    sort: filters.sort,
    order: filters.order,
    limit: PAGE_SIZE,
    offset: (filters.page - 1) * PAGE_SIZE,
  };
  const users = useQuery({
    queryKey: ["users", "list", query],
    queryFn: ({ signal }) => getUsers(query, signal),
    placeholderData: keepPreviousData,
  });

  const counts = users.data?.counts;
  const isFiltered = Boolean(filters.search || filters.status || filters.role || filters.page > 1);
  const withCount = (label: string, count?: number) => (
    <>
      {label}
      {count !== undefined && (
        <span className="ml-1.5 font-normal tabular-nums text-ink-3">{formatNumber(count)}</span>
      )}
    </>
  );

  const toggleSort = (sort: UserSort) => {
    const first = sort === "email" ? "asc" : "desc";
    const flipped = filters.order === "asc" ? "desc" : "asc";
    update({ sort, order: filters.sort === sort ? flipped : first });
  };

  return (
    <Page title="Users">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <SearchBox applied={filters.search} onSearch={(q) => update({ q })} />
        <Segmented
          label="Status"
          value={filters.status ?? "all"}
          onChange={(status) => update({ status: status === "all" ? undefined : status })}
          options={[
            { value: "all", label: withCount("All", counts?.total) },
            { value: "active", label: withCount("Active", counts?.active) },
            { value: "pending", label: withCount("Pending", counts?.pending) },
            { value: "suspended", label: withCount("Suspended", counts?.suspended) },
          ]}
        />
        <Select
          label="Role"
          value={filters.role || "any"}
          onChange={(role) => update({ role: role === "any" ? undefined : role })}
          options={[
            { value: "any", label: "Any role" },
            ...(roles.data ?? []).map(({ id, name }) => ({ value: id, label: capitalize(name) })),
          ]}
        />
      </div>

      {users.error && !users.data ? (
        <LoadError error={users.error} retry={() => users.refetch()} />
      ) : (
        <>
          <table
            className={clsx("w-full table-fixed transition-opacity", users.isPlaceholderData && "opacity-60")}
            aria-busy={users.isFetching}
          >
            <thead>
              <tr className="border-b border-line text-left text-ink-3">
                {COLUMNS.map(({ key, label, sort, className }) => {
                  const sorted = sort !== undefined && filters.sort === sort;
                  const Arrow = filters.order === "asc" ? ArrowUp : ArrowDown;
                  return (
                    <th
                      key={key}
                      scope="col"
                      aria-sort={sorted ? (filters.order === "asc" ? "ascending" : "descending") : undefined}
                      className={clsx("h-9 px-2 font-normal", className)}
                    >
                      {sort ? (
                        <button
                          type="button"
                          onClick={() => toggleSort(sort)}
                          className={clsx("inline-flex items-center gap-1 rounded hover:text-ink", sorted && "text-ink")}
                        >
                          {label}
                          {sorted && <Arrow className="size-3" aria-hidden />}
                        </button>
                      ) : (
                        label
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {users.data
                ? users.data.items.map((user) => <UserRow key={user.id} user={user} />)
                : Array.from({ length: 8 }, (_, i) => (
                    <tr key={i} className="border-b border-line">
                      <td colSpan={COLUMNS.length} className="h-11 px-2">
                        <Skeleton className="h-4 w-full" />
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>

          {users.data?.items.length === 0 &&
            (isFiltered ? (
              <Message
                title="No users match"
                action={
                  <Button onClick={() => update({ q: undefined, status: undefined, role: undefined })}>
                    Clear filters
                  </Button>
                }
              >
                Try a different search, status or role.
              </Message>
            ) : (
              <Message title="No users yet">People appear here as soon as they sign up.</Message>
            ))}

          {users.data && users.data.items.length > 0 && (
            <Pagination
              page={filters.page}
              total={users.data.total}
              onChange={(page) => update({ page: page === 1 ? undefined : String(page) })}
            />
          )}
        </>
      )}
    </Page>
  );
}

function UserRow({ user }: { user: User }) {
  const navigate = useNavigate();
  const path = `/users/${user.id}`;

  // The link only fills its own cell, because Safari doesn't keep it inside a row.
  const openRow = (event: MouseEvent<HTMLTableRowElement>) => {
    if ((event.target as Element).closest("a") || window.getSelection()?.toString()) return;
    if (event.ctrlKey || event.metaKey || event.shiftKey) window.open(path, "_blank");
    else navigate(path);
  };

  return (
    <tr onClick={openRow} className="cursor-pointer border-b border-line transition-colors hover:bg-panel">
      <td className="relative h-11 truncate px-2">
        <Link
          to={path}
          className="font-medium after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-md focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-accent"
        >
          {user.email}
        </Link>
      </td>
      <td className="px-2">
        <Status value={user.status} />
      </td>
      <td className="hidden px-2 text-ink-2 sm:table-cell">{user.role ? capitalize(user.role) : "None"}</td>
      <td className="hidden px-2 text-ink-2 md:table-cell">
        <Time value={user.last_active_at} />
      </td>
      <td className="hidden px-2 text-ink-2 md:table-cell">{formatDate(user.created_at)}</td>
    </tr>
  );
}

function SearchBox({ applied, onSearch }: { applied: string; onSearch: (value: string) => void }) {
  const [value, setValue] = useState(applied);
  const [lastApplied, setLastApplied] = useState(applied);
  const [sent, setSent] = useState(applied);
  const input = useRef<HTMLInputElement>(null);

  // The search can also change from outside, through "Clear filters" or the Back button.
  if (applied !== lastApplied) {
    setLastApplied(applied);
    if (applied !== sent) {
      setSent(applied);
      setValue(applied);
    }
  }

  // Searches once typing pauses. Depending on onSearch keeps the other filters up to date.
  const search = value.trim();
  useEffect(() => {
    if (search === applied) return;
    const timer = setTimeout(() => {
      setSent(search);
      onSearch(search);
    }, 250);
    return () => clearTimeout(timer);
  }, [search, applied, onSearch]);

  const clear = () => {
    setValue("");
    setSent("");
    onSearch("");
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const typing = (event.target as HTMLElement).closest("input, textarea, [role=dialog]");
      if (event.key !== "/" || typing) return;
      event.preventDefault();
      input.current?.focus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="relative w-full sm:w-64">
      <Search
        className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-3"
        aria-hidden
      />
      <input
        ref={input}
        type="text"
        aria-label="Search by email"
        placeholder="Search by email"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => event.key === "Escape" && clear()}
        autoComplete="off"
        spellCheck={false}
        className={clsx(inputClass, "pl-8 pr-8 md:h-8")}
      />
      {value ? (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            clear();
            input.current?.focus();
          }}
          className="absolute right-1 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded text-ink-3 hover:text-ink"
        >
          <X className="size-3.5" aria-hidden />
        </button>
      ) : (
        <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 font-sans text-xs text-ink-3 md:block">
          /
        </kbd>
      )}
    </div>
  );
}

function Pagination({ page, total, onChange }: { page: number; total: number; onChange: (page: number) => void }) {
  const first = (page - 1) * PAGE_SIZE + 1;
  const last = Math.min(page * PAGE_SIZE, total);
  return (
    <div className="mt-3 flex min-h-9 items-center justify-between px-2">
      <span className="tabular-nums text-ink-2">
        {total > PAGE_SIZE
          ? `${formatNumber(first)}–${formatNumber(last)} of ${formatNumber(total)}`
          : plural(total, "user")}
      </span>
      {total > PAGE_SIZE && (
        <div className="flex gap-1">
          <Button icon aria-label="Previous page" disabled={page === 1} onClick={() => onChange(page - 1)}>
            <ChevronLeft className="size-4" aria-hidden />
          </Button>
          <Button icon aria-label="Next page" disabled={last >= total} onClick={() => onChange(page + 1)}>
            <ChevronRight className="size-4" aria-hidden />
          </Button>
        </div>
      )}
    </div>
  );
}
