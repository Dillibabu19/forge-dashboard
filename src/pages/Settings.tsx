import { useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { errorMessage } from "../api/axios";
import { getTenant, renameTenant, rotateApiKey } from "../api/tenant";
import type { Tenant } from "../api/types";
import { Page, Section } from "../components/Page";
import { Button } from "../components/ui/Button";
import { CopyButton } from "../components/ui/CopyButton";
import { ConfirmDialog, Dialog } from "../components/ui/Dialog";
import { Field } from "../components/ui/Field";
import { Segmented } from "../components/ui/Segmented";
import { LoadError, Skeleton } from "../components/ui/States";
import { API_URL } from "../lib/config";
import { formatDate } from "../lib/format";

export default function Settings() {
  const tenant = useQuery({ queryKey: ["tenant"], queryFn: getTenant });

  return (
    <Page title="Settings">
      {tenant.data ? (
        <>
          <Section title="General">
            <GeneralForm tenant={tenant.data} />
          </Section>
          <Section
            title="API key"
            description="Lets your own server read and manage this tenant's users. It can't change admins. Keep it out of browsers and mobile apps."
          >
            <ApiKey tenant={tenant.data} />
          </Section>
          <Section title="Connect your app" description="The requests your app or server sends to Forge.">
            <Snippets slug={tenant.data.slug} />
          </Section>
        </>
      ) : tenant.error ? (
        <LoadError error={tenant.error} retry={() => tenant.refetch()} />
      ) : (
        <div className="space-y-8">
          <Skeleton className="h-40" />
          <Skeleton className="h-20" />
          <Skeleton className="h-48" />
        </div>
      )}
    </Page>
  );
}

function GeneralForm({ tenant }: { tenant: Tenant }) {
  const queryClient = useQueryClient();
  const [newName, setNewName] = useState<string>(); // unset until edited, so a rename made elsewhere shows up
  const name = newName ?? tenant.name ?? "";
  const form = useRef<HTMLFormElement>(null);

  const rename = useMutation({
    mutationFn: () => renameTenant(name.trim()),
    onSuccess: (updated) => {
      queryClient.setQueryData(["tenant"], updated);
      setNewName(undefined);
      queryClient.invalidateQueries({ queryKey: ["me"] });
      toast("Name saved");
    },
    onError: (error) => {
      if (!form.current) toast.error("The new name wasn't saved", { description: errorMessage(error) });
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    rename.mutate();
  };

  return (
    <form ref={form} onSubmit={submit} className="max-w-md space-y-5">
      <Field
        label="Name"
        maxLength={255}
        value={name}
        onChange={(event) => {
          const { value } = event.target;
          setNewName(value === tenant.name ? undefined : value);
          rename.reset();
        }}
        error={rename.error ? errorMessage(rename.error) : undefined}
      />
      <div>
        <div className="mb-1.5 font-medium">Slug</div>
        <div className="flex items-center gap-1">
          <code className="truncate font-mono text-xs text-ink-2">{tenant.slug}</code>
          <CopyButton value={tenant.slug} label="Copy slug" />
        </div>
        <p className="mt-1 text-ink-3">Your app sends this when people sign up and sign in. It can't be changed.</p>
      </div>
      <Button
        type="submit"
        variant="primary"
        loading={rename.isPending}
        disabled={!name.trim() || name.trim() === tenant.name}
      >
        Save name
      </Button>
    </form>
  );
}

function ApiKey({ tenant }: { tenant: Tenant }) {
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const [newKey, setNewKey] = useState<string | null>(null);

  const rotate = useMutation({
    mutationFn: rotateApiKey,
    onSuccess: ({ api_key, tenant: updated }) => {
      queryClient.setQueryData(["tenant"], updated);
      setConfirming(false);
      setNewKey(api_key);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <>
      <div className="flex items-center justify-between gap-4 rounded-lg border border-line px-4 py-3">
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
          <div className="text-ink-2">This tenant has no key yet.</div>
        )}
        {tenant.has_api_key ? (
          <Button onClick={() => setConfirming(true)}>Replace key</Button>
        ) : (
          <Button variant="primary" loading={rotate.isPending} onClick={() => rotate.mutate()}>
            Create key
          </Button>
        )}
      </div>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Replace the API key?"
        description="The current key stops working right away. Anything that uses it fails until you give it the new one."
        action="Replace key"
        pending={rotate.isPending}
        onConfirm={() => rotate.mutate()}
      />
      <Dialog
        sticky
        open={newKey !== null}
        onOpenChange={(open) => !open && setNewKey(null)}
        title="Copy your new key"
        description="This is the only time it is shown. Store it where you keep your other secrets."
      >
        <div className="mt-4 flex items-center gap-1 rounded-md border border-line bg-panel py-1 pl-3 pr-1">
          <code className="min-w-0 flex-1 break-all font-mono text-xs">{newKey}</code>
          <CopyButton value={newKey ?? ""} label="Copy key" />
        </div>
        <div className="mt-5 flex justify-end">
          <Button variant="primary" onClick={() => setNewKey(null)}>
            I've stored it
          </Button>
        </div>
      </Dialog>
    </>
  );
}

type Snippet = "signup" | "login" | "users";

const SNIPPETS: { value: Snippet; label: string }[] = [
  { value: "signup", label: "Sign up" },
  { value: "login", label: "Sign in" },
  { value: "users", label: "List users" },
];

function Snippets({ slug }: { slug: string }) {
  const [shown, setShown] = useState<Snippet>("signup");
  const authRequest = (path: string) =>
    `curl ${API_URL}/auth/${path} \\
  -H "X-Tenant-Slug: ${slug}" \\
  -H "Content-Type: application/json" \\
  -d '{"email": "person@example.com", "password": "their-password"}'`;

  const code: Record<Snippet, string> = {
    signup: authRequest("signup"),
    login: authRequest("login"),
    users: `curl "${API_URL}/user/?status=active&limit=25" \\
  -H "X-API-Key: $FORGE_API_KEY"`,
  };

  return (
    <div className="overflow-hidden rounded-lg border border-line">
      <div className="flex items-center justify-between gap-2 border-b border-line p-1.5">
        <Segmented label="Example" value={shown} options={SNIPPETS} onChange={setShown} />
        <CopyButton value={code[shown]} label="Copy example" />
      </div>
      <pre className="min-h-28 overflow-x-auto bg-panel p-4 font-mono text-xs leading-5">{code[shown]}</pre>
    </div>
  );
}
