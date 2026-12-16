import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { verifyEmail } from "../api/auth";
import { errorMessage, errorStatus } from "../api/axios";
import { AuthLayout } from "../components/AuthLayout";
import { Button } from "../components/ui/Button";

const signInLink = (
  <Link to="/login" className="font-medium text-link hover:underline">
    Go to sign in
  </Link>
);

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const verification = useQuery({
    queryKey: ["verify-email", token],
    queryFn: async () => {
      await verifyEmail(token!);
      return true;
    },
    enabled: Boolean(token),
    staleTime: Infinity,
    retry: false,
  });

  if (verification.isSuccess) {
    return (
      <AuthLayout
        title="Your email is verified"
        description="You can sign in now."
        footer={signInLink}
      />
    );
  }
  if (!token || errorStatus(verification.error) === 400) {
    return (
      <AuthLayout
        title="This link doesn't work"
        description="It may have expired, or part of it is missing. Sign in to get a new one."
        footer={signInLink}
      />
    );
  }
  if (verification.error) {
    return (
      <AuthLayout
        title="We couldn't check this link"
        description={errorMessage(verification.error)}
      >
        <Button onClick={() => verification.refetch()} loading={verification.isFetching}>
          Try again
        </Button>
      </AuthLayout>
    );
  }
  return <AuthLayout title="Verifying your email…" />;
}
