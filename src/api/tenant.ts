import { api } from "./axios";
import type { Overview, Tenant } from "./types";

export type OverviewDays = "7" | "30" | "90";

export const getTenant = async () => (await api.get<Tenant>("/tenant/")).data;

export const renameTenant = async (name: string) =>
  (await api.patch<Tenant>("/tenant/", { name })).data;

export const rotateApiKey = async () =>
  (await api.post<{ api_key: string; tenant: Tenant }>("/tenant/api-key")).data;

export const getOverview = async (days: OverviewDays) =>
  (await api.get<Overview>("/tenant/overview", { params: { days } })).data;
