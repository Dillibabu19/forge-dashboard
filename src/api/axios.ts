import axios, { isAxiosError, type InternalAxiosRequestConfig } from "axios";
import { API_URL, FORGE } from "../lib/config";
import { getToken, setToken } from "../lib/token";

export const forTenant = (tenant: string) => ({ headers: { "X-Tenant-Slug": tenant } });

const options = {
  baseURL: API_URL,
  withCredentials: true, // sends the refresh cookie
  ...forTenant(FORGE),
};

/** For the sign-in pages of any tenant. Sends no access token, and a 401 only means a wrong password. */
export const publicApi = axios.create(options);

/** Acts as the signed-in Forge account. Add `forTenant` to work on a tenant it manages. */
export const api = axios.create(options);

type RetriableRequest = InternalAxiosRequestConfig & { sentToken?: string | null; retried?: boolean };

api.interceptors.request.use((config: RetriableRequest) => {
  const token = getToken();
  config.sentToken = token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/**
 * Each refresh replaces the cookie, so two at once would sign the user out. Signing out takes
 * its turn too, or a refresh that is still running would sign the user back in.
 */
const takeTurn = async <T>(run: () => Promise<T>): Promise<T> =>
  // Browsers only offer locks on https and localhost.
  navigator.locks ? await navigator.locks.request("forge-refresh", run) : await run();

let refreshing: Promise<string | null> | null = null;

/** Gives null when the user signed out in the meantime. */
function refreshAccessToken(staleToken: string | null): Promise<string | null> {
  const refresh = async () => {
    const current = getToken();
    if (current !== staleToken) return current; // another tab got there first
    const { data } = await publicApi.post<{ access_token: string }>("/auth/refresh");
    setToken(data.access_token);
    return data.access_token;
  };
  refreshing ??= takeTurn(refresh).finally(() => {
    refreshing = null;
  });
  return refreshing;
}

/** Ends the session, here and in the API. If the API can't be reached, the user stays signed in. */
export async function signOut() {
  await refreshing?.catch(() => undefined);
  await takeTurn(async () => {
    await publicApi.post("/auth/logout", null, { timeout: 10_000 });
    setToken(null);
  });
}

api.interceptors.response.use(undefined, async (error: unknown) => {
  if (!isAxiosError(error) || error.response?.status !== 401) throw error;

  const request = error.config as RetriableRequest | undefined;
  if (!request || request.retried) throw error;

  let token: string | null;
  try {
    token = await refreshAccessToken(request.sentToken ?? null);
  } catch (refreshError) {
    // Only a rejected session signs the user out. A rate limit or network error must not.
    const status = isAxiosError(refreshError) ? refreshError.response?.status : undefined;
    if (status === 401 || status === 403) setToken(null);
    throw refreshError;
  }
  if (!token) throw error;
  request.retried = true;
  return api(request);
});

const UNREACHABLE = import.meta.env.DEV
  ? `Can't reach the API at ${API_URL}. Check that it's running.`
  : "We can't connect right now. Check your internet connection, then try again.";

/** A sentence to show the user for any failed request. */
export function errorMessage(error: unknown): string {
  if (!isAxiosError(error)) return "Something went wrong. Try again.";
  if (!error.response) return UNREACHABLE;
  const { status, data } = error.response;
  const detail = (data as { detail?: unknown } | undefined)?.detail;
  if (typeof detail === "string" && detail !== "Too many requests") return detail;
  if (status === 429) return "Too many requests. Wait a minute, then try again.";
  if (status === 422) {
    // Our own checks explain themselves. The rest are worded for developers.
    const own = Array.isArray(detail) && detail.find(({ type }) => type === "value_error");
    return own ? `${own.msg}.` : "Some of those details aren't valid.";
  }
  return "Something went wrong on our side. Try again.";
}

export const errorStatus = (error: unknown) =>
  isAxiosError(error) ? error.response?.status : undefined;

export const isWrongPassword = (error: unknown) =>
  isAxiosError(error) && error.response?.data?.detail === "Current password is incorrect";

