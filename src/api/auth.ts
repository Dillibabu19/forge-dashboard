import { api, forTenant, publicApi } from "./axios";
import type { Me, PublicTenant, Session } from "./types";

// The sign-in pages. They work for Forge itself and for any tenant.

export const getPublicTenant = async (tenant: string) =>
  (await publicApi.get<PublicTenant>("/auth/tenant", forTenant(tenant))).data;

export const login = async (tenant: string, email: string, password: string) =>
  (await publicApi.post<{ access_token: string }>("/auth/login", { email, password }, forTenant(tenant))).data;

export const signup = (tenant: string, email: string, password: string) =>
  publicApi.post("/auth/signup", { email, password }, forTenant(tenant));

export const resendVerification = (tenant: string, email: string) =>
  publicApi.post("/auth/resend-email-verification", { email }, forTenant(tenant));

export const verifyEmail = async (tenant: string, token: string, password: string) =>
  (await publicApi.post<{ access_token: string }>("/auth/verify-email", { token, password }, forTenant(tenant))).data;

export const forgotPassword = (tenant: string, email: string) =>
  publicApi.post("/auth/forgot-password", { email }, forTenant(tenant));

export const resetPassword = (tenant: string, token: string, password: string) =>
  publicApi.post("/auth/reset-password", { token, password }, forTenant(tenant));

// The signed-in Forge account.

export const getMe = async () => (await api.get<Me>("/me")).data;

export const changePassword = (current_password: string, new_password: string) =>
  api.post("/auth/change-password", { current_password, new_password });

export const logoutEverywhere = () => api.post("/auth/logout/all");

export const getMySessions = async () => (await api.get<Session[]>("/auth/sessions")).data;

export const revokeMySession = (id: string) => api.delete(`/auth/sessions/${id}`);
