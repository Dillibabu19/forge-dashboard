import { useState, type FormEvent } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { verifyEmail } from "../api/auth";
import { errorMessage, errorStatus } from "../api/axios";
import { AuthLayout, FormError } from "../components/AuthLayout";
import { Button } from "../components/ui/Button";
import { PasswordField } from "../components/ui/PasswordField";
import { setToken } from "../lib/token";

const signInLink = (
  <Link to="/login" className="font-medium text-link hover:underline">
    Go to sign in
  </Link>
);

/** Asks for the password, so nobody can finish an account that someone else made with their email. */
export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const [password, setPassword] = useState("");
  const queryClient = useQueryClient();

  const verify = useMutation({
    mutationFn: () => verifyEmail(token!, password),
    onSuccess: ({ access_token }) => {
      queryClient.clear(); // someone else may have been signed in here
      setToken(access_token);
    },
  });
  const status = errorStatus(verify.error);

  if (verify.isSuccess) return <Navigate to="/" replace />;
  if (status === 409) {
    return (
      <AuthLayout
        title="Your email is already verified"
        description="You can sign in."
        footer={signInLink}
      />
    );
  }
  if (!token || status === 400) {
    return (
      <AuthLayout
        title="This link doesn't work"
        description="It may have expired, or part of it is missing. Sign in to get a new one."
        footer={signInLink}
      />
    );
  }

  const submit = (event: FormEvent) => {
    event.preventDefault();
    verify.mutate();
  };

  return (
    <AuthLayout
      title="Verify your email"
      description="Enter the password you chose when you signed up."
      footer={
        <div className="space-y-2">
          <p>
            <Link to="/forgot-password" className="font-medium text-link hover:underline">
              Forgot your password?
            </Link>
          </p>
          <p>Didn't sign up? Close this page, and nothing happens.</p>
        </div>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <PasswordField
          label="Password"
          name="password"
          autoComplete="current-password"
          required
          autoFocus
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            verify.reset();
          }}
          error={status === 401 ? "That's not the password you signed up with." : undefined}
        />
        {verify.error && status !== 401 && <FormError>{errorMessage(verify.error)}</FormError>}
        <Button type="submit" variant="primary" className="w-full md:h-9" loading={verify.isPending}>
          Verify and sign in
        </Button>
      </form>
    </AuthLayout>
  );
}
