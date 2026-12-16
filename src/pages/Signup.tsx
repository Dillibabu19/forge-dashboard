import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useSearchParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { resendVerification, signup } from "../api/auth";
import { errorMessage, errorStatus } from "../api/axios";
import { AuthLayout } from "../components/AuthLayout";
import { CheckEmail } from "../components/CheckEmail";
import { FormError } from "../components/FormError";
import { NewPasswordField } from "../components/NewPasswordField";
import { Button } from "../components/ui/Button";
import { Field } from "../components/ui/Field";
import { TextLink } from "../components/ui/TextLink";
import { useAuthSite } from "../lib/authSite";
import { useToken } from "../lib/token";

export default function Signup() {
  const { slug, isForge, pageTo } = useAuthSite();
  const token = useToken();
  const [params] = useSearchParams();
  const state = useLocation().state as { email?: string } | null;
  const [email, setEmail] = useState(state?.email ?? params.get("email") ?? "");
  const [password, setPassword] = useState("");

  const create = useMutation({ mutationFn: () => signup(slug, email, password) });

  if (isForge && token) return <Navigate to="/" replace />;
  if (create.isSuccess) {
    return (
      <CheckEmail
        email={email}
        send={() => resendVerification(slug, email)}
        description={
          <>
            Open the link we sent to <span className="font-medium text-ink">{email}</span> to
            finish. It works for 10 minutes.
          </>
        }
      />
    );
  }

  const submit = (event: FormEvent) => {
    event.preventDefault();
    create.mutate();
  };

  const taken = errorStatus(create.error) === 409;

  return (
    <AuthLayout
      title="Create your account"
      description={isForge ? "Sign-up, sign-in and user management for your app." : undefined}
      footer={
        <>
          Already have an account?{" "}
          <TextLink to={pageTo("login")} state={{ email }}>
            Sign in
          </TextLink>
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
          autoFocus={!email}
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            create.reset();
          }}
          error={taken ? "This email already has an account." : undefined}
        />
        <NewPasswordField label="Password" value={password} onChange={setPassword} />
        {create.error && !taken && <FormError>{errorMessage(create.error)}</FormError>}
        <Button type="submit" variant="primary" className="w-full md:h-9" loading={create.isPending}>
          Create account
        </Button>
      </form>
    </AuthLayout>
  );
}
