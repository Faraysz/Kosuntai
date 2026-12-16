"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  LayoutDashboard,
  Users,
  Receipt,
  BarChart3,
  Plus,
  LogOut,
  Menu,
  X,
  UserCog,
  ChevronUp,
  ChevronRight,
  Building2,
} from "lucide-react";
import { cn, getInitials } from "@/lib/utils";
import { BrandLogo } from "@/components/brand-logo";
import { Button } from "@/components/ui/button";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  matchExact?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Ringkasan", icon: LayoutDashboard, matchExact: true },
  { href: "/penghuni", label: "Penghuni", icon: Users },
  { href: "/pembayaran", label: "Pembayaran", icon: Receipt },
  { href: "/laporan", label: "Laporan", icon: BarChart3 },
];

function getPageHeaderMeta(pathname: string): {
  section: string;
  title: string;
} {
  if (pathname === "/") {
    return { section: "Dashboard", title: "Ringkasan" };
  }
  if (pathname === "/penghuni") {
    return { section: "Menu", title: "Manajemen Penghuni" };
  }
  if (pathname.startsWith("/penghuni/")) {
    return { section: "Penghuni", title: "Detail Penghuni" };
  }
  if (pathname === "/pembayaran") {
    return { section: "Menu", title: "Riwayat & Tagihan Pembayaran" };
  }
  if (pathname === "/pembayaran/baru") {
    return { section: "Pembayaran", title: "Catat Pembayaran Baru" };
  }
  if (pathname.startsWith("/pembayaran/") && pathname.endsWith("/nota")) {
    return { section: "Pembayaran", title: "Cetak Nota" };
  }
  if (pathname.startsWith("/tagihan/")) {
    return { section: "Tagihan", title: "Invoice Tagihan" };
  }
  if (pathname === "/laporan") {
    return { section: "Menu", title: "Laporan Keuangan" };
  }
  if (pathname === "/profil") {
    return { section: "Akun", title: "Profil Admin" };
  }
  return { section: "Dashboard", title: "Kosuntai" };
}

interface DashboardShellProps {
  user: {
    name?: string | null;
    email?: string | null;
    kosName?: string | null;
  };
  children: React.ReactNode;
}

function SidebarUserMenu({
  user,
  onNavigate,
}: {
  user: DashboardShellProps["user"];
  onNavigate: () => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative border-t border-slate-200 p-4">
      {open ? (
        <div
          role="menu"
          aria-label="Menu akun"
          className="absolute bottom-full left-4 right-4 z-40 mb-2 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"
        >
          <Link
            href="/profil"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onNavigate();
            }}
            className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <UserCog className="h-4 w-4 text-slate-500" />
            <span>Edit Profil</span>
          </Link>
          <div className="my-1 border-t border-slate-100" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              signOut({ callbackUrl: "/login" });
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>Keluar</span>
          </button>
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        className={cn(
          "flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors cursor-pointer",
          open ? "bg-slate-100" : "hover:bg-slate-50"
        )}
      >
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-indigo-100 bg-indigo-50 text-xs font-semibold text-indigo-700">
          {getInitials(user.name || "Owner")}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium text-slate-900">
            {user.name || "Pemilik Kos"}
          </p>
          <p className="truncate text-[11px] text-slate-500">{user.email}</p>
        </div>
        <ChevronUp
          className={cn(
            "h-4 w-4 shrink-0 text-slate-400 transition-colors",
            open ? "text-slate-700" : ""
          )}
        />
      </button>
    </div>
  );
}

export function DashboardShell({ user, children }: DashboardShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const headerMeta = getPageHeaderMeta(pathname);

  const isActive = (item: NavItem) => {
    if (item.matchExact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white">
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 px-4">
          <Link href="/" onClick={() => setMobileOpen(false)}>
            <BrandLogo showSubtext kosName={user.kosName} />
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
            aria-label="Tutup menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-4">
          <Button asChild className="w-full justify-start" size="sm">
            <Link href="/pembayaran/baru" onClick={() => setMobileOpen(false)}>
              <Plus className="h-4 w-4" />
              Catat Pembayaran
            </Link>
          </Button>

          <nav className="space-y-1" aria-label="Menu utama">
            <p className="px-2.5 pb-1 text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Menu
            </p>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-slate-100 text-slate-900"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      active ? "text-indigo-600" : "text-slate-400"
                    )}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      <SidebarUserMenu user={user} onNavigate={() => setMobileOpen(false)} />
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-60 lg:border-r lg:border-slate-200 lg:bg-white print:hidden">
        {sidebarContent}
      </aside>

      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm lg:hidden print:hidden">
        <Link href="/">
          <BrandLogo showSubtext kosName={user.kosName} />
        </Link>
        <div className="flex items-center gap-2">
          <Button asChild size="sm">
            <Link href="/pembayaran/baru">
              <Plus className="h-3.5 w-3.5" />
              Catat
            </Link>
          </Button>
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
            aria-label="Buka menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-64 border-r border-slate-200 bg-white shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      {/* Content Area */}
      <div className="min-w-0 flex w-full flex-1 flex-col lg:pl-60 print:pl-0">
        {/* Desktop Top Header */}
        <header className="sticky top-0 z-20 hidden h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-white/95 px-8 backdrop-blur-sm lg:flex print:hidden">
          <div className="flex min-w-0 items-center gap-2 text-xs">
            <span className="truncate font-medium text-slate-500">
              {headerMeta.section}
            </span>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-300" />
            <span className="truncate font-semibold text-slate-900">
              {headerMeta.title}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700">
              <Building2 className="h-3.5 w-3.5 text-indigo-600" />
              <span className="max-w-[180px] truncate">
                {user.kosName || "Kosuntai"}
              </span>
            </div>
            <Link
              href="/profil"
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900"
              title="Edit Profil Admin"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-50 text-[11px] font-semibold text-indigo-700">
                {getInitials(user.name || "Owner")}
              </span>
              <span className="max-w-[140px] truncate">
                {user.name || "Pemilik Kos"}
              </span>
            </Link>
          </div>
        </header>

        {/* Main Content */}
        <main className="min-w-0 flex-1">
          <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8 print:max-w-none print:p-0">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
