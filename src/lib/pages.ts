import { AppWindow, LayoutGrid, Settings, UserCog, Users } from "lucide-react";

/** The pages of a tenant, under /t/:tenant. */
export const TENANT_PAGES = [
  { path: "", label: "Overview", icon: LayoutGrid },
  { path: "/users", label: "Users", icon: Users },
  { path: "/app", label: "App", icon: AppWindow },
  { path: "/team", label: "Team", icon: UserCog },
  { path: "/settings", label: "Settings", icon: Settings },
];
