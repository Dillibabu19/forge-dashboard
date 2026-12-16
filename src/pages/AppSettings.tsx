import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "../api/axios";
import { getApp, rotateClientSecret, updateApp, type AppUpdate } from "../api/tenant";
import type { App } from "../api/types";
import { CodeTabs } from "../components/CodeTabs";
import { Page, Section } from "../components/Page";
import { Button } from "../components/ui/Button";
import { CopyButton } from "../components/ui/CopyButton";
import { ConfirmDialog, SecretDialog } from "../components/ui/Dialog";
import { Field } from "../components/ui/Field";
import { Segmented } from "../components/ui/Segmented";
import { LoadError, Skeleton } from "../components/ui/States";
import { getExamples } from "../lib/examples";
import { formatDate } from "../lib/format";
import { useTenant } from "../lib/hooks";

export default function AppSettings() {
  const { slug } = useTenant();
  const app = useQuery({ queryKey: [slug, "app"], queryFn: () => getApp(slug) });

  return (
    <Page
      title="App"
      actions={
        <a
          href={`/auth/${slug}/login`}
          target="_blank"
          rel="noreferrer"
          className="rounded font-medium text-link hover:underline"
        >
          Open the sign-in page
        </a>
      }
    >
      {app.data ? (
        <>
          <p className="mb-8 max-w-2xl text-ink-2">
            Your app sends people to Forge to sign in, and gets them back with a token that says who they are.
            It never sees their passwords.
          </p>
          <Section title="Credentials" description="What your app identifies itself with.">
            <Credentials app={app.data} />
          </Section>
          <Section
            title="Redirect URLs"
            description="Where people may return to after signing in. Anything else is refused, so nobody can send a sign-in to their own site."
          >
            <RedirectUrls uris={app.data.redirect_uris} />
          </Section>
          <Section title="Home page" description="Where people land after signing out.">
            <AddressForm
              field="home_url"
              saved={app.data.home_url}
              placeholder="https://shop.example.com"
              savedMessage="Home page saved"
            />
          </Section>
          <Section
            title="Sign-in address"
            description="The page of your app that sends people to Forge. We open it after someone verifies their email, so they arrive signed in."
          >
            <AddressForm
              field="login_url"
              saved={app.data.login_url}
              placeholder="https://shop.example.com/login"
              hint="Without it, they land on your home page, signed out."
              savedMessage="Sign-in address saved"
            />
          </Section>
          <Section
            title="Connect it"
            description="Any OpenID Connect library works. It sets itself up from the discovery address."
          >
            <CodeTabs label="Example" tabs={getExamples(app.data)} />
          </Section>
        </>
      ) : app.error ? (
        <LoadError error={app.error} retry={() => app.refetch()} />
      ) : (
        <div className="space-y-8">
          <Skeleton className="h-40" />
          <Skeleton className="h-28" />
          <Skeleton className="h-20" />
        </div>
      )}
    </Page>
  );
}

function useUpdateApp(onSuccess?: () => void) {
  const { slug } = useTenant();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (changes: AppUpdate) => updateApp(slug, changes),
    onSuccess: (app) => {
      queryClient.setQueryData([slug, "app"], app);
      onSuccess?.();
    },
  });
}

const showError = { onError: (error: unknown) => toast.error(errorMessage(error)) };

type Kind = "server" | "browser";

const KINDS: { value: Kind; label: string }[] = [
  { value: "server", label: "Has a server" },
  { value: "browser", label: "Browser or mobile only" },
];

