import { useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { forgotPassword } from "../api/auth";
import { errorMessage } from "../api/axios";
import { AuthLayout, FormError } from "../components/AuthLayout";
import { CheckEmail } from "../components/CheckEmail";
import { Button } from "../components/ui/Button";
import { Field } from "../components/ui/Field";

export default function ForgotPassword() {
  const state = useLocation().state as { email?: string } | null;
  const [email, setEmail] = useState(state?.email ?? "");
  const request = useMutation({ mutationFn: () => forgotPassword(email) });

  if (request.isSuccess) {
    return (
      <CheckEmail
        email={email}
        send={forgotPassword}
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
        <Link to="/login" state={{ email }} className="font-medium text-link hover:underline">
          Back to sign in
        </Link>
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
