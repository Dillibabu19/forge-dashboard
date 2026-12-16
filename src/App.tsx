import { Link, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { Page } from "./components/Page";
import { LoadError, Message } from "./components/ui/States";
import { useMe } from "./lib/hooks";
import { useToken } from "./lib/token";
import Account from "./pages/Account";
import ForgotPassword from "./pages/ForgotPassword";
import Login from "./pages/Login";
import Logout from "./pages/Logout";
import Overview from "./pages/Overview";
import ResetPassword from "./pages/ResetPassword";
import Settings from "./pages/Settings";
import Signup from "./pages/Signup";
import UserDetail from "./pages/UserDetail";
import Users from "./pages/Users";
import VerifyEmail from "./pages/VerifyEmail";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/logout" element={<Logout />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route element={<RequireAuth />}>
        <Route element={<RequireAdmin />}>
          <Route path="/" element={<Overview />} />
          <Route path="/users" element={<Users />} />
          <Route path="/users/:id" element={<UserDetail />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
        <Route path="/account" element={<Account />} />
        <Route path="/dashboard" element={<Navigate to="/" replace />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

function RequireAuth() {
  const token = useToken();
  const me = useMe();
  const { pathname, search } = useLocation();

  if (!token) return <Navigate to="/login" replace state={{ from: pathname + search }} />;
  if (me.data) return <AppShell me={me.data} />;
  if (me.error) {
    return (
      <main className="pt-[16vh]">
        <LoadError error={me.error} retry={() => me.refetch()} />
      </main>
    );
  }
  return null; // a blank moment reads better than a spinner that flashes by
}

function RequireAdmin() {
  const { data: me } = useMe();
  const { pathname } = useLocation();

  if (me?.role === "admin") return <Outlet />;
  if (pathname === "/") return <Navigate to="/account" replace />;
  return (
    <Page title="Admins only">
      <Message title="You need the admin role to see this page" action={<PageLink to="/account" label="Your account" />}>
        Ask an admin of this tenant to change your role.
      </Message>
    </Page>
  );
}

function NotFound() {
  return (
    <Page title="Page not found">
      <Message title="There's nothing at this address" action={<PageLink to="/" label="Go to the start page" />}>
        The link may be old or mistyped.
      </Message>
    </Page>
  );
}

const PageLink = ({ to, label }: { to: string; label: string }) => (
  <Link to={to} className="font-medium text-link hover:underline">
    {label}
  </Link>
);
