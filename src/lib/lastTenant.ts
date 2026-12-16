const KEY = "last_tenant";

export const getLastTenant = () => localStorage.getItem(KEY);
export const setLastTenant = (slug: string) => localStorage.setItem(KEY, slug);

/** The one to open when the address doesn't name one. */
export const pickTenant = <T extends { slug: string }>(tenants: T[]): T | undefined =>
  tenants.find(({ slug }) => slug === getLastTenant()) ?? tenants[0];
