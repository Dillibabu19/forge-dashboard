import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getMySessions, logoutEverywhere, revokeMySession } from "../api/auth";
import { errorMessage } from "../api/axios";
import { Page, Section } from "../components/Page";
import { SessionList } from "../components/SessionList";
import { Button } from "../components/ui/Button";
import { CopyButton } from "../components/ui/CopyButton";
import { ConfirmDialog } from "../components/ui/Dialog";
import { LoadError, Skeleton } from "../components/ui/States";
import { capitalize } from "../lib/format";
import { useMe } from "../lib/hooks";

export default function Account() {
  const { data: me } = useMe();
  if (!me) return null;

  return (
    <Page title="Your account">
      <Section title="Profile" description="An admin of this tenant can change your email and role.">
        <dl className="grid max-w-md grid-cols-[96px_minmax(0,1fr)] items-center gap-y-2">
          <dt className="text-ink-3">Email</dt>
          <dd className="truncate leading-8">{me.email}</dd>
          <dt className="text-ink-3">Role</dt>
          <dd className="leading-8">{me.role ? capitalize(me.role) : "None"}</dd>
          <dt className="text-ink-3">User ID</dt>
          <dd className="flex items-center gap-1">
            <code className="truncate font-mono text-xs text-ink-2">{me.id}</code>
            <CopyButton value={me.id} label="Copy user ID" />
          </dd>
        </dl>
      </Section>
      <Section
        title="Devices"
        description="Where you are signed in. A device that you sign out loses access within 15 minutes."
      >
        <MySessions />
      </Section>
    </Page>
  );
}

function MySessions() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const sessions = useQuery({ queryKey: ["my-sessions"], queryFn: getMySessions });
  const onError = (error: unknown) => toast.error(errorMessage(error));

  const revoke = useMutation({
    mutationFn: revokeMySession,
    onSuccess: () => toast("Device signed out"),
    onError,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["my-sessions"] }),
  });
  const everywhere = useMutation({
    mutationFn: logoutEverywhere,
    onSuccess: () => navigate("/logout"),
    onError,
  });

  if (sessions.error && !sessions.data) {
    return <LoadError error={sessions.error} retry={() => sessions.refetch()} />;
  }
  if (!sessions.data) return <Skeleton className="h-16" />;

  return (
    <>
      <SessionList
        sessions={sessions.data}
        pendingId={revoke.isPending ? revoke.variables : undefined}
        onRevoke={(id) => revoke.mutate(id)}
      />
      <Button className="mt-3" onClick={() => setConfirming(true)}>
        Sign out everywhere
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Sign out everywhere?"
        description="This includes the device you're using now. You'll have to sign in again."
        action="Sign out everywhere"
        danger={false}
        pending={everywhere.isPending}
        onConfirm={() => everywhere.mutate()}
      />
    </>
  );
}
