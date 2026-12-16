export type UserStatus = "active" | "pending" | "suspended";

/** The Forge account that is signed in. */
export interface Me {
  id: string;
  email: string;
}

/** What anyone may know about a tenant. */
export interface PublicTenant {
  name: string;
  logo_url: string | null;
  home_url: string | null;
  login_url: string | null;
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
  logo_url: string | null;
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

/** Owners can do everything. Admins can't change the team or delete the tenant. */
export type TeamRole = "owner" | "admin";

export interface MyTenant {
  id: string;
  name: string | null;
  slug: string;
  logo_url: string | null;
  is_active: boolean;
  role: TeamRole;
}

export interface MyInvite {
  id: string;
  tenant_name: string;
  invited_by: string | null;
  role: TeamRole;
}

export interface MyTenants {
  tenants: MyTenant[];
  invites: MyInvite[];
}

export interface App {
  client_id: string;
  is_public: boolean;
  redirect_uris: string[];
  home_url: string | null;
  login_url: string | null;
  has_secret: boolean;
  secret_hint: string | null;
  secret_created_at: string | null;
}

export interface Member {
  user_id: string;
  email: string;
  role: TeamRole;
  created_at: string;
}

export interface Team {
  members: Member[];
  invites: { id: string; email: string; role: TeamRole; created_at: string }[];
}
