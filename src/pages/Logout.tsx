import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { logout } from "../api/auth";
import { setToken } from "../lib/token";

/**
 * A route of its own, outside the signed-in pages. Those send people back to where they
 * were after signing in, which must not happen to whoever signs in next.
 */
export default function Logout() {
  const navigate = useNavigate();

  useEffect(() => {
    const signOut = async () => {
      // Sign out here even if the API can't be reached.
      await logout().catch(() => undefined);
      setToken(null);
      navigate("/login", { replace: true });
    };
    void signOut();
  }, [navigate]);

  return null;
}
