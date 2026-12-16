import { api, forTenant } from "./axios";
import type { Role, Session, User, UserList, UserStatus } from "./types";

// The people who sign up to a tenant's app.

export type UserSort = "email" | "created_at" | "last_active_at";

export interface UserQuery {
  search?: string;
  status?: UserStatus;
  role_id?: string;
  sort?: UserSort;
  order?: "asc" | "desc";
  limit?: number;
  offset?: number;
}

export interface UserUpdate {
  email?: string;
  role_id?: string;
  is_active?: boolean;
}

export const getUsers = async (tenant: string, params: UserQuery, signal?: AbortSignal) =>
  (await api.get<UserList>("/user/", { params, signal, ...forTenant(tenant) })).data;

export const getUser = async (tenant: string, id: string) =>
  (await api.get<User>(`/user/${id}`, forTenant(tenant))).data;

export const updateUser = async (tenant: string, id: string, payload: UserUpdate) =>
  (await api.put<User>(`/user/${id}`, payload, forTenant(tenant))).data;

export const deleteUser = (tenant: string, id: string) => api.delete(`/user/${id}`, forTenant(tenant));

export const getUserSessions = async (tenant: string, id: string) =>
  (await api.get<Session[]>(`/user/${id}/sessions`, forTenant(tenant))).data;

export const revokeUserSession = (tenant: string, id: string, sessionId: string) =>
  api.delete(`/user/${id}/sessions/${sessionId}`, forTenant(tenant));

export const revokeUserSessions = (tenant: string, id: string) =>
  api.delete(`/user/${id}/sessions`, forTenant(tenant));

export const getRoles = async (tenant: string) => (await api.get<Role[]>("/role/", forTenant(tenant))).data;
