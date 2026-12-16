import { createContext, useContext } from "react";
import { useSearchParams } from "react-router-dom";
import type { PublicTenant } from "../api/types";
import { API_URL, FORGE } from "./config";

/** Whose sign-in pages these are: Forge's own, or those of a tenant at /auth/:tenant. */
export interface AuthSite extends PublicTenant {
  slug: string;
}

export const FORGE_SITE: AuthSite = { slug: FORGE, name: "Forge", logo_url: null, home_url: "/", login_url: null };

export const AuthSiteContext = createContext<AuthSite>(FORGE_SITE);

export function useAuthSite() {
  const site = useContext(AuthSiteContext);
  const [params] = useSearchParams();
  const request = params.get("continue"); // what the app asked /oauth/authorize for
  const base = site.slug === FORGE ? "" : `/auth/${site.slug}`;

  return {
    ...site,
    isForge: site.slug === FORGE,
    /** Another sign-in page. Keeps track of the app that is waiting for this person. */
    pageTo: (page: string) => `${base}/${page}${request ? `?${new URLSearchParams({ continue: request })}` : ""}`,
    /**
     * Where to go once signed in to a tenant. The API decides again whether the app may have a code.
     * Without an app waiting, as after a link in an email, its login_url starts a sign-in that
     * finishes by itself. On its home page, people would still be signed out.
     */
    next: request
      ? `${API_URL}/oauth/authorize?${request}`
      : (site.login_url ?? site.home_url ?? `${base}/signed-in`),
  };
}
