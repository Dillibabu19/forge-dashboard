import { useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { errorMessage } from "../api/axios";
import { deleteTenant, getMyTenants, getTenant, rotateApiKey, updateTenant } from "../api/tenant";
import type { Tenant } from "../api/types";
import { CodeTabs } from "../components/CodeTabs";
import { FormError } from "../components/FormError";
import { Page, Section } from "../components/Page";
import { TenantLogo } from "../components/TenantLogo";
import { Button } from "../components/ui/Button";
import { CopyButton } from "../components/ui/CopyButton";
import { ConfirmDialog, SecretDialog } from "../components/ui/Dialog";
import { Field } from "../components/ui/Field";
import { LoadError, Skeleton } from "../components/ui/States";
import { API_URL } from "../lib/config";
import { formatDate } from "../lib/format";
import { useTenant } from "../lib/hooks";

export default function Settings() {
  const { slug, role } = useTenant();
  const tenant = useQuery({ queryKey: [slug, "tenant"], queryFn: () => getTenant(slug) });

  return (
    <Page title="Settings">
      {tenant.data ? (
        <>
          <Section title="General" description="People see the name and logo on the sign-in page.">
            <GeneralForm tenant={tenant.data} />
          </Section>
          <Section
            title="API key"
            description="Lets your own server read and manage this tenant's users. Keep it out of browsers and mobile apps."
          >
            <ApiKey tenant={tenant.data} />
          </Section>
          {role === "owner" && (
            <Section title="Delete this tenant">
              <DeleteTenant tenant={tenant.data} />
            </Section>
          )}
        </>
      ) : tenant.error ? (
        <LoadError error={tenant.error} retry={() => tenant.refetch()} />
      ) : (
        <div className="space-y-8">
          <Skeleton className="h-40" />
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </div>
      )}
    </Page>
  );
}

function GeneralForm({ tenant }: { tenant: Tenant }) {
  const queryClient = useQueryClient();
  // Unset until edited, so a change made elsewhere shows up.
  const [newName, setNewName] = useState<string>();
  const [newLogo, setNewLogo] = useState<string>();
  const name = newName ?? tenant.name ?? "";
  const logo = newLogo ?? tenant.logo_url ?? "";
  const form = useRef<HTMLFormElement>(null);

  const changes = {
    ...(name.trim() !== (tenant.name ?? "") && { name: name.trim() }),
    ...(logo.trim() !== (tenant.logo_url ?? "") && { logo_url: logo.trim() || null }),
  };

  const update = useMutation({
    mutationFn: () => updateTenant(tenant.slug, changes),
    onSuccess: (updated) => {
      queryClient.setQueryData([tenant.slug, "tenant"], updated);
      setNewName(undefined);
      setNewLogo(undefined);
      queryClient.invalidateQueries({ queryKey: ["my-tenants"] });
      toast("Changes saved");
    },
    onError: (error) => {
      if (!form.current) toast.error("Your changes weren't saved", { description: errorMessage(error) });
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    update.mutate();
  };

  return (
    <form ref={form} onSubmit={submit} className="max-w-md space-y-5">
      <Field
        label="Name"
        required
        maxLength={80}
        value={name}
        onChange={(event) => {
          setNewName(event.target.value);
          update.reset();
        }}
      />
      <div className="flex items-start gap-3">
        <Field
          label="Logo address"
          className="flex-1"
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          placeholder="https://shop.example.com/logo.png"
          value={logo}
          onChange={(event) => {
            setNewLogo(event.target.value);
            update.reset();
          }}
          hint="A square image. Without one, we show the first letter of the name."
        />
        <TenantLogo name={name || tenant.slug} url={logo.trim() || null} className="mt-[26px] size-9 text-base" />
      </div>
      <div>
        <div className="mb-1.5 font-medium">Slug</div>
        <div className="flex items-center gap-1">
          <code className="truncate font-mono text-xs text-ink-2">{tenant.slug}</code>
          <CopyButton value={tenant.slug} label="Copy slug" />
        </div>
        <p className="mt-1 text-ink-3">Part of the address of your sign-in page. It can't be changed.</p>
      </div>
      {update.error && <FormError>{errorMessage(update.error)}</FormError>}
      <Button
        type="submit"
        variant="primary"
        loading={update.isPending}
        disabled={!name.trim() || Object.keys(changes).length === 0}
      >
        Save changes
      </Button>
    </form>
  );
}

function ApiKey({ tenant }: { tenant: Tenant }) {
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const [newKey, setNewKey] = useState<string | null>(null);

  const rotate = useMutation({
    mutationFn: () => rotateApiKey(tenant.slug),
    onSuccess: ({ api_key, tenant: updated }) => {
      queryClient.setQueryData([tenant.slug, "tenant"], updated);
      setConfirming(false);
      setNewKey(api_key);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-4 rounded-lg border border-line px-4 py-3">
        {tenant.has_api_key ? (
          <div className="min-w-0">
            {/* Keys made before the last characters were stored have no hint. */}
            <div className="truncate font-mono text-xs leading-5">
              {tenant.api_key_hint ? `forge_••••••••${tenant.api_key_hint}` : "••••••••••••"}
            </div>
            <div className="text-ink-3">
              {tenant.api_key_created_at
                ? `Created ${formatDate(tenant.api_key_created_at)}`
                : "Created before dates were recorded"}
            </div>
          </div>
        ) : (
          <div className="text-ink-2">No key yet. Signing people in works without one.</div>
        )}
        {tenant.has_api_key ? (
          <Button onClick={() => setConfirming(true)}>Replace key</Button>
        ) : (
          <Button loading={rotate.isPending} onClick={() => rotate.mutate()}>
            Create key
          </Button>
        )}
      </div>
      <CodeTabs
        label="Example"
        tabs={[
          {
            label: "List active users",
            code: `curl "${API_URL}/user/?status=active&limit=25" \\\n  -H "X-API-Key: $FORGE_API_KEY"`,
          },
        ]}
      />

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Replace the API key?"
        description="The current key stops working right away. Anything that uses it fails until you give it the new one."
        action="Replace key"
        pending={rotate.isPending}
        onConfirm={() => rotate.mutate()}
      />
      <SecretDialog title="Copy your new key" secret={newKey} onClose={() => setNewKey(null)} />
    </>
  );
}

function DeleteTenant({ tenant }: { tenant: Tenant }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const name = tenant.name ?? tenant.slug;

  const remove = useMutation({
    mutationFn: (password: string) => deleteTenant(tenant.slug, password),
    onSuccess: async () => {
      // Off this page first, because it stops existing once the list is loaded again.
      navigate("/account", { replace: true });
      toast(`${name} was deleted`);
      await queryClient.fetchQuery({ queryKey: ["my-tenants"], queryFn: getMyTenants, staleTime: 0 });
      queryClient.removeQueries({ queryKey: [tenant.slug] });
      navigate("/", { replace: true });
    },
  });

  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border border-line px-4 py-3">
      <p className="text-ink-2">
        Removes everyone who signed up, their sessions, the keys and the team. Nobody can sign in to your app
        any more.
      </p>
      <Button
        variant="danger-quiet"
        onClick={() => {
          remove.reset();
          setConfirming(true);
        }}
      >
        Delete tenant
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Delete ${name}?`}
        description="Everyone who signed up to your app loses their account. This can't be undone."
        action="Delete tenant"
        typeToConfirm={tenant.slug}
        askPassword
        pending={remove.isPending}
        error={remove.error}
        onConfirm={(password) => remove.mutate(password)}
      />
    </div>
  );
}