function Credentials({ app }: { app: App }) {
  const { slug } = useTenant();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const [newSecret, setNewSecret] = useState<string | null>(null);

  const changeKind = useUpdateApp();
  const isPublic = changeKind.isPending ? changeKind.variables.is_public : app.is_public;

  const rotate = useMutation({
    mutationFn: () => rotateClientSecret(slug),
    onSuccess: ({ client_secret, app }) => {
      queryClient.setQueryData([slug, "app"], app);
      setConfirming(false);
      setNewSecret(client_secret);
    },
    ...showError,
  });

  return (
    <div className="space-y-6">
      <div>
        <div className="mb-1.5 font-medium">Kind of app</div>
        <Segmented
          label="Kind of app"
          value={isPublic ? "browser" : "server"}
          options={KINDS}
          onChange={(kind) => changeKind.mutate({ is_public: kind === "browser" }, showError)}
        />
        <p className="mt-1.5 text-ink-3">
          {isPublic
            ? "It can't keep a secret, because everyone can read its code. Each sign-in is protected with PKCE instead."
            : "Its server keeps a secret, and swaps it for tokens where nobody can see them."}
        </p>
      </div>

      <div>
        <div className="mb-1.5 font-medium">Client ID</div>
        <div className="flex items-center gap-1">
          <code className="truncate font-mono text-xs text-ink-2">{app.client_id}</code>
          <CopyButton value={app.client_id} label="Copy client ID" />
        </div>
      </div>

      {!isPublic && (
        <div>
          <div className="mb-1.5 font-medium">Client secret</div>
          <div className="flex items-center justify-between gap-4 rounded-lg border border-line px-4 py-3">
            {app.has_secret ? (
              <div className="min-w-0">
                <div className="truncate font-mono text-xs leading-5">{`••••••••${app.secret_hint}`}</div>
                <div className="text-ink-3">Created {formatDate(app.secret_created_at!)}</div>
              </div>
            ) : (
              <div className="text-ink-2">No secret yet.</div>
            )}
            {app.has_secret ? (
              <Button onClick={() => setConfirming(true)}>Replace secret</Button>
            ) : (
              <Button variant="primary" loading={rotate.isPending} onClick={() => rotate.mutate()}>
                Create secret
              </Button>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Replace the client secret?"
        description="The current one stops working right away. Nobody can sign in to your app until it has the new one."
        action="Replace secret"
        pending={rotate.isPending}
        onConfirm={() => rotate.mutate()}
      />
      <SecretDialog title="Copy your client secret" secret={newSecret} onClose={() => setNewSecret(null)} />
    </div>
  );
}

function RedirectUrls({ uris }: { uris: string[] }) {
  const [url, setUrl] = useState("");
  const add = useUpdateApp(() => setUrl(""));
  const remove = useUpdateApp();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    add.mutate({ redirect_uris: [...new Set([...uris, url.trim()])] });
  };

  return (
    <div className="max-w-xl">
      {uris.length > 0 && (
        <ul className="mb-4 divide-y divide-line rounded-lg border border-line">
          {uris.map((uri) => (
            <li key={uri} className="flex items-center justify-between gap-3 py-1.5 pl-4 pr-1.5">
              <code className="min-w-0 break-all font-mono text-xs">{uri}</code>
              <Button
                variant="ghost"
                icon
                aria-label={`Remove ${uri}`}
                disabled={remove.isPending}
                onClick={() => remove.mutate({ redirect_uris: uris.filter((other) => other !== uri) }, showError)}
              >
                <Trash2 className="size-3.5" aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={submit} className="flex items-start gap-2">
        <Field
          label="Add a URL"
          className="flex-1"
          required
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          placeholder="https://shop.example.com/callback"
          value={url}
          onChange={(event) => {
            setUrl(event.target.value);
            add.reset();
          }}
          error={add.error ? errorMessage(add.error) : undefined}
          hint="http://localhost works while you develop."
        />
        <Button type="submit" variant="primary" className="mt-[26px] md:h-9" loading={add.isPending}>
          Add
        </Button>
      </form>
    </div>
  );
}

interface AddressFormProps {
  field: "home_url" | "login_url";
  saved: string | null;
  placeholder: string;
  hint?: string;
  savedMessage: string;
}

function AddressForm({ field, saved, placeholder, hint, savedMessage }: AddressFormProps) {
  const [edited, setEdited] = useState<string>(); // unset until edited, so a change made elsewhere shows up
  const value = edited ?? saved ?? "";
  const update = useUpdateApp(() => {
    setEdited(undefined);
    toast(savedMessage);
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    update.mutate({ [field]: value.trim() || null });
  };

  return (
    <form onSubmit={submit} className="max-w-xl space-y-5">
      <Field
        label="Address"
        inputMode="url"
        autoComplete="off"
        spellCheck={false}
        placeholder={placeholder}
        value={value}
        onChange={(event) => {
          setEdited(event.target.value);
          update.reset();
        }}
        error={update.error ? errorMessage(update.error) : undefined}
        hint={hint}
      />
      <Button type="submit" variant="primary" loading={update.isPending} disabled={value.trim() === (saved ?? "")}>
        Save address
      </Button>
    </form>
  );
}
