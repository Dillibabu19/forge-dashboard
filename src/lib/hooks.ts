import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useOutletContext } from "react-router-dom";
import { getMe } from "../api/auth";
import { getMyTenants } from "../api/tenant";
import type { MyTenant } from "../api/types";
import { getRoles } from "../api/users";
import { useToken } from "./token";

/** The signed-in Forge account. Only runs while there is an access token. */
export function useMe() {
  const token = useToken();
  return useQuery({ queryKey: ["me"], queryFn: getMe, enabled: token !== null, staleTime: 60_000 });
}

/** The tenants this account manages, and the ones it is invited to. */
export function useMyTenants() {
  const token = useToken();
  return useQuery({ queryKey: ["my-tenants"], queryFn: getMyTenants, enabled: token !== null });
}

/** The tenant in the address. Only for the pages under /t/:tenant. */
export const useTenant = () => useOutletContext<MyTenant>();

export function useRoles() {
  const { slug } = useTenant();
  return useQuery({ queryKey: ["roles"], queryFn: () => getRoles(slug), staleTime: Infinity });
}

export function useDebounced<T>(value: T, delay = 250): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
