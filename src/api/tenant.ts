import { api, forTenant } from "./axios";
import type { App, MyTenants, Overview, Team, TeamRole, Tenant } from "./types";

export const getMyTenants = async () => (await api.get<MyTenants>("/tenants/")).data;

export const createTenant = async (name: string, slug: string) =>
  (await api.post<Tenant>("/tenants/", { name, slug })).data;

export const acceptInvite = (id: string) => api.post(`/tenants/invites/${id}/accept`);

export const declineInvite = (id: string) => api.delete(`/tenants/invites/${id}`);

// One tenant

export const getTenant = async (tenant: string) =>
  (await api.get<Tenant>("/tenant/", forTenant(tenant))).data;

export const updateTenant = async (tenant: string, changes: { name?: string; logo_url?: string | null }) =>
  (await api.patch<Tenant>("/tenant/", changes, forTenant(tenant))).data;

export const deleteTenant = (tenant: string, current_password: string) =>
  api.delete("/tenant/", { data: { current_password }, ...forTenant(tenant) });

export const rotateApiKey = async (tenant: string) =>
  (await api.post<{ api_key: string; tenant: Tenant }>("/tenant/api-key", null, forTenant(tenant))).data;

export type OverviewDays = "7" | "30" | "90";

export const getOverview = async (tenant: string, days: OverviewDays) =>
  (await api.get<Overview>("/tenant/overview", { params: { days }, ...forTenant(tenant) })).data;

// Its app

export type AppUpdate = Partial<Pick<App, "is_public" | "redirect_uris" | "home_url" | "login_url">>;

export const getApp = async (tenant: string) => (await api.get<App>("/tenant/app", forTenant(tenant))).data;

export const updateApp = async (tenant: string, changes: AppUpdate) =>
  (await api.patch<App>("/tenant/app", changes, forTenant(tenant))).data;

export const rotateClientSecret = async (tenant: string) =>
  (await api.post<{ client_secret: string; app: App }>("/tenant/app/secret", null, forTenant(tenant))).data;

// Its team

export const getTeam = async (tenant: string) => (await api.get<Team>("/tenant/team", forTenant(tenant))).data;

export const inviteTeammate = (tenant: string, invite: { email: string; role: TeamRole; current_password: string }) =>
  api.post("/tenant/team/invites", invite, forTenant(tenant));

export const cancelInvite = (tenant: string, id: string) =>
  api.delete(`/tenant/team/invites/${id}`, forTenant(tenant));

export const changeTeamRole = (tenant: string, userId: string, change: { role: TeamRole; current_password: string }) =>
  api.patch(`/tenant/team/members/${userId}`, change, forTenant(tenant));

export const removeTeammate = (tenant: string, userId: string) =>
  api.delete(`/tenant/team/members/${userId}`, forTenant(tenant));
