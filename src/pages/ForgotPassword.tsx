import { useState, type FormEvent } from "react";
import { useLocation } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { forgotPassword } from "../api/auth";
import { errorMessage } from "../api/axios";
import { AuthLayout } from "../components/AuthLayout";
import { CheckEmail } from "../components/CheckEmail";
import { FormError } from "../components/FormError";
import { Button } from "../components/ui/Button";
import { Field } from "../components/ui/Field";
import { TextLink } from "../components/ui/TextLink";
import { useAuthSite } from "../lib/authSite";

export default function ForgotPassword() {
  const { slug, pageTo } = useAuthSite();
  const state = useLocation().state as { email?: string } | null;
  const [email, setEmail] = useState(state?.email ?? "");
  const request = useMutation({ mutationFn: () => forgotPassword(slug, email) });

  if (request.isSuccess) {
    return (
      <CheckEmail
        email={email}
        send={() => forgotPassword(slug, email)}
        description={
          <>
            If <span className="font-medium text-ink">{email}</span> has an account, we sent a
            link to choose a new password. It works for 30 minutes.
          </>
        }
      />
    );
  }

  const submit = (event: FormEvent) => {
    event.preventDefault();
    request.mutate();
  };

  return (
    <AuthLayout
      title="Reset your password"
      description="We'll email you a link to choose a new one."
      footer={
        <TextLink to={pageTo("login")} state={{ email }}>
          Back to sign in
        </TextLink>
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
        {request.error && <FormError>{errorMessage(request.error)}</FormError>}
        <Button type="submit" variant="primary" className="w-full md:h-9" loading={request.isPending}>
          Email me a link
        </Button>
      </form>
    </AuthLayout>
  );
}
