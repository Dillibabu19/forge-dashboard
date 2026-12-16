import { useSearchParams } from "react-router-dom";
import { AuthLayout } from "../components/AuthLayout";
import { TextLink } from "../components/ui/TextLink";
import { useAuthSite } from "../lib/authSite";

/** After signing in without coming from an app, for example through a link in an email. */
export function SignedIn() {
  const { name } = useAuthSite();
  return <AuthLayout title="You're signed in" description={`Go back to ${name} to continue. You can close this page.`} />;
}

/** After signing out, when the app has no page of its own to return to. */
export function SignedOut() {
  const { name, pageTo } = useAuthSite();
  return (
    <AuthLayout
      title="You're signed out"
      description={`You can close this page, or sign in to ${name} again.`}
      footer={<TextLink to={pageTo("login")}>Sign in again</TextLink>}
    />
  );
}

const PROBLEMS: Record<string, string> = {
  client_id: "The link that brought you here names an app that doesn't exist.",
  inactive: "This app is switched off for now.",
  redirect_uri: "The app asked us to send you to an address that it hasn't registered.",
};
const FOR_DEVELOPERS: Record<string, string> = {
  client_id: "Copy the client ID from the App page of your tenant.",
  redirect_uri: "Add this address to the redirect URLs on the App page of your tenant. It has to match exactly.",
};

/** /oauth/authorize ends here when its link is wrong, because returning to the app wouldn't be safe. */
export function AuthProblem() {
  const [params] = useSearchParams();
  const reason = params.get("reason") ?? "";
  const address = params.get("redirect_uri");
  return (
    <AuthLayout
      title="We can't sign you in"
      description={PROBLEMS[reason] ?? "The link that brought you here isn't complete."}
    >
      {FOR_DEVELOPERS[reason] && (
        <div className="rounded-md border border-line bg-panel px-3 py-2.5 text-ink-2">
          <p className="font-medium text-ink">Are you building this app?</p>
          <p className="mt-0.5">{FOR_DEVELOPERS[reason]}</p>
          {address && <code className="mt-2 block break-all font-mono text-xs">{address}</code>}
        </div>
      )}
    </AuthLayout>
  );
}
