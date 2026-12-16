import { useEffect } from "react";
import { Navigate, Outlet, Route, Routes, useLocation, useParams } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { HostedAuth } from "./components/HostedAuth";
import { Page } from "./components/Page";
import { LoadError, Message } from "./components/ui/States";
import { TextLink } from "./components/ui/TextLink";
import { useMe, useMyTenants } from "./lib/hooks";
import { setLastTenant } from "./lib/lastTenant";
import { useToken } from "./lib/token";
import Account from "./pages/Account";
import AppSettings from "./pages/AppSettings";
import { AuthProblem, SignedIn, SignedOut } from "./pages/AuthNotices";
import ForgotPassword from "./pages/ForgotPassword";
import Login from "./pages/Login";
import Logout from "./pages/Logout";
import NewTenant from "./pages/NewTenant";
import Overview from "./pages/Overview";
import ResetPassword from "./pages/ResetPassword";
import Settings from "./pages/Settings";
import Signup from "./pages/Signup";
import Start from "./pages/Start";
import Team from "./pages/Team";
import UserDetail from "./pages/UserDetail";
import Users from "./pages/Users";
import VerifyEmail from "./pages/VerifyEmail";

const authPages = (
  <>
    <Route path="login" element={<Login />} />
    <Route path="signup" element={<Signup />} />
    <Route path="verify-email" element={<VerifyEmail />} />
    <Route path="forgot-password" element={<ForgotPassword />} />
    <Route path="reset-password" element={<ResetPassword />} />
  </>
);

export default function App() {
  return (
    <Routes>
      {/* Forge's own accounts, which manage tenants */}
      {authPages}
      <Route path="/logout" element={<Logout />} />

      {/* The users of a tenant's app, who come here to sign in to it */}
      <Route path="/auth/problem" element={<AuthProblem />} />
      <Route path="/auth/:tenant" element={<HostedAuth />}>
        {authPages}
        <Route path="signed-in" element={<SignedIn />} />
        <Route path="signed-out" element={<SignedOut />} />
      </Route>

      <Route element={<RequireAccount />}>
        <Route path="/" element={<Start />} />
        <Route path="/new" element={<NewTenant />} />
        <Route element={<AppShell />}>
          <Route path="/t/:tenant" element={<TenantPages />}>
            <Route index element={<Overview />} />
            <Route path="users" element={<Users />} />
            <Route path="users/:id" element={<UserDetail />} />
            <Route path="app" element={<AppSettings />} />
            <Route path="team" element={<Team />} />
            <Route path="settings" element={<Settings />} />
          </Route>
          <Route path="/account" element={<Account />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  );
}

/** Everything below can count on the account and its tenants being loaded. */
function RequireAccount() {
  const token = useToken();
  const me = useMe();
  const tenants = useMyTenants();
  const { pathname, search } = useLocation();

  if (!token) return <Navigate to="/login" replace state={{ from: pathname + search }} />;
  if (me.data && tenants.data) return <Outlet />;
  const failed = [me, tenants].find(({ error }) => error);
  if (failed) {
    return (
      <main className="pt-[16vh]">
        <LoadError error={failed.error} retry={() => [me, tenants].forEach((query) => query.refetch())} />
      </main>
    );
  }
  return null; // a blank moment reads better than a spinner that flashes by
}

function TenantPages() {
  const { tenant: slug } = useParams();
  const tenant = useMyTenants().data?.tenants.find((tenant) => tenant.slug === slug);

  useEffect(() => {
    if (tenant) setLastTenant(tenant.slug);
  }, [tenant]);

  if (!tenant) {
    return (
      <Page title="No access">
        <Message title="You're not on the team of this tenant" action={<TextLink to="/">Go to your tenants</TextLink>}>
          Ask one of its owners to invite you, or check the address.
        </Message>
      </Page>
    );
  }
  if (!tenant.is_active) {
    return (
      <Page title={tenant.name ?? tenant.slug}>
        <Message title="This tenant is switched off">
          Nobody can sign in to it, and its settings are locked. Contact the people who run Forge.
        </Message>
      </Page>
    );
  }
  // The key keeps one tenant's data off the next one's pages.
  return <Outlet key={tenant.slug} context={tenant} />;
}

function NotFound() {
  return (
    <Page title="Page not found">
      <Message title="There's nothing at this address" action={<TextLink to="/">Go to the start page</TextLink>}>
        The link may be old or mistyped.
      </Message>
    </Page>
  );
}
