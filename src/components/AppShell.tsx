import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Dialog as Radix, DropdownMenu } from "radix-ui";
import clsx from "clsx";
import { Check, ChevronsUpDown, LayoutGrid, Menu, Search, Settings, UserRound, Users } from "lucide-react";
import type { Me } from "../api/types";
import { setTheme, useTheme, type Theme } from "../lib/theme";
import { CommandMenu } from "./CommandMenu";
import { Logo } from "./Logo";
import { Button } from "./ui/Button";

const ADMIN_LINKS = [
  { to: "/", label: "Overview", icon: LayoutGrid },
  { to: "/users", label: "Users", icon: Users },
  { to: "/settings", label: "Settings", icon: Settings },
];
const ACCOUNT_LINK = { to: "/account", label: "Your account", icon: UserRound };

const isMac = /Mac|iPhone|iPad/.test(navigator.userAgent);

export function AppShell({ me }: { me: Me }) {
  const [commandOpen, setCommandOpen] = useState(false);
  const { pathname } = useLocation();
  // Remembering the page it was opened on closes the drawer after any navigation.
  const [drawerPage, setDrawerPage] = useState<string | null>(null);
  const drawerOpen = drawerPage === pathname;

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
    setDrawerPage(null);
    setCommandOpen(true);
  };

  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 border-r border-line bg-panel md:block">
        <Sidebar me={me} onSearch={openCommand} />
      </aside>

      <div className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-line bg-canvas px-2 md:hidden">
        <Button variant="ghost" icon aria-label="Open menu" onClick={() => setDrawerPage(pathname)}>
          <Menu className="size-5" aria-hidden />
        </Button>
        <span className="min-w-0 flex-1 truncate font-semibold">{me.tenant.name ?? me.tenant.slug}</span>
        <Button variant="ghost" icon aria-label="Search" onClick={openCommand}>
          <Search className="size-[18px]" aria-hidden />
        </Button>
      </div>

      <Radix.Root open={drawerOpen} onOpenChange={(open) => setDrawerPage(open ? pathname : null)}>
        <Radix.Portal>
          <Radix.Overlay className="fixed inset-0 z-40 animate-fade-in bg-black/40 md:hidden" />
          <Radix.Content
            aria-describedby={undefined}
            className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] animate-slide-in bg-panel shadow-overlay focus:outline-none md:hidden"
          >
            <Radix.Title className="sr-only">Menu</Radix.Title>
            <Sidebar me={me} onSearch={openCommand} />
          </Radix.Content>
        </Radix.Portal>
      </Radix.Root>

      <div className="min-w-0 flex-1">
        <Outlet />
      </div>

      <CommandMenu me={me} open={commandOpen} onOpenChange={setCommandOpen} />
    </div>
  );
}

function Sidebar({ me, onSearch }: { me: Me; onSearch: () => void }) {
  const links = me.role === "admin" ? [...ADMIN_LINKS, ACCOUNT_LINK] : [ACCOUNT_LINK];
  return (
    <div className="flex h-full flex-col p-3">
      <div className="flex items-center gap-2.5 px-2 pb-4 pt-1.5">
        <Logo className="size-7" />
        <div className="min-w-0">
          <div className="truncate font-semibold leading-4">{me.tenant.name ?? me.tenant.slug}</div>
          <div className="truncate text-xs text-ink-3">{me.tenant.slug}</div>
        </div>
      </div>

      <button
        type="button"
        onClick={onSearch}
        className="mb-3 flex h-9 items-center gap-2 rounded-md border border-line bg-raised px-2 text-ink-3 transition-colors hover:border-line-strong hover:text-ink-2 md:h-8"
      >
        <Search className="size-3.5" aria-hidden />
        <span className="flex-1 text-left">Search</span>
        <kbd className="font-sans text-xs">{isMac ? "⌘K" : "Ctrl K"}</kbd>
      </button>

      <nav className="flex flex-col gap-0.5" aria-label="Main">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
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

      <div className="mt-auto">
        <UserMenu me={me} />
      </div>
    </div>
  );
}

const THEMES: { value: Theme; label: string }[] = [
  { value: "system", label: "Match system" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

const menuItem =
  "flex h-8 cursor-default select-none items-center justify-between rounded-md px-2 outline-none data-[highlighted]:bg-hover";

function UserMenu({ me }: { me: Me }) {
  const theme = useTheme();
  const navigate = useNavigate();
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger className="flex w-full items-center gap-2 rounded-md p-2 text-left transition-colors hover:bg-hover data-[state=open]:bg-hover">
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium leading-4">{me.email}</span>
          <span className="block text-xs capitalize text-ink-3">{me.role ?? "No role"}</span>
        </span>
        <ChevronsUpDown className="size-3.5 shrink-0 text-ink-3" aria-hidden />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          side="top"
          align="start"
          sideOffset={6}
          className="z-50 w-[var(--radix-dropdown-menu-trigger-width)] animate-pop-in rounded-lg bg-raised p-1 shadow-overlay"
        >
          <DropdownMenu.Label className="px-2 pb-1 pt-1.5 text-xs text-ink-3">Theme</DropdownMenu.Label>
          <DropdownMenu.RadioGroup value={theme} onValueChange={(value) => setTheme(value as Theme)}>
            {THEMES.map(({ value, label }) => (
              <DropdownMenu.RadioItem key={value} value={value} className={menuItem}>
                {label}
                <DropdownMenu.ItemIndicator>
                  <Check className="size-3.5" aria-hidden />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
          <DropdownMenu.Separator className="-mx-1 my-1 h-px bg-line" />
          <DropdownMenu.Item className={menuItem} onSelect={() => navigate("/logout")}>
            Sign out
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
