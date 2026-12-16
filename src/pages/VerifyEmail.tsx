import { useState, type FormEvent } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { verifyEmail } from "../api/auth";
import { errorMessage, errorStatus } from "../api/axios";
import { AuthLayout } from "../components/AuthLayout";
import { FormError } from "../components/FormError";
import { Button } from "../components/ui/Button";
import { PasswordField } from "../components/ui/PasswordField";
import { TextLink } from "../components/ui/TextLink";
import { useAuthSite } from "../lib/authSite";
import { setToken } from "../lib/token";

/** Asks for the password, so nobody can finish an account that someone else made with their email. */
export default function VerifyEmail() {
  const { slug, isForge, pageTo, next } = useAuthSite();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const [password, setPassword] = useState("");
  const queryClient = useQueryClient();

  const verify = useMutation({
    mutationFn: () => verifyEmail(slug, token!, password),
    onSuccess: ({ access_token }) => {
      if (!isForge) return window.location.assign(next);
      queryClient.clear(); // someone else may have been signed in here
      setToken(access_token);
    },
  });
  const status = errorStatus(verify.error);
  const signInLink = <TextLink to={pageTo("login")}>Go to sign in</TextLink>;

  if (isForge && verify.isSuccess) return <Navigate to="/" replace />;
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
            <TextLink to={pageTo("forgot-password")}>Forgot your password?</TextLink>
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
        <Button
          type="submit"
          variant="primary"
          className="w-full md:h-9"
          loading={verify.isPending || verify.isSuccess}
        >
          Verify and sign in
        </Button>
      </form>
    </AuthLayout>
  );
}
