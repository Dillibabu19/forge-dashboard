export type UserStatus = "active" | "pending" | "suspended";

export interface Me {
  id: string;
  email: string;
  role: string | null;
  tenant: { name: string | null; slug: string };
}

export interface User {
  id: string;
  email: string | null;
  role_id: string | null;
  role: string | null;
  status: UserStatus;
  email_verified_at: string | null;
  last_active_at: string | null;
  created_at: string;
}

export interface UserCounts {
  total: number;
  active: number;
  pending: number;
  suspended: number;
}

export interface UserList {
  items: User[];
  total: number;
  counts: UserCounts;
}

export interface Role {
  id: string;
  name: string;
}

export interface Session {
  id: string;
  ip_address: string;
  user_agent: string | null;
  last_active_at: string;
  is_current: boolean;
}

export interface Tenant {
  id: string;
  name: string | null;
  slug: string;
  has_api_key: boolean;
  api_key_hint: string | null;
  api_key_created_at: string | null;
}

export interface Overview {
  counts: UserCounts;
  active_sessions: number;
  signups: { date: string; count: number }[];
  signups_total: number;
  signups_previous: number;
}
