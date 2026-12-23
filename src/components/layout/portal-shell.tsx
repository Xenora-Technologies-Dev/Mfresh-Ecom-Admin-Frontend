"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FolderTree,
  Package,
  Truck,
  Users,
  ImageIcon,
  Globe,
  Settings,
  Database,
  PanelTop,
  Home,
  ChevronLeft,
  Menu,
  X,
  ShoppingBag,
  LogOut,
  Store,
  BarChart3,
  Palette,
  CircleHelp,
  Quote,
  UserPlus,
  ClipboardList,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { UserButton } from "@clerk/nextjs";
import { cn } from "@/lib/utils";
import type { PortalRole } from "@/lib/auth/roles";
import { usePortalUser } from "@/hooks/use-portal-user";
import { leadsApi, ordersApi, WAITING } from "@/lib/api";
import { getMessagesSeenAt } from "@/lib/messages";
import { STOREFRONT_URL } from "@/lib/site-urls";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  /** Other addresses that belong to this item */
  also?: string[];
};

const navGroups: { title?: string; items: NavItem[] }[] = [
  { items: [{ href: "/", label: "Dashboard", icon: LayoutDashboard }] },
  {
    title: "Sales",
    items: [
      { href: "/orders", label: "Enquiries", icon: ClipboardList, also: ["/messages"] },
      { href: "/customers", label: "Customers", icon: Users },
    ],
  },
  {
    title: "Catalogue",
    items: [
      { href: "/products", label: "Products", icon: Package },
      { href: "/categories", label: "Categories", icon: FolderTree },
      { href: "/product-images", label: "Product images", icon: ImageIcon },
      { href: "/countries", label: "Countries", icon: Globe },
      { href: "/suppliers", label: "Suppliers", icon: Truck },
    ],
  },
  {
    title: "Website",
    items: [
      { href: "/homepage-sections", label: "Homepage", icon: Home },
      { href: "/banners", label: "Banners", icon: PanelTop },
      { href: "/faqs", label: "FAQs", icon: CircleHelp },
      { href: "/testimonials", label: "Testimonials", icon: Quote },
      { href: "/theme", label: "Theme & branding", icon: Palette },
    ],
  },
  {
    title: "System",
    items: [
      { href: "/settings", label: "Settings", icon: Settings },
      { href: "/users", label: "Users", icon: UserPlus },
      { href: "/backup", label: "Backup & restore", icon: Database },
    ],
  },
];

const under = (pathname: string, href: string) =>
  href === "/"
    ? pathname === "/"
    : pathname === href || pathname.startsWith(`${href}/`);

const isActive = (pathname: string, item: NavItem) =>
  [item.href, ...(item.also ?? [])].some((href) => under(pathname, href));

const roleLabels: Record<PortalRole, string> = {
  admin: "Operations",
  buyer: "Buyer",
  seller: "Seller",
};

const roleBadgeColors: Record<PortalRole, string> = {
  admin: "bg-violet-500/20 text-violet-200",
  buyer: "bg-sky-500/20 text-sky-200",
  seller: "bg-emerald-500/20 text-emerald-200",
};

function PortalSidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [seenAt, setSeenAt] = useState<string | null>(null);
  const { user, logout } = usePortalUser();

  useEffect(() => {
    setSeenAt(getMessagesSeenAt());
  }, [pathname]);

  const { data: unreadData } = useQuery({
    queryKey: ["messages-unread", seenAt],
    queryFn: () => leadsApi.unreadCount(seenAt ?? undefined),
    enabled: user?.role === "admin",
    refetchInterval: 30_000,
  });

  const { data: waitingData } = useQuery({
    queryKey: ["orders", "waiting-count"],
    queryFn: () =>
      ordersApi.list({ kind: "BUYER_ORDER", status: WAITING, limit: 1 }),
    enabled: user?.role === "admin",
    refetchInterval: 30_000,
  });

  const waiting = waitingData?.meta.total ?? 0;
  const unread = pathname.startsWith("/messages") ? 0 : (unreadData?.count ?? 0);
  const badge = waiting + unread;

  if (!user) return null;

  return (
    <>
      <button
        type="button"
        className={cn(
          "fixed top-4 z-50 rounded-lg bg-sidebar p-2 text-white lg:hidden",
          open ? "left-52" : "left-4",
        )}
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-sidebar text-white transition-transform lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-16 items-center gap-3 border-b border-white/10 px-5">
          <div className="rounded-lg bg-white p-1.5">
            <Image src="/logo.png" alt="MFresh" width={100} height={32} className="h-8 w-auto" />
          </div>
        </div>

        <div className="border-b border-white/10 px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-white/50">
            MFresh Portal
          </p>
          <div className="mt-2 flex items-center gap-2">
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                roleBadgeColors[user.role],
              )}
            >
              {roleLabels[user.role]}
            </span>
          </div>
          <p className="mt-2 truncate text-sm font-medium text-white">{user.name}</p>
          <p className="truncate text-xs text-white/50">{user.email}</p>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
          {user.role === "admin" &&
            navGroups.map((group, i) => (
              <div key={group.title ?? i} className={i > 0 ? "pt-4" : undefined}>
                {group.title && (
                  <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-white/50">
                    {group.title}
                  </p>
                )}
                {group.items.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={isActive(pathname, item) ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                      isActive(pathname, item)
                        ? "bg-white/15 text-white"
                        : "text-white/75 hover:bg-sidebar-hover hover:text-white",
                    )}
                  >
                    <item.icon className="h-4 w-4 shrink-0" />
                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                    {item.href === "/orders" && badge > 0 && (
                      <span
                        title={`${waiting} waiting for a reply, ${unread} new messages`}
                        className="ml-auto flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-red-600 px-1.5 text-[11px] font-bold leading-none text-white"
                      >
                        {badge > 99 ? "99+" : badge}
                      </span>
                    )}
                  </Link>
                ))}
              </div>
            ))}
        </nav>

        <div className="space-y-1 border-t border-white/10 p-4">
          <Link
            href={STOREFRONT_URL}
            target="_blank"
            className="flex items-center gap-2 rounded-lg px-2 py-2 text-xs text-white/60 transition-colors hover:bg-white/5 hover:text-white"
          >
            <ChevronLeft className="h-3 w-3" />
            View Storefront
          </Link>
          <button
            type="button"
            onClick={() => {
              void logout();
            }}
            className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-xs text-white/60 transition-colors hover:bg-white/5 hover:text-white"
          >
            <LogOut className="h-3 w-3" />
            Sign Out
          </button>
        </div>
      </aside>

      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}
    </>
  );
}

function getHeaderTitle(pathname: string): string {
  const item = navGroups
    .flatMap((group) => group.items)
    .find((entry) => isActive(pathname, entry));
  return item?.label ?? "MFresh Portal";
}

export function PortalShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user } = usePortalUser();

  if (
    pathname.startsWith("/login") ||
    pathname.startsWith("/sign-up") ||
    pathname.startsWith("/accept-invite") ||
    pathname.startsWith("/tasks") ||
    pathname.startsWith("/onboarding")
  ) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-background">
      <PortalSidebar />
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-border bg-white/95 backdrop-blur-md">
          <div className="flex h-16 items-center justify-between px-6 lg:px-8">
            <h1 className="text-lg font-semibold text-foreground lg:ml-0 ml-12">
              {user ? getHeaderTitle(pathname) : "MFresh Portal"}
            </h1>
            {user && (
              <div className="flex items-center gap-3">
                {user.role === "buyer" && (
                  <span className="hidden items-center gap-1.5 text-xs text-muted sm:flex">
                    <ShoppingBag className="h-3.5 w-3.5" />
                    Procurement workspace
                  </span>
                )}
                {user.role === "seller" && (
                  <span className="hidden items-center gap-1.5 text-xs text-muted sm:flex">
                    <Store className="h-3.5 w-3.5" />
                    Supplier workspace
                  </span>
                )}
                {user.role === "admin" && (
                  <span className="hidden items-center gap-1.5 text-xs text-muted sm:flex">
                    <BarChart3 className="h-3.5 w-3.5" />
                    Marketplace operations
                  </span>
                )}
                <span
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-medium capitalize",
                    user.role === "admin" && "bg-violet-100 text-violet-700",
                    user.role === "buyer" && "bg-sky-100 text-sky-700",
                    user.role === "seller" && "bg-emerald-100 text-emerald-700",
                  )}
                >
                  {user.role}
                </span>
                <UserButton
                  appearance={{
                    elements: {
                      avatarBox: "h-8 w-8",
                    },
                  }}
                />
              </div>
            )}
          </div>
        </header>
        <main className="container-admin">{children}</main>
      </div>
    </div>
  );
}

export { PortalSidebar as AdminSidebar, PortalShell as AdminShell };
