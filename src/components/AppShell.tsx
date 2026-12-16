import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useMatch, useNavigate } from "react-router-dom";
import { Dialog as Radix, DropdownMenu } from "radix-ui";
import clsx from "clsx";
import { Check, ChevronsUpDown, Mail, Menu, Plus, Search } from "lucide-react";
import type { MyTenant } from "../api/types";
import { returnFocus } from "../lib/focus";
import { plural } from "../lib/format";
import { useMe, useMyTenants } from "../lib/hooks";
import { pickTenant } from "../lib/lastTenant";
import { TENANT_PAGES } from "../lib/pages";
import { setTheme, useTheme, type Theme } from "../lib/theme";
import { CommandMenu } from "./CommandMenu";
import { Logo } from "./Logo";
import { TenantLogo } from "./TenantLogo";
import { Button } from "./ui/Button";

const isMac = /Mac|iPhone|iPad/.test(navigator.userAgent);

/** The tenant in the address, or on pages without one, such as /account, the last one used. */
function useCurrentTenant(): MyTenant | undefined {
  const slug = useMatch("/t/:tenant/*")?.params.tenant;
  const tenants = useMyTenants().data?.tenants ?? [];
  return tenants.find((tenant) => tenant.slug === slug) ?? pickTenant(tenants);
}

export function AppShell() {
  const tenant = useCurrentTenant();
  const [commandOpen, setCommandOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Any navigation closes the drawer, including Back.
  const { key } = useLocation();
  const [lastKey, setLastKey] = useState(key);
  if (key !== lastKey) {
    setLastKey(key);
    setDrawerOpen(false);
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const openCommand = () => {
    setDrawerOpen(false);
    setCommandOpen(true);
  };

  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 border-r border-line bg-panel md:block">
        <Sidebar tenant={tenant} onSearch={openCommand} />
      </aside>

      <div className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-line bg-canvas px-2 md:hidden">
        <Button variant="ghost" icon aria-label="Open menu" onClick={() => setDrawerOpen(true)}>
          <Menu className="size-5" aria-hidden />
        </Button>
        <span className="min-w-0 flex-1 truncate font-semibold">{tenant ? (tenant.name ?? tenant.slug) : "Forge"}</span>
        <Button variant="ghost" icon aria-label="Search" onClick={openCommand}>
          <Search className="size-[18px]" aria-hidden />
        </Button>
      </div>

      <Radix.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
        <Radix.Portal>
          <Radix.Overlay className="fixed inset-0 z-40 animate-fade-in bg-black/40 md:hidden" />
          <Radix.Content
            aria-describedby={undefined}
            onCloseAutoFocus={returnFocus}
            className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] animate-slide-in bg-panel shadow-overlay focus:outline-none md:hidden"
          >
            <Radix.Title className="sr-only">Menu</Radix.Title>
            <Sidebar tenant={tenant} onSearch={openCommand} />
          </Radix.Content>
        </Radix.Portal>
      </Radix.Root>

      <div className="min-w-0 flex-1">
        <Outlet />
      </div>

      <CommandMenu tenant={tenant} open={commandOpen} onOpenChange={setCommandOpen} />
    </div>
  );
}

function Sidebar({ tenant, onSearch }: { tenant?: MyTenant; onSearch: () => void }) {
  return (
    <div className="flex h-full flex-col overflow-y-auto p-3">
      <TenantSwitcher current={tenant} />

      <button
        type="button"
        onClick={onSearch}
        className="mb-3 mt-2 flex h-9 shrink-0 items-center gap-2 rounded-md border border-line bg-raised px-2 text-ink-3 transition-colors hover:border-line-strong hover:text-ink-2 md:h-8"
      >
        <Search className="size-3.5" aria-hidden />
        <span className="flex-1 text-left">Search</span>
        <kbd className="font-sans text-xs">{isMac ? "⌘K" : "Ctrl K"}</kbd>
      </button>

      {tenant && (
        <nav className="flex flex-col gap-0.5" aria-label="Main">
          {TENANT_PAGES.map(({ path, label, icon: Icon }) => (
            <NavLink
              key={path}
              to={`/t/${tenant.slug}${path}`}
              end={path === ""}
              className={({ isActive }) =>
                clsx(
                  "flex h-9 items-center gap-2.5 rounded-md px-2 transition-colors md:h-8",
                  isActive ? "bg-hover font-medium text-ink" : "text-ink-2 hover:bg-hover hover:text-ink",
                )
              }
            >
              <Icon className="size-4" strokeWidth={1.75} aria-hidden />
              {label}
            </NavLink>
          ))}
        </nav>
      )}

      <div className="mt-auto pt-3">
        <AccountMenu />
      </div>
    </div>
  );
}

