import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { errorMessage } from "../api/axios";
import { cancelInvite, changeTeamRole, getMyTenants, getTeam, inviteTeammate, removeTeammate } from "../api/tenant";
import type { Member, Team as TeamData, TeamRole } from "../api/types";
import { Page } from "../components/Page";
import { Button } from "../components/ui/Button";
import { ConfirmDialog } from "../components/ui/Dialog";
import { Field } from "../components/ui/Field";
import { Select } from "../components/ui/Select";
import { LoadError, Skeleton } from "../components/ui/States";
import { Time } from "../components/ui/Time";
import { capitalize } from "../lib/format";
import { useMe, useTenant } from "../lib/hooks";

const ROLES: { value: TeamRole; label: string }[] = [
  { value: "admin", label: "Admin" },
  { value: "owner", label: "Owner" },
];

export default function Team() {
  const { slug, role } = useTenant();
  const [inviting, setInviting] = useState(false);
  const team = useQuery({ queryKey: [slug, "team"], queryFn: () => getTeam(slug) });
  const isOwner = role === "owner";

  return (
    <Page
      title="Team"
      actions={
        isOwner && (
          <Button variant="primary" onClick={() => setInviting(true)}>
            Invite someone
          </Button>
        )
      }
    >
      <p className="mb-6 max-w-2xl text-ink-2">
        The people who manage this tenant. Admins look after its users and app. Owners can also change the team
        and delete the tenant.
      </p>
      {team.data ? (
        <>
          <Members members={team.data.members} isOwner={isOwner} />
          {team.data.invites.length > 0 && <Invites invites={team.data.invites} isOwner={isOwner} />}
        </>
      ) : team.error ? (
        <LoadError error={team.error} retry={() => team.refetch()} />
      ) : (
        <Skeleton className="h-32" />
      )}
      <InviteDialog open={inviting} onOpenChange={setInviting} />
    </Page>
  );
}

const list = "divide-y divide-line rounded-lg border border-line";
const row = "flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3";

