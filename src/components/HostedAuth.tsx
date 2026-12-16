import { Navigate, Outlet, useLocation, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getPublicTenant } from "../api/auth";
import { errorStatus } from "../api/axios";
import { AuthSiteContext } from "../lib/authSite";
import { FORGE } from "../lib/config";
import { AuthLayout } from "./AuthLayout";
import { LoadError } from "./ui/States";

/** Loads the tenant whose sign-in pages these are. */
export function HostedAuth() {
  const { tenant: slug } = useParams() as { tenant: string };
  const { pathname, search } = useLocation();
  const tenant = useQuery({
    queryKey: ["public-tenant", slug],
    queryFn: () => getPublicTenant(slug),
    enabled: slug !== FORGE,
    staleTime: Infinity,
  });

  if (slug === FORGE) return <Navigate to={pathname.replace(`/auth/${FORGE}`, "") + search} replace />;
  if (tenant.data) {
    return (
      <AuthSiteContext value={{ slug, ...tenant.data }}>
        <Outlet />
      </AuthSiteContext>
    );
  }
  const status = errorStatus(tenant.error);
  if (status === 403) {
    return <AuthLayout title="Sign-in is switched off" description="The people who run this app turned it off for now." />;
  }
  if (status === 404 || status === 422) {
    return <AuthLayout title="This sign-in page doesn't exist" description="The link may be old or mistyped." />;
  }
  if (tenant.error) {
    return (
      <main className="pt-[16vh]">
        <LoadError error={tenant.error} retry={() => tenant.refetch()} />
      </main>
    );
  }
  return null;
}
