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
import { PasswordField } from "../components/ui/PasswordField";
import { Select } from "../components/ui/Select";
import { LoadError, Message, Skeleton } from "../components/ui/States";
import { Status } from "../components/ui/Status";
import { Time } from "../components/ui/Time";
import { capitalize, formatDate } from "../lib/format";
import { useMe, useRoles } from "../lib/hooks";

const PARENT = { label: "Users", to: "/users" };

export default function UserDetail() {
  const { id } = useParams() as { id: string };
  const user = useQuery({ queryKey: ["users", id], queryFn: () => getUser(id) });

  if (user.data) return <Details key={id} user={user.data} />;

  // The API answers 422 when the address doesn't hold a valid id at all.
  const missing = [404, 422].includes(errorStatus(user.error) ?? 0);
  return (
    <Page title={missing ? "Not found" : "User"} parent={PARENT}>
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
  const isSelf = useMe().data?.id === user.id;
  return (
    <Page title={user.email ?? "No email"} parent={PARENT}>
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
        <ProfileForm user={user} isSelf={isSelf} />
      </Section>
      <Section
        title="Devices"
        description="Where this user is signed in. A device that is signed out loses access within 15 minutes."
      >
        <Sessions userId={user.id} />
      </Section>
      <Section title="Access">
        {isSelf ? (
          <p className="text-ink-2">
            This is your own account, so another admin has to suspend or delete it.
          </p>
        ) : (
          <Access user={user} />
        )}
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
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (changes: UserUpdate) => updateUser(id, changes),
    onError: (error) => {
      outcome.onError(error);
      queryClient.invalidateQueries({ queryKey: ["users", id], exact: true }); // it may be out of date here
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(["users", id], updated);
      outcome.onSuccess(updated);
      queryClient.invalidateQueries({ queryKey: ["users"] });
      queryClient.invalidateQueries({ queryKey: ["overview"] });
      queryClient.invalidateQueries({ queryKey: ["me"] });
    },
  });
}

function ProfileForm({ user, isSelf }: { user: User; isSelf: boolean }) {
  const roles = useRoles();
  const { data: me } = useMe();
  const form = useRef<HTMLFormElement>(null);
  // Only what was edited here. Anything else could be out of date, and saving it would undo someone's change.
  const [newEmail, setNewEmail] = useState<string>();
  const [newRoleId, setNewRoleId] = useState<string>();
  const [password, setPassword] = useState("");
  const email = newEmail ?? user.email ?? "";
  const roleId = newRoleId ?? user.role_id ?? "";

  const changes: UserUpdate = {
    ...(email.trim().toLowerCase() !== (user.email ?? "") && { email: email.trim() }),
    ...(roleId !== (user.role_id ?? "") && { role_id: roleId }),
  };
  const isChanged = Object.keys(changes).length > 0;

  const isAdmin = user.role === "admin";
  const newRole = roles.data?.find(({ id }) => id === changes.role_id)?.name;
  const needsPassword = isAdmin ? changes.email !== undefined : newRole === "admin";

  const update = useUpdateUser(user.id, {
    onSuccess: () => {
      setNewEmail(undefined);
      setNewRoleId(undefined);
      setPassword("");
      toast("Changes saved");
    },
    onError: (error) => {
      if (form.current) return; // shown next to the field
      toast.error(`The changes to ${user.email} weren't saved`, { description: errorMessage(error) });
    },
  });
  const message = update.error ? errorMessage(update.error) : undefined;
  const isPasswordWrong = message === "Current password is incorrect";

  const submit = (event: FormEvent) => {
    event.preventDefault();
    update.mutate({ ...changes, ...(needsPassword && { current_password: password }) });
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
        error={isPasswordWrong ? undefined : message}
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
            disabled={isSelf}
            className="w-full md:h-9"
            options={roles.data.map(({ id, name }) => ({ value: id, label: capitalize(name) }))}
          />
        ) : (
          <Skeleton className="h-9" />
        )}
        <p className="mt-1.5 text-ink-3">
          {isSelf ? "You can't change your own role." : "Admins can use this dashboard and manage every user."}
        </p>
      </div>
      <div>
        <div className="mb-1.5 font-medium">User ID</div>
        <div className="flex items-center gap-1">
          <code className="truncate font-mono text-xs text-ink-2">{user.id}</code>
          <CopyButton value={user.id} label="Copy user ID" />
        </div>
      </div>
      {needsPassword && (
        <div>
          {/* Keeps password managers from saving it for the user being edited. */}
          <input type="text" autoComplete="username" value={me?.email ?? ""} readOnly hidden />
          <PasswordField
            label="Your password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              update.reset();
            }}
            error={isPasswordWrong ? "That's not your password." : undefined}
            hint={isAdmin ? "Needed to change an admin's email." : "Needed to make someone an admin."}
          />
        </div>
      )}
      <Button type="submit" variant="primary" disabled={!isChanged} loading={update.isPending}>
        Save changes
      </Button>
    </form>
  );
}

function Sessions({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const queryKey = ["users", userId, "sessions"];
  const sessions = useQuery({ queryKey, queryFn: () => getUserSessions(userId) });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey });
    queryClient.invalidateQueries({ queryKey: ["overview"] });
  };
  const onError = (error: unknown) => toast.error(errorMessage(error));

  const revoke = useMutation({
    mutationFn: (sessionId: string) => revokeUserSession(userId, sessionId),
    onSuccess: () => toast("Device signed out"),
    onError,
    onSettled: refresh,
  });
  const revokeAll = useMutation({
    mutationFn: () => revokeUserSessions(userId),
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
    mutationFn: () => deleteUser(user.id),
    onSuccess: () => {
      navigate("/users", { replace: true });
      toast(`${user.email} was deleted`);
      queryClient.removeQueries({ queryKey: ["users", user.id] });
      queryClient.invalidateQueries({ queryKey: ["users"] });
      queryClient.invalidateQueries({ queryKey: ["overview"] });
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
              ? "Blocks sign-in and ends their access now. You can undo this."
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
