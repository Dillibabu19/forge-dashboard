// The build stops when this is missing. See vite.config.ts.
export const API_URL: string = (import.meta.env.VITE_API_URL ?? "http://localhost:8000").replace(/\/+$/, "");

/** The tenant that holds the accounts of the people who use this dashboard. */
export const FORGE = "forge";
