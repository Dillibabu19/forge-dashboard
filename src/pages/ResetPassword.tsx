import { useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { resetPassword } from "../api/auth";
import { errorMessage, errorStatus } from "../api/axios";
import { AuthLayout } from "../components/AuthLayout";
import { FormError } from "../components/FormError";
import { NewPasswordField } from "../components/NewPasswordField";
import { Button } from "../components/ui/Button";
import { TextLink } from "../components/ui/TextLink";
import { useAuthSite } from "../lib/authSite";
import { setToken } from "../lib/token";

export default function ResetPassword() {
  const { slug, isForge, pageTo } = useAuthSite();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const [password, setPassword] = useState("");

  const reset = useMutation({
    mutationFn: () => resetPassword(slug, token!, password),
    onSuccess: () => {
      if (isForge) setToken(null); // the reset signed out every device, this one included
    },
  });

  if (reset.isSuccess) {
    return (
      <AuthLayout
        title="Your password is changed"
        description="You were signed out on every device. Sign in with the new password."
        footer={<TextLink to={pageTo("login")}>Go to sign in</TextLink>}
      />
    );
  }
  if (!token || errorStatus(reset.error) === 400) {
    return (
      <AuthLayout
        title="This link doesn't work"
        description="It may have expired or been used already."
        footer={<TextLink to={pageTo("forgot-password")}>Get a new link</TextLink>}
      />
    );
  }

  const submit = (event: FormEvent) => {
    event.preventDefault();
    reset.mutate();
  };

  return (
    <AuthLayout title="Choose a new password" description="This signs you out on every device.">
      <form onSubmit={submit} className="space-y-4">
        <NewPasswordField label="New password" value={password} onChange={setPassword} />
        {reset.error && <FormError>{errorMessage(reset.error)}</FormError>}
        <Button type="submit" variant="primary" className="w-full md:h-9" loading={reset.isPending}>
          Change password
        </Button>
      </form>
    </AuthLayout>
  );
}
