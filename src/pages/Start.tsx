import { Navigate, useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { errorMessage } from "../api/axios";
import { acceptInvite, declineInvite, getMyTenants } from "../api/tenant";
import type { MyInvite } from "../api/types";
import { AuthLayout } from "../components/AuthLayout";
import { Button } from "../components/ui/Button";
import { TextLink } from "../components/ui/TextLink";
import { plural } from "../lib/format";
import { useMe, useMyTenants } from "../lib/hooks";
import { pickTenant } from "../lib/lastTenant";

/** Opens the last tenant, unless an invitation is waiting or there is no tenant yet. */
export default function Start() {
  const { data: me } = useMe();
  const { tenants = [], invites = [] } = useMyTenants().data ?? {};
  const tenant = pickTenant(tenants);

  if (invites.length === 0) return <Navigate to={tenant ? `/t/${tenant.slug}` : "/new"} replace />;
  return (
    <AuthLayout
      title={invites.length === 1 ? "You're invited" : `You have ${plural(invites.length, "invitation")}`}
      description={`Signed in as ${me?.email}.`}
      footer={
        tenant ? (
          <TextLink to={`/t/${tenant.slug}`}>Not now, open {tenant.name ?? tenant.slug}</TextLink>
        ) : (
          <TextLink to="/new">Create your own tenant instead</TextLink>
        )
      }
    >
      <ul className="divide-y divide-line rounded-lg border border-line">
        {invites.map((invite) => (
          <Invitation key={invite.id} invite={invite} />
        ))}
      </ul>
    </AuthLayout>
  );
}

function Invitation({ invite }: { invite: MyInvite }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const answer = useMutation({
    mutationFn: async (accept: boolean) => {
      const known = new Set(queryClient.getQueryData<{ tenants: { id: string }[] }>(["my-tenants"])?.tenants.map(({ id }) => id));
      await (accept ? acceptInvite : declineInvite)(invite.id);
      const mine = await queryClient.fetchQuery({ queryKey: ["my-tenants"], queryFn: getMyTenants, staleTime: 0 });
      return accept ? mine.tenants.find(({ id }) => !known.has(id)) : undefined;
    },
    onSuccess: (joined) => {
      if (joined) navigate(`/t/${joined.slug}`);
    },
    onError: (error) => {
      toast.error(errorMessage(error));
      queryClient.invalidateQueries({ queryKey: ["my-tenants"] });
    },
  });

  return (
    <li className="px-4 py-3">
      <div className="truncate font-medium">{invite.tenant_name}</div>
      <div className="text-ink-2">
        {invite.invited_by ? `${invite.invited_by} invited you` : "You were invited"} as an {invite.role}.
      </div>
      <div className="mt-3 flex gap-2">
        <Button
          variant="primary"
          loading={answer.isPending && answer.variables}
          onClick={() => answer.mutate(true)}
          aria-label={`Join ${invite.tenant_name}`}
        >
          Join
        </Button>
        <Button
          loading={answer.isPending && !answer.variables}
          onClick={() => answer.mutate(false)}
          aria-label={`Decline ${invite.tenant_name}`}
        >
          Decline
        </Button>
      </div>
    </li>
  );
}