const menuTrigger =
  "flex w-full items-center gap-2.5 rounded-md p-2 text-left transition-colors hover:bg-hover data-[state=open]:bg-hover";
const menuContent =
  "z-50 max-h-[var(--radix-dropdown-menu-content-available-height)] w-[var(--radix-dropdown-menu-trigger-width)] animate-pop-in overflow-y-auto rounded-lg bg-raised p-1 shadow-overlay";
const menuItem =
  "flex h-8 cursor-default select-none items-center gap-2 rounded-md px-2 outline-none data-[highlighted]:bg-hover";
const separator = <DropdownMenu.Separator className="-mx-1 my-1 h-px bg-line" />;

function TenantSwitcher({ current }: { current?: MyTenant }) {
  const navigate = useNavigate();
  const { tenants = [], invites = [] } = useMyTenants().data ?? {};
  const name = current ? (current.name ?? current.slug) : "Forge";
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className={menuTrigger}>
        {current ? <TenantLogo name={name} url={current.logo_url} className="size-7 text-ui" /> : <Logo className="size-7" />}
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold leading-4">{name}</span>
          <span className="block truncate text-xs text-ink-3">{current?.slug ?? "No tenant yet"}</span>
        </span>
        {invites.length > 0 && (
          <span className="size-2 shrink-0 rounded-full bg-accent">
            <span className="sr-only">{plural(invites.length, "invitation")}</span>
          </span>
        )}
        <ChevronsUpDown className="size-3.5 shrink-0 text-ink-3" aria-hidden />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="start" sideOffset={4} className={menuContent}>
          {tenants.length > 0 && (
            <>
              <DropdownMenu.Label className="px-2 pb-1 pt-1.5 text-xs text-ink-3">Tenants</DropdownMenu.Label>
              <DropdownMenu.RadioGroup value={current?.slug} onValueChange={(slug) => navigate(`/t/${slug}`)}>
                {tenants.map((tenant) => (
                  <DropdownMenu.RadioItem key={tenant.id} value={tenant.slug} className={menuItem}>
                    <TenantLogo name={tenant.name ?? tenant.slug} url={tenant.logo_url} className="size-5 rounded text-xs" />
                    <span className="min-w-0 flex-1 truncate">{tenant.name ?? tenant.slug}</span>
                    <DropdownMenu.ItemIndicator>
                      <Check className="size-3.5" aria-hidden />
                    </DropdownMenu.ItemIndicator>
                  </DropdownMenu.RadioItem>
                ))}
              </DropdownMenu.RadioGroup>
              {separator}
            </>
          )}
          {invites.length > 0 && (
            <DropdownMenu.Item className={menuItem} onSelect={() => navigate("/")}>
              <Mail className="size-4 text-ink-2" strokeWidth={1.75} aria-hidden />
              {plural(invites.length, "invitation")}
            </DropdownMenu.Item>
          )}
          <DropdownMenu.Item className={menuItem} onSelect={() => navigate("/new")}>
            <Plus className="size-4 text-ink-2" strokeWidth={1.75} aria-hidden />
            New tenant
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

const THEMES: { value: Theme; label: string }[] = [
  { value: "system", label: "Match system" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

function AccountMenu() {
  const { data: me } = useMe();
  const theme = useTheme();
  const navigate = useNavigate();
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className={menuTrigger}>
        <span className="min-w-0 flex-1 truncate">{me?.email}</span>
        <ChevronsUpDown className="size-3.5 shrink-0 text-ink-3" aria-hidden />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content side="top" align="start" sideOffset={6} className={menuContent}>
          <DropdownMenu.Item className={menuItem} onSelect={() => navigate("/account")}>
            Your account
          </DropdownMenu.Item>
          {separator}
          <DropdownMenu.Label className="px-2 pb-1 pt-1.5 text-xs text-ink-3">Theme</DropdownMenu.Label>
          <DropdownMenu.RadioGroup value={theme} onValueChange={(value) => setTheme(value as Theme)}>
            {THEMES.map(({ value, label }) => (
              <DropdownMenu.RadioItem key={value} value={value} className={`${menuItem} justify-between`}>
                {label}
                <DropdownMenu.ItemIndicator>
                  <Check className="size-3.5" aria-hidden />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
          {separator}
          <DropdownMenu.Item className={menuItem} onSelect={() => navigate("/logout")}>
            Sign out
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
