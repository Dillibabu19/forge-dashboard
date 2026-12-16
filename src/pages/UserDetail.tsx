import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { errorMessage, errorStatus } from "../api/axios";
import type { User } from "../api/types";
import {
  deleteUser,
  getUser,
  getUserSessions,
  revokeUserSession,
  revokeUserSessions,
  updateUser,
  type UserUpdate,
} from "../api/users";
import { Page, Section } from "../components/Page";
import { SessionList } from "../components/SessionList";
import { Button } from "../components/ui/Button";
import { CopyButton } from "../components/ui/CopyButton";
import { ConfirmDialog } from "../components/ui/Dialog";
import { Field } from "../components/ui/Field";
import { Select } from "../components/ui/Select";
import { LoadError, Message, Skeleton } from "../components/ui/States";
import { Status } from "../components/ui/Status";
import { Time } from "../components/ui/Time";
import { capitalize, formatDate } from "../lib/format";
import { useRoles, useTenant } from "../lib/hooks";

export default function UserDetail() {
  const { slug } = useTenant();
  const { id } = useParams() as { id: string };
  const user = useQuery({ queryKey: [slug, "users", id], queryFn: () => getUser(slug, id) });

  if (user.data) return <Details key={id} user={user.data} />;

  // The API answers 422 when the address doesn't hold a valid id at all.
  const missing = [404, 422].includes(errorStatus(user.error) ?? 0);
  return (
    <Page title={missing ? "Not found" : "User"} parent={{ label: "Users", to: `/t/${slug}/users` }}>
      {missing ? (
        <Message title="This user doesn't exist">They may have been deleted.</Message>
      ) : user.error ? (
        <LoadError error={user.error} retry={() => user.refetch()} />
      ) : (
        <div className="space-y-8">
          <Skeleton className="h-16" />
          <Skeleton className="h-40" />
          <Skeleton className="h-32" />
        </div>
      )}
    </Page>
  );
}

function Details({ user }: { user: User }) {
  const { slug } = useTenant();
  return (
    <Page title={user.email ?? "No email"} parent={{ label: "Users", to: `/t/${slug}/users` }}>
      <dl className="grid grid-cols-2 gap-y-5 border-t border-line py-4 md:grid-cols-4">
        <Fact label="Status">
          <Status value={user.status} />
        </Fact>
        <Fact label="Last active">
          <Time value={user.last_active_at} />
        </Fact>
        <Fact label="Joined">{formatDate(user.created_at)}</Fact>
        <Fact label="Email verified">
          {user.email_verified_at ? (
            formatDate(user.email_verified_at)
          ) : (
            <span className="text-ink-3">Not yet</span>
          )}
        </Fact>
      </dl>

      <Section title="Profile">
        <ProfileForm user={user} />
      </Section>
      <Section
        title="Devices"
        description="Where this user is signed in. A device that is signed out loses access within 15 minutes."
      >
        <Sessions userId={user.id} />
      </Section>
      <Section title="Access">
        <Access user={user} />
      </Section>
    </Page>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 md:border-l md:border-line md:pl-5 md:first:border-l-0 md:first:pl-0">
      <dt className="text-ink-3">{label}</dt>
      <dd className="mt-0.5 font-medium">{children}</dd>
    </div>
  );
}

interface Outcome {
  onSuccess: (updated: User) => void;
  onError: (error: unknown) => void;
}

/** Saves a change and puts the API's answer on the page. Reports the outcome even after the page is left. */
function useUpdateUser(id: string, outcome: Outcome) {
  const { slug } = useTenant();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (changes: UserUpdate) => updateUser(slug, id, changes),
    onError: (error) => {
      outcome.onError(error);
      queryClient.invalidateQueries({ queryKey: [slug, "users", id], exact: true }); // it may be out of date here
    },
    onSuccess: (updated) => {
      queryClient.setQueryData([slug, "users", id], updated);
      outcome.onSuccess(updated);
      queryClient.invalidateQueries({ queryKey: [slug, "users"] });
      queryClient.invalidateQueries({ queryKey: [slug, "overview"] });
    },
  });
}

