import axios, { isAxiosError, type InternalAxiosRequestConfig } from "axios";
import { API_URL, TENANT_SLUG } from "../lib/config";
import { getToken, setToken } from "../lib/token";

const options = {
  baseURL: API_URL,
  withCredentials: true, // sends the refresh cookie
  headers: { "X-Tenant-Slug": TENANT_SLUG },
};

export const api = axios.create(options);

type RetriableRequest = InternalAxiosRequestConfig & { sentToken?: string | null; retried?: boolean };

api.interceptors.request.use((config: RetriableRequest) => {
  const token = getToken();
  config.sentToken = token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshing: Promise<string> | null = null;

/**
 * Each refresh replaces the cookie, so two at once would sign the user out.
 * The promise covers this tab and the lock covers the other ones.
 */
function refreshAccessToken(staleToken: string | null): Promise<string> {
  const refresh = async (): Promise<string> => {
    const current = getToken();
    if (current && current !== staleToken) return current; // another tab got there first
    const { data } = await axios.post<{ access_token: string }>("/auth/refresh", null, options);
    setToken(data.access_token);
    return data.access_token;
  };
  // Browsers only offer locks on https and localhost.
  const run = async () =>
    navigator.locks ? await navigator.locks.request("forge-refresh", refresh) : await refresh();
  refreshing ??= run().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

const SIGNED_OUT_ROUTES = ["/auth/login", "/auth/signup", "/auth/logout"];

api.interceptors.response.use(undefined, async (error: unknown) => {
  if (!isAxiosError(error) || error.response?.status !== 401) throw error;

  const request = error.config as RetriableRequest | undefined;
  if (!request || request.retried || SIGNED_OUT_ROUTES.includes(request.url ?? "")) throw error;

  try {
    await refreshAccessToken(request.sentToken ?? null);
  } catch (refreshError) {
    // Only a rejected session signs the user out. A rate limit or network error must not.
    const status = isAxiosError(refreshError) ? refreshError.response?.status : undefined;
    if (status === 401 || status === 403) setToken(null);
    throw refreshError;
  }
  request.retried = true;
  return api(request);
});

/** A sentence to show the user for any failed request. */
export function errorMessage(error: unknown): string {
  if (!isAxiosError(error)) return "Something went wrong. Try again.";
  if (!error.response) return `Can't reach the API at ${API_URL}. Check that it's running.`;
  const detail = (error.response.data as { detail?: unknown } | undefined)?.detail;
  if (typeof detail === "string" && detail !== "Too many requests") return detail;
  if (error.response.status === 429) return "Too many requests. Wait a minute, then try again.";
  if (error.response.status === 422) return "Some of those details aren't valid.";
  return "The API returned an error. Try again.";
}

export const errorStatus = (error: unknown) =>
  isAxiosError(error) ? error.response?.status : undefined;
