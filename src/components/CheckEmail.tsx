import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { errorMessage } from "../api/axios";
import { AuthLayout } from "./AuthLayout";
import { Button } from "./ui/Button";

interface Props {
  email: string;
  description: ReactNode;
  /** Sends the email again. */
  send: (email: string) => Promise<unknown>;
}

export function CheckEmail({ email, description, send }: Props) {
  const resend = useMutation({ mutationFn: () => send(email) });
  return (
    <AuthLayout
      title="Check your email"
      description={description}
      footer={
        <Link to="/login" state={{ email }} className="font-medium text-link hover:underline">
          Back to sign in
        </Link>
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