function ProfileForm({ user }: { user: User }) {
  const roles = useRoles();
  const form = useRef<HTMLFormElement>(null);
  // Only what was edited here. Anything else could be out of date, and saving it would undo someone's change.
  const [newEmail, setNewEmail] = useState<string>();
  const [newRoleId, setNewRoleId] = useState<string>();
  const email = newEmail ?? user.email ?? "";
  const roleId = newRoleId ?? user.role_id ?? "";

  const changes: UserUpdate = {
    ...(email.trim().toLowerCase() !== (user.email ?? "") && { email: email.trim() }),
    ...(roleId !== (user.role_id ?? "") && { role_id: roleId }),
  };
  const isChanged = Object.keys(changes).length > 0;

  const update = useUpdateUser(user.id, {
    onSuccess: () => {
      setNewEmail(undefined);
      setNewRoleId(undefined);
      toast("Changes saved");
    },
    onError: (error) => {
      if (form.current) return; // shown next to the field
      toast.error(`The changes to ${user.email} weren't saved`, { description: errorMessage(error) });
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    update.mutate(changes);
  };

  return (
    <form ref={form} onSubmit={submit} className="max-w-md space-y-5">
      <Field
        label="Email"
        type="email"
        required
        autoComplete="off"
        value={email}
        onChange={(event) => {
          const { value } = event.target;
          setNewEmail(value === user.email ? undefined : value);
          update.reset();
        }}
        error={update.error ? errorMessage(update.error) : undefined}
      />
      <div>
        <div className="mb-1.5 font-medium">Role</div>
        {roles.data ? (
          <Select
            label="Role"
            value={roleId}
            onChange={(value) => {
              setNewRoleId(value === user.role_id ? undefined : value);
              update.reset();
            }}
            className="w-full md:h-9"
            options={roles.data.map(({ id, name }) => ({ value: id, label: capitalize(name) }))}
          />
        ) : (
          <Skeleton className="h-9" />
        )}
        <p className="mt-1.5 text-ink-3">
          For your app to decide what they may do. It's in their token, and gives no access to this dashboard.
        </p>
      </div>
      <div>
        <div className="mb-1.5 font-medium">User ID</div>
        <div className="flex items-center gap-1">
          <code className="truncate font-mono text-xs text-ink-2">{user.id}</code>
          <CopyButton value={user.id} label="Copy user ID" />
        </div>
      </div>
      <Button type="submit" variant="primary" disabled={!isChanged} loading={update.isPending}>
        Save changes
      </Button>
    </form>
  );
}

function Sessions({ userId }: { userId: string }) {
  const { slug } = useTenant();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const queryKey = [slug, "users", userId, "sessions"];
  const sessions = useQuery({ queryKey, queryFn: () => getUserSessions(slug, userId) });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey });
    queryClient.invalidateQueries({ queryKey: [slug, "overview"] });
  };
  const onError = (error: unknown) => toast.error(errorMessage(error));

  const revoke = useMutation({
    mutationFn: (sessionId: string) => revokeUserSession(slug, userId, sessionId),
    onSuccess: () => toast("Device signed out"),
    onError,
    onSettled: refresh,
  });
  const revokeAll = useMutation({
    mutationFn: () => revokeUserSessions(slug, userId),
    onSuccess: () => {
      setConfirming(false);
      toast("All devices signed out");
    },
    onError,
    onSettled: refresh,
  });

  if (sessions.error && !sessions.data) {
    return <LoadError error={sessions.error} retry={() => sessions.refetch()} />;
  }
  if (!sessions.data) return <Skeleton className="h-16" />;
  if (sessions.data.length === 0) return <p className="text-ink-2">Not signed in anywhere.</p>;

  return (
    <>
      <SessionList
        sessions={sessions.data}
        pendingId={revoke.isPending ? revoke.variables : undefined}
        onRevoke={(sessionId) => revoke.mutate(sessionId)}
      />
      {sessions.data.length > 1 && (
        <Button className="mt-3" onClick={() => setConfirming(true)}>
          Sign out all devices
        </Button>
      )}
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Sign out all devices?"
        description="They will have to sign in again everywhere."
        action="Sign out all"
        danger={false}
        pending={revokeAll.isPending}
        onConfirm={() => revokeAll.mutate()}
      />
    </>
  );
}

