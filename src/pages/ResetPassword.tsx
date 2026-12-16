import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { resetPassword } from "../api/auth";
import { errorMessage, errorStatus } from "../api/axios";
import { AuthLayout, FormError } from "../components/AuthLayout";
import { NewPasswordField } from "../components/NewPasswordField";
import { Button } from "../components/ui/Button";
import { setToken } from "../lib/token";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const [password, setPassword] = useState("");

  const reset = useMutation({
    mutationFn: () => resetPassword(token!, password),
    onSuccess: () => setToken(null), // the reset signed out every device, this one included
  });

  if (reset.isSuccess) {
    return (
      <AuthLayout
        title="Your password is changed"
        description="You were signed out on every device. Sign in with the new password."
        footer={
          <Link to="/login" className="font-medium text-link hover:underline">
            Go to sign in
          </Link>
        }
      />
    );
  }
  if (!token || errorStatus(reset.error) === 400) {
    return (
      <AuthLayout
        title="This link doesn't work"
        description="It may have expired or been used already."
        footer={
          <Link to="/forgot-password" className="font-medium text-link hover:underline">
            Get a new link
          </Link>
        }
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
