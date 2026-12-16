import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getMe } from "../api/auth";
import { getRoles } from "../api/users";
import { useToken } from "./token";

/** The signed-in user. Only runs while there is an access token. */
export function useMe() {
  const token = useToken();
  return useQuery({ queryKey: ["me"], queryFn: getMe, enabled: token !== null, staleTime: 60_000 });
}

export const useRoles = () =>
  useQuery({ queryKey: ["roles"], queryFn: getRoles, staleTime: Infinity });

export function useDebounced<T>(value: T, delay = 250): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
