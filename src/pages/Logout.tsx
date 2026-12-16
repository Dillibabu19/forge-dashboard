import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { errorMessage, signOut } from "../api/axios";
import { AuthLayout } from "../components/AuthLayout";
import { Button } from "../components/ui/Button";
import { TextLink } from "../components/ui/TextLink";

/**
 * A route of its own, outside the signed-in pages. Those send people back to where they
 * were after signing in, which must not happen to whoever signs in next.
 */
export default function Logout() {
  const navigate = useNavigate();
  const nextAccount = useLocation().state as { email?: string } | null;
  const [error, setError] = useState<unknown>(null);
  const { mutate, isPending } = useMutation({
    mutationFn: signOut,
    onSuccess: () => navigate("/login", { replace: true, state: nextAccount }),
    onError: setError,
  });

  useEffect(() => mutate(), [mutate]);

  if (!error) return null;
  return (
    <AuthLayout
      title="We couldn't sign you out"
      description={`${errorMessage(error)} You're still signed in on this device.`}
      footer={<TextLink to="/">Back to the dashboard</TextLink>}
    >
      <Button variant="primary" onClick={() => mutate()} loading={isPending}>
        Try again
      </Button>
    </AuthLayout>
  );
}
