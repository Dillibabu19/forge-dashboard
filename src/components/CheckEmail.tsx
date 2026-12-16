import type { ReactNode } from "react";
import { useMutation } from "@tanstack/react-query";
import { errorMessage } from "../api/axios";
import { useAuthSite } from "../lib/authSite";
import { AuthLayout } from "./AuthLayout";
import { Button } from "./ui/Button";
import { TextLink } from "./ui/TextLink";

interface Props {
  email: string;
  description: ReactNode;
  /** Sends the email again. */
  send: () => Promise<unknown>;
}

export function CheckEmail({ email, description, send }: Props) {
  const { pageTo } = useAuthSite();
  const resend = useMutation({ mutationFn: send });
  return (
    <AuthLayout
      title="Check your email"
      description={description}
      footer={
        <TextLink to={pageTo("login")} state={{ email }}>
          Back to sign in
        </TextLink>
      }
    >
      {import.meta.env.DEV && (
        <p className="mb-4 rounded-md border border-line bg-panel px-3 py-2.5 text-ink-2">
          In development, emails arrive in{" "}
          <a
            href="http://localhost:8025"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-link hover:underline"
          >
            Mailpit
          </a>
          .
        </p>
      )}
      <Button onClick={() => resend.mutate()} loading={resend.isPending}>
        {resend.isSuccess ? "Link sent again" : "Send the link again"}
      </Button>
      {resend.error && <p className="mt-2 text-bad-text">{errorMessage(resend.error)}</p>}
    </AuthLayout>
  );
}
