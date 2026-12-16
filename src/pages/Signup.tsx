import { useRef, useState, type FormEvent } from "react";
import { Link, Navigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { resendVerification, signup } from "../api/auth";
import { errorMessage, errorStatus } from "../api/axios";
import { AuthLayout, FormError } from "../components/AuthLayout";
import { Button } from "../components/ui/Button";
import { Field } from "../components/ui/Field";
import { PasswordField } from "../components/ui/PasswordField";
import { useToken } from "../lib/token";

const MIN_PASSWORD = 8; // the API enforces the same minimum

export default function Signup() {
  const token = useToken();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [tooShort, setTooShort] = useState(false);
  const passwordInput = useRef<HTMLInputElement>(null);

  const create = useMutation({ mutationFn: () => signup(email, password) });

  if (token) return <Navigate to="/" replace />;
  if (create.isSuccess) return <CheckEmail email={email} />;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (password.length < MIN_PASSWORD) {
      setTooShort(true);
      passwordInput.current?.focus();
      return;
    }
    create.mutate();
  };

  const taken = errorStatus(create.error) === 409;

  return (
    <AuthLayout
      title="Create your account"
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="font-medium text-link hover:underline">
            Sign in
          </Link>
        </>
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
          onChange={(event) => {
            setEmail(event.target.value);
            create.reset();
          }}
          error={taken ? "This email already has an account." : undefined}
        />
        <PasswordField
          ref={passwordInput}
          label="Password"
          name="password"
          autoComplete="new-password"
          required
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setTooShort(false);
          }}
          error={tooShort ? `Use at least ${MIN_PASSWORD} characters.` : undefined}
          hint={`At least ${MIN_PASSWORD} characters`}
        />
        {create.error && !taken && <FormError>{errorMessage(create.error)}</FormError>}
        <Button type="submit" variant="primary" className="w-full md:h-9" loading={create.isPending}>
          Create account
        </Button>
      </form>
    </AuthLayout>
  );
}

function CheckEmail({ email }: { email: string }) {
  const resend = useMutation({ mutationFn: () => resendVerification(email) });
  return (
    <AuthLayout
      title="Check your email"
      description={
        <>
          Open the link we sent to <span className="font-medium text-ink">{email}</span> to finish.
          It works for 10 minutes.
        </>
      }
      footer={
        <Link to="/login" state={{ email }} className="font-medium text-link hover:underline">
          Back to sign in
        </Link>
      }
    >
      {import.meta.env.DEV && (
        <div className="mb-4 rounded-md border border-line bg-panel px-3 py-2.5 text-ink-2">
          Forge can't send email yet. The link is in the API log:
          <code className="mt-1.5 block overflow-x-auto whitespace-nowrap font-mono text-xs text-ink">
            docker compose logs api --tail 20
          </code>
        </div>
      )}
      <Button onClick={() => resend.mutate()} loading={resend.isPending}>
        {resend.isSuccess ? "Link sent again" : "Send the link again"}
      </Button>
      {resend.error && <p className="mt-2 text-bad-text">{errorMessage(resend.error)}</p>}
    </AuthLayout>
  );
}
