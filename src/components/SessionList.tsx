import type { Session } from "../api/types";
import { describeDevice } from "../lib/format";
import { Button } from "./ui/Button";
import { Time } from "./ui/Time";

interface Props {
  sessions: Session[];
  /** The session being revoked, if any. */
  pendingId?: string;
  onRevoke: (id: string) => void;
}

export function SessionList({ sessions, pendingId, onRevoke }: Props) {
  return (
    <ul className="divide-y divide-line rounded-lg border border-line">
      {sessions.map((session) => (
        <li key={session.id} className="flex items-center justify-between gap-4 px-4 py-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate font-medium" title={session.user_agent ?? undefined}>
                {describeDevice(session.user_agent)}
              </span>
              {session.is_current && (
                <span className="shrink-0 rounded-full border border-line-strong px-1.5 text-xs leading-[18px] text-ink-2">
                  This device
                </span>
              )}
            </div>
            <div className="truncate text-ink-3">
              {session.ip_address} · <Time value={session.last_active_at} />
            </div>
          </div>
          {!session.is_current && (
            <Button
              variant="ghost"
              loading={pendingId === session.id}
              onClick={() => onRevoke(session.id)}
              aria-label={`Sign out ${describeDevice(session.user_agent)}, ${session.ip_address}`}
            >
              Sign out
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}