function Access({ user }: { user: User }) {
  const { slug } = useTenant();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<"suspend" | "delete" | null>(null);
  const onOpenChange = (open: boolean) => !open && setDialog(null);

  const update = useUpdateUser(user.id, {
    onSuccess: ({ status }) => {
      setDialog(null);
      toast(status === "suspended" ? `${user.email} is suspended` : `${user.email} can sign in now`);
    },
    onError: (error) =>
      toast.error(`${user.email} wasn't changed`, { description: errorMessage(error) }),
  });
  const setActive = (is_active: boolean) => update.mutate({ is_active });

  const remove = useMutation({
    mutationFn: () => deleteUser(slug, user.id),
    onSuccess: () => {
      navigate(`/t/${slug}/users`, { replace: true });
      toast(`${user.email} was deleted`);
      queryClient.removeQueries({ queryKey: [slug, "users", user.id] });
      queryClient.invalidateQueries({ queryKey: [slug, "users"] });
      queryClient.invalidateQueries({ queryKey: [slug, "overview"] });
    },
    onError: (error) =>
      toast.error(`${user.email} wasn't deleted`, { description: errorMessage(error) }),
  });

  return (
    <div className="divide-y divide-line rounded-lg border border-line">
      {user.status === "suspended" && (
        <AccessRow
          title="Reactivate"
          description={
            user.email_verified_at
              ? "Lets them sign in again."
              : "Lets them sign in. They never verified their email, so make sure it's theirs."
          }
          button={
            <Button loading={update.isPending} onClick={() => setActive(true)}>
              Reactivate
            </Button>
          }
        />
      )}
      {user.status === "pending" && (
        <AccessRow
          title="Mark as verified"
          description="Lets them sign in without opening the link in their email."
          button={
            <Button loading={update.isPending && dialog === null} onClick={() => setActive(true)}>
              Mark as verified
            </Button>
          }
        />
      )}
      {user.status !== "suspended" && (
        <AccessRow
          title="Suspend"
          description={
            user.status === "active"
              ? "Blocks sign-in, and ends their access to your app within 15 minutes. You can undo this."
              : "Stops them from verifying their email and signing in. You can undo this."
          }
          button={<Button onClick={() => setDialog("suspend")}>Suspend</Button>}
        />
      )}
      <AccessRow
        title="Delete"
        description="Removes the account and everything stored with it. This can't be undone."
        button={
          <Button variant="danger-quiet" onClick={() => setDialog("delete")}>
            Delete
          </Button>
        }
      />

      <ConfirmDialog
        open={dialog === "suspend"}
        onOpenChange={onOpenChange}
        title={`Suspend ${user.email}?`}
        description="They are signed out everywhere and can't sign in until you reactivate them."
        action="Suspend"
        pending={update.isPending}
        onConfirm={() => setActive(false)}
      />
      <ConfirmDialog
        open={dialog === "delete"}
        onOpenChange={onOpenChange}
        title="Delete this user?"
        description="The account is removed for good. They can sign up again with the same email."
        action="Delete user"
        typeToConfirm={user.email ?? user.id}
        pending={remove.isPending}
        onConfirm={() => remove.mutate()}
      />
    </div>
  );
}

function AccessRow({ title, description, button }: { title: string; description: string; button: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3">
      <div>
        <div className="font-medium">{title}</div>
        <div className="text-ink-2">{description}</div>
      </div>
      {button}
    </div>
  );
}
