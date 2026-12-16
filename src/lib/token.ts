import { useSyncExternalStore } from "react";

const KEY = "access_token";
const listeners = new Set<() => void>();

export const getToken = () => localStorage.getItem(KEY);

export function setToken(token: string | null) {
  if (token) localStorage.setItem(KEY, token);
  else localStorage.removeItem(KEY);
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  // "storage" fires in the other tabs, so signing out in one signs out all of them.
  window.addEventListener("storage", notify);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", notify);
  };
}

export const useToken = () => useSyncExternalStore(subscribe, getToken);
