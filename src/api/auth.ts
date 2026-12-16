import { api } from "./axios";
import type { Me, Session } from "./types";

export const login = async (email: string, password: string) =>
  (await api.post<{ access_token: string }>("/auth/login", { email, password })).data;

export const signup = (email: string, password: string) =>
  api.post("/auth/signup", { email, password });

export const resendVerification = (email: string) =>
  api.post("/auth/resend-email-verification", { email });

export const verifyEmail = async (token: string, password: string) =>
  (await api.post<{ access_token: string }>("/auth/verify-email", { token, password })).data;

export const forgotPassword = (email: string) => api.post("/auth/forgot-password", { email });

export const resetPassword = (token: string, password: string) =>
  api.post("/auth/reset-password", { token, password });

export const changePassword = (current_password: string, new_password: string) =>
  api.post("/auth/change-password", { current_password, new_password });

export const logoutEverywhere = () => api.post("/auth/logout/all");

export const getMe = async () => (await api.get<Me>("/me")).data;

export const getMySessions = async () => (await api.get<Session[]>("/auth/sessions")).data;

export const revokeMySession = (id: string) => api.delete(`/auth/sessions/${id}`);
