import { useEffect, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { login, resendVerification } from "../api/auth";
import { errorMessage } from "../api/axios";
import { AuthLayout, FormError } from "../components/AuthLayout";
import { Button } from "../components/ui/Button";
import { Field } from "../components/ui/Field";
import { PasswordField } from "../components/ui/PasswordField";
import { TENANT_SLUG } from "../lib/config";
import { setToken, useToken } from "../lib/token";

export default function Login() {
  const token = useToken();
  const state = useLocation().state as { from?: string; email?: string } | null;
  const [email, setEmail] = useState(state?.email ?? "");
  const [password, setPassword] = useState("");

  const signIn = useMutation({
    mutationFn: () => login(email, password),
    onSuccess: ({ access_token }) => setToken(access_token),
  });

  // Drops what the last user loaded, also when they signed out in another tab.
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!token) queryClient.clear();
  }, [token, queryClient]);

  if (token) return <Navigate to={state?.from ?? "/"} replace />;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    signIn.mutate();
  };

  const message = signIn.error && errorMessage(signIn.error);

  return (
    <AuthLayout
      title="Sign in to Forge"
      description={
        <>
          Tenant <span className="font-medium text-ink">{TENANT_SLUG}</span>
        </>
      }
      footer={
        <div className="space-y-2">
          <p>
            <Link
              to="/forgot-password"
              state={{ email }}
              className="font-medium text-link hover:underline"
            >
              Forgot your password?
            </Link>
          </p>
          <p>
            No account yet?{" "}
            <Link to="/signup" className="font-medium text-link hover:underline">
              Create one
            </Link>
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
          autoFocus
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <PasswordField
          label="Password"
          name="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        {message === "Email not verified" ? (
          <ResendLink email={email} />
        ) : (
          message && (
            <FormError>
              {message === "Invalid credentials" ? "That email and password don't match." : message}
            </FormError>
          )
        )}
        <Button type="submit" variant="primary" className="w-full md:h-9" loading={signIn.isPending}>
          Sign in
        </Button>
      </form>
    </AuthLayout>
  );
}

function ResendLink({ email }: { email: string }) {
  const resend = useMutation({ mutationFn: () => resendVerification(email) });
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
