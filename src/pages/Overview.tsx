import { useState } from "react";
import { Link } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import clsx from "clsx";
import { getOverview, type OverviewDays } from "../api/tenant";
import type { Overview as OverviewData, UserCounts, UserStatus } from "../api/types";
import { getUsers } from "../api/users";
import { GettingStarted } from "../components/GettingStarted";
import { Page } from "../components/Page";
import { SignupsChart } from "../components/SignupsChart";
import { Segmented } from "../components/ui/Segmented";
import { LoadError, Skeleton } from "../components/ui/States";
import { Status } from "../components/ui/Status";
import { Time } from "../components/ui/Time";
import { formatNumber } from "../lib/format";
import { useTenant } from "../lib/hooks";

const RANGES: { value: OverviewDays; label: string }[] = [
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
];

export default function Overview() {
  const { slug } = useTenant();
  const [days, setDays] = useState<OverviewDays>("30");
  const overview = useQuery({
    queryKey: [slug, "overview", days],
    queryFn: () => getOverview(slug, days),
    placeholderData: keepPreviousData,
  });

  if (overview.data?.counts.total === 0) {
    return (
      <Page title="Overview">
        <GettingStarted />
      </Page>
    );
  }
  return (
    <Page
      title="Overview"
      actions={<Segmented label="Period" value={days} options={RANGES} onChange={setDays} />}
    >
      {overview.error && !overview.data ? (
        <LoadError error={overview.error} retry={() => overview.refetch()} />
      ) : (
        <div className="grid gap-y-10 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div
            className={clsx(
              "min-w-0 transition-opacity lg:border-r lg:border-line lg:pr-10",
              overview.isPlaceholderData && "opacity-60",
            )}
          >
            <Signups data={overview.data} />
          </div>
          <div className="lg:pl-10">
            <UserSummary data={overview.data} />
          </div>
          <div className="min-w-0 border-t border-line pt-8 lg:col-span-2">
            <NewestUsers />
          </div>
        </div>
      )}
    </Page>
  );
}

function Signups({ data }: { data?: OverviewData }) {
  return (
    <section>
      <h2 className="font-semibold">Signups</h2>
      {data ? (
        <>
          <div className="mb-6 mt-2 flex flex-wrap items-baseline gap-x-3">
            <span className="text-figure font-semibold">{formatNumber(data.signups_total)}</span>
            <span className="text-ink-2">{compareToPrevious(data)}</span>
          </div>
          <SignupsChart data={data.signups} />
        </>
      ) : (
        <>
          <Skeleton className="mb-6 mt-2 h-12 w-40" />
          <Skeleton className="h-[220px]" />
        </>
      )}
    </section>
  );
}

function compareToPrevious({ signups, signups_total, signups_previous }: OverviewData): string {
  const period = `the ${signups.length} days before`;
  const change = signups_total - signups_previous;
  if (change === 0) return `Same as ${period}`;
  return `${formatNumber(Math.abs(change))} ${change > 0 ? "more" : "fewer"} than ${period}`;
}

const STATUSES: { status: UserStatus; color: string }[] = [
  { status: "active", color: "bg-good" },
  { status: "pending", color: "bg-warn" },
  { status: "suspended", color: "bg-bad" },
];

function UserSummary({ data }: { data?: OverviewData }) {
  const { slug } = useTenant();
  if (!data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-5 w-16" />
        <Skeleton className="h-12 w-24" />
        <Skeleton className="h-32" />
      </div>
    );
  }
  return (
    <section>
      <h2 className="font-semibold">Users</h2>
      <div className="mt-2 text-figure font-semibold">{formatNumber(data.counts.total)}</div>
      <StatusBar counts={data.counts} />
      <ul className="-mx-2 mt-4">
        {STATUSES.map(({ status }) => (
          <li key={status}>
            <Link
              to={`/t/${slug}/users?status=${status}`}
              className="flex h-9 items-center justify-between rounded-md px-2 transition-colors hover:bg-hover"
            >
              <Status value={status} />
              <span className="tabular-nums">{formatNumber(data.counts[status])}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
        <span className="text-ink-2">Signed-in devices</span>
        <span className="tabular-nums">{formatNumber(data.active_sessions)}</span>
      </div>
    </section>
  );
}

/** The share of each status. The list below it carries the numbers. */
function StatusBar({ counts }: { counts: UserCounts }) {
  return (
    <div className="mt-4 flex h-2 gap-0.5 overflow-hidden rounded-full" aria-hidden>
      {STATUSES.filter(({ status }) => counts[status] > 0).map(({ status, color }) => (
        <div
          key={status}
          className={clsx("min-w-1", color)}
          style={{ flexGrow: counts[status], flexBasis: 0 }}
        />
      ))}
    </div>
  );
}

const NEWEST = { sort: "created_at", order: "desc", limit: 5 } as const;

function NewestUsers() {
  const { slug } = useTenant();
  const newest = useQuery({
    queryKey: [slug, "users", "list", NEWEST],
    queryFn: ({ signal }) => getUsers(slug, NEWEST, signal),
  });

  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-semibold">Newest users</h2>
        <Link to={`/t/${slug}/users`} className="rounded text-ink-2 hover:text-ink">
          View all
        </Link>
      </div>
      {newest.error && !newest.data ? (
        <LoadError error={newest.error} retry={() => newest.refetch()} />
      ) : (
        <ul className="-mx-2">
          {newest.data?.items.map((user) => (
            <li key={user.id}>
              <Link
                to={`/t/${slug}/users/${user.id}`}
                className="grid h-10 grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-md px-2 transition-colors hover:bg-hover sm:grid-cols-[minmax(0,1fr)_112px_112px]"
              >
                <span className="truncate font-medium">{user.email}</span>
                <span className="hidden text-ink-2 sm:block">
                  <Status value={user.status} />
                </span>
                <span className="text-right text-ink-3">
                  <Time value={user.created_at} />
                </span>
              </Link>
            </li>
          )) ?? Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="mx-2 my-2 h-6" />)}
        </ul>
      )}
    </section>
  );
}
