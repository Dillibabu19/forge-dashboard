import { useEffect, useState, type FormEvent } from "react";
import { Navigate, useLocation, useSearchParams } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { login, resendVerification } from "../api/auth";
import { errorMessage } from "../api/axios";
import { AuthLayout } from "../components/AuthLayout";
import { FormError } from "../components/FormError";
import { Button } from "../components/ui/Button";
import { Field } from "../components/ui/Field";
import { PasswordField } from "../components/ui/PasswordField";
import { TextLink } from "../components/ui/TextLink";
import { useAuthSite } from "../lib/authSite";
import { useMe } from "../lib/hooks";
import { setToken, useToken } from "../lib/token";

export default function Login() {
  const { slug, name, isForge, pageTo, next } = useAuthSite();
  const token = useToken();
  const { data: me } = useMe();
  const [params] = useSearchParams();
  const state = useLocation().state as { from?: string; email?: string } | null;
  const invited = params.get("email"); // a link in an invitation names the account it is for
  const [email, setEmail] = useState(state?.email ?? invited ?? "");
  const [password, setPassword] = useState("");

  const signIn = useMutation({
    mutationFn: () => login(slug, email, password),
    onSuccess: ({ access_token }) => {
      if (isForge) setToken(access_token);
      else window.location.assign(next); // the cookie is what counts. The app gets tokens of its own.
    },
  });

  // Drops what the last account loaded, also when it signed out in another tab.
  const queryClient = useQueryClient();
  useEffect(() => {
    if (isForge && !token) queryClient.clear();
  }, [isForge, token, queryClient]);

  if (isForge && token) {
    if (!invited || me?.email === invited) return <Navigate to={state?.from ?? "/"} replace />;
    return me ? <OtherAccount email={me.email} invited={invited} /> : null;
  }

  const submit = (event: FormEvent) => {
    event.preventDefault();
    signIn.mutate();
  };

  const message = signIn.error && errorMessage(signIn.error);

  return (
    <AuthLayout
      title={`Sign in to ${name}`}
      footer={
        <div className="space-y-2">
          <p>
            <TextLink to={pageTo("forgot-password")} state={{ email }}>
              Forgot your password?
            </TextLink>
          </p>
          <p>
            No account yet?{" "}
            <TextLink to={pageTo("signup")} state={{ email }}>
              Create one
            </TextLink>
          </p>
        </div>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Field
          label="Email"
          type="email"
          name="email"
          autoComplete="username"
          required
          autoFocus={!email}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <PasswordField
          label="Password"
          name="password"
          autoComplete="current-password"
          required
          autoFocus={Boolean(email)}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        {message === "Email not verified" ? (
          <ResendLink slug={slug} email={email} />
        ) : (
          message && (
            <FormError>
              {message === "Invalid credentials" ? "That email and password don't match." : message}
            </FormError>
          )
        )}
        {/* Stays busy after a success, while the browser leaves for the app. */}
        <Button
          type="submit"
          variant="primary"
          className="w-full md:h-9"
          loading={signIn.isPending || signIn.isSuccess}
        >
          Sign in
        </Button>
      </form>
    </AuthLayout>
  );
}

function ResendLink({ slug, email }: { slug: string; email: string }) {
  const resend = useMutation({ mutationFn: () => resendVerification(slug, email) });
  return (
    <div role="alert" className="rounded-md border border-line-strong bg-panel px-3 py-2.5">
      {resend.isSuccess ? (
        "We sent a new link. It works for 10 minutes."
      ) : (
        <>
          Verify your email before signing in.{" "}
          <button
            type="button"
            disabled={resend.isPending}
            onClick={() => resend.mutate()}
            className="rounded font-medium text-link hover:underline disabled:opacity-50"
          >
            Send a new link
          </button>
          {resend.error && <p className="mt-1 text-bad-text">{errorMessage(resend.error)}</p>}
        </>
      )}
    </div>
  );
}

function OtherAccount({ email, invited }: { email: string; invited: string }) {
  return (
    <AuthLayout
      title="This invitation is for another account"
      description={
        <>
          It was sent to <span className="font-medium text-ink">{invited}</span>, and you're signed in as{" "}
          <span className="font-medium text-ink">{email}</span>.
        </>
      }
      footer={
        <div className="space-y-2">
          <p>
            <TextLink to="/logout" state={{ email: invited }}>
              Use the other account
            </TextLink>
          </p>
          <p>
            <TextLink to="/">Stay signed in</TextLink>
          </p>
        </div>
      }
    />
  );
}
