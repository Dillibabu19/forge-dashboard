import { useState, type FormEvent } from "react";
import { Link, Navigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { resendVerification, signup } from "../api/auth";
import { errorMessage, errorStatus } from "../api/axios";
import { AuthLayout, FormError } from "../components/AuthLayout";
import { CheckEmail } from "../components/CheckEmail";
import { NewPasswordField } from "../components/NewPasswordField";
import { Button } from "../components/ui/Button";
import { Field } from "../components/ui/Field";
import { useToken } from "../lib/token";

export default function Signup() {
  const token = useToken();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const create = useMutation({ mutationFn: () => signup(email, password) });

  if (token) return <Navigate to="/" replace />;
  if (create.isSuccess) {
    return (
      <CheckEmail
        email={email}
        send={resendVerification}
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
        <NewPasswordField label="Password" value={password} onChange={setPassword} />
        {create.error && !taken && <FormError>{errorMessage(create.error)}</FormError>}
        <Button type="submit" variant="primary" className="w-full md:h-9" loading={create.isPending}>
          Create account
        </Button>
      </form>
    </AuthLayout>
  );
}