function Members({ members, isOwner }: { members: Member[]; isOwner: boolean }) {
  const { slug } = useTenant();
  const { data: me } = useMe();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [newRole, setNewRole] = useState<{ member: Member; role: TeamRole } | null>(null);
  const [leaving, setLeaving] = useState<Member | null>(null);
  const isMe = (member: Member | null) => member?.user_id === me?.id;

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: [slug, "team"] });
    return queryClient.fetchQuery({ queryKey: ["my-tenants"], queryFn: getMyTenants, staleTime: 0 });
  };

  const change = useMutation({
    mutationFn: ({ member, role, password }: { member: Member; role: TeamRole; password: string }) =>
      changeTeamRole(slug, member.user_id, { role, current_password: password }),
    onSuccess: (_, { member, role }) => {
      setNewRole(null);
      toast(`${member.email} is now an ${role}`);
      return refresh();
    },
  });

  const remove = useMutation({
    mutationFn: (member: Member) => removeTeammate(slug, member.user_id),
    onSuccess: async (_, member) => {
      setLeaving(null);
      if (!isMe(member)) {
        toast(`${member.email} was removed`);
        return refresh();
      }
      // Off this page first, because it is closed to them once the list is loaded again.
      navigate("/account", { replace: true });
      toast("You left the team");
      await refresh();
      navigate("/", { replace: true });
    },
  });

  return (
    <>
      <ul className={list}>
        {members.map((member) => (
          <li key={member.user_id} className={row}>
            <div className="min-w-0 flex-1 basis-48">
              <div className="flex items-center gap-2">
                <span className="truncate font-medium">{member.email}</span>
                {isMe(member) && (
                  <span className="shrink-0 rounded-full border border-line-strong px-1.5 text-xs leading-[18px] text-ink-2">
                    You
                  </span>
                )}
              </div>
              <div className="text-ink-3">
                Joined <Time value={member.created_at} />
              </div>
            </div>
            <div className="flex items-center gap-2">
              {isOwner ? (
                <Select
                  label={`Role of ${member.email}`}
                  value={member.role}
                  options={ROLES}
                  onChange={(role) => {
                    change.reset();
                    setNewRole({ member, role: role as TeamRole });
                  }}
                />
              ) : (
                <span className="text-ink-2">{capitalize(member.role)}</span>
              )}
              {(isOwner || isMe(member)) && (
                <Button
                  variant="ghost"
                  aria-label={isMe(member) ? "Leave the team" : `Remove ${member.email}`}
                  onClick={() => {
                    remove.reset();
                    setLeaving(member);
                  }}
                >
                  {isMe(member) ? "Leave" : "Remove"}
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>

      <ConfirmDialog
        open={newRole !== null}
        onOpenChange={(open) => !open && setNewRole(null)}
        title={`Make ${newRole?.member.email} an ${newRole?.role}?`}
        description={
          newRole?.role === "owner"
            ? "They will be able to change the team, remove you, and delete this tenant."
            : "They will no longer be able to change the team or delete this tenant."
        }
        action="Change role"
        danger={false}
        askPassword
        pending={change.isPending}
        error={change.error}
        onConfirm={(password) => change.mutate({ ...newRole!, password })}
      />
      <ConfirmDialog
        open={leaving !== null}
        onOpenChange={(open) => !open && setLeaving(null)}
        title={isMe(leaving) ? "Leave this team?" : `Remove ${leaving?.email}?`}
        description={
          isMe(leaving)
            ? "You lose access to this tenant until an owner invites you again."
            : "They lose access to this tenant right away."
        }
        action={isMe(leaving) ? "Leave" : "Remove"}
        pending={remove.isPending}
        error={remove.error}
        onConfirm={() => remove.mutate(leaving!)}
      />
    </>
  );
}

function Invites({ invites, isOwner }: { invites: TeamData["invites"]; isOwner: boolean }) {
  const { slug } = useTenant();
  const queryClient = useQueryClient();
  const cancel = useMutation({
    mutationFn: (id: string) => cancelInvite(slug, id),
    onSuccess: () => toast("Invitation withdrawn"),
    onError: (error) => toast.error(errorMessage(error)),
    onSettled: () => queryClient.invalidateQueries({ queryKey: [slug, "team"] }),
  });
  return (
    <section className="mt-8">
      <h2 className="mb-3 font-semibold">Invited</h2>
      <ul className={list}>
        {invites.map((invite) => (
          <li key={invite.id} className={row}>
            <div className="min-w-0 flex-1 basis-48">
              <div className="truncate font-medium">{invite.email}</div>
              <div className="text-ink-3">
                As an {invite.role} · <Time value={invite.created_at} />
              </div>
            </div>
            {isOwner && (
              <Button
                variant="ghost"
                aria-label={`Withdraw the invitation for ${invite.email}`}
                loading={cancel.isPending && cancel.variables === invite.id}
                onClick={() => cancel.mutate(invite.id)}
              >
                Withdraw
              </Button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function InviteDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { slug } = useTenant();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<TeamRole>("admin");

  const invite = useMutation({
    mutationFn: (current_password: string) => inviteTeammate(slug, { email, role, current_password }),
    onSuccess: () => {
      toast(`Invitation sent to ${email}`);
      queryClient.invalidateQueries({ queryKey: [slug, "team"] });
      close();
    },
  });
  const close = () => {
    onOpenChange(false);
    setEmail("");
    setRole("admin");
    invite.reset();
  };

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => !next && close()}
      title="Invite someone"
      description="They get an email, and join once they accept."
      action="Send invitation"
      danger={false}
      askPassword
      pending={invite.isPending}
      error={invite.error}
      onConfirm={(password) => invite.mutate(password)}
    >
      <Field
        label="Email"
        type="email"
        required
        autoComplete="off"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <div>
        <div className="mb-1.5 font-medium">Role</div>
        <Select
          label="Role"
          value={role}
          options={ROLES}
          onChange={(value) => setRole(value as TeamRole)}
          className="w-full md:h-9"
        />
      </div>
    </ConfirmDialog>
  );
}
