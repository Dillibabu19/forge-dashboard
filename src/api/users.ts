import { api } from "./axios";
import type { Role, Session, User, UserList, UserStatus } from "./types";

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
  /** Your own. Needed to make someone an admin or to change an admin's email. */
  current_password?: string;
}

export const getUsers = async (params: UserQuery, signal?: AbortSignal) =>
  (await api.get<UserList>("/user/", { params, signal })).data;

export const getUser = async (id: string) => (await api.get<User>(`/user/${id}`)).data;

export const updateUser = async (id: string, payload: UserUpdate) =>
  (await api.put<User>(`/user/${id}`, payload)).data;

export const deleteUser = (id: string) => api.delete(`/user/${id}`);

export const getUserSessions = async (id: string) =>
  (await api.get<Session[]>(`/user/${id}/sessions`)).data;

export const revokeUserSession = (id: string, sessionId: string) =>
  api.delete(`/user/${id}/sessions/${sessionId}`);

export const revokeUserSessions = (id: string) => api.delete(`/user/${id}/sessions`);

export const getRoles = async () => (await api.get<Role[]>("/role/")).data;
