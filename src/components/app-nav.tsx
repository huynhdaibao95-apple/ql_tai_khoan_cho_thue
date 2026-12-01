"use client";

import { ChartColumnIcon, KeyRoundIcon, LayoutDashboardIcon, ListIcon, LogOutIcon, SettingsIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import type { SessionUser } from "@/lib/types";
import { cn } from "@/lib/utils";

const items = [
  { href: "/", label: "Tổng quan", icon: LayoutDashboardIcon, admin: false },
  { href: "/accounts", label: "Tài khoản", icon: ListIcon, admin: false },
  { href: "/revenue", label: "Doanh thu", icon: ChartColumnIcon, admin: true },
  { href: "/settings", label: "Cài đặt", icon: SettingsIcon, admin: false },
];

export function AppNav({ user }: { user: SessionUser }) {
  const path = usePathname();
  const links = items.filter((i) => !i.admin || user.role === "admin");

  const brand = (
    <Link href="/" className="flex items-center gap-2.5 font-lexend text-base font-bold text-foreground">
      <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
        <KeyRoundIcon className="size-4" />
      </span>
      <span>Thuê Tài Khoản</span>
    </Link>
  );

  const logout = (className: string, label: React.ReactNode) => (
    <form action={logoutAction}>
      <Button type="submit" variant="ghost" className={className} aria-label="Đăng xuất">
        {label}
      </Button>
    </form>
  );

  return (
    <>
      <aside className="sticky top-0 hidden h-dvh w-[260px] shrink-0 flex-col border-e border-border bg-card lg:flex">
        <div className="flex h-16 items-center border-b border-border px-5">{brand}</div>

        <div className="flex-1 overflow-y-auto px-3 py-4">
          <p className="mb-2 px-3 text-[11px] font-medium tracking-widest text-muted-foreground uppercase">
            Quản lý
          </p>
          <nav aria-label="Điều hướng chính" className="grid gap-1">
            {links.map(({ href, label, icon: Icon }) => {
              const active = path === href;
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-accent/70 text-primary before:absolute before:start-0 before:top-1/2 before:h-4/5 before:w-1 before:-translate-y-1/2 before:rounded-e-md before:bg-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <Icon className="size-4.5 shrink-0" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-border p-3">
          <div className="mb-2 flex items-center gap-2.5 rounded-md bg-muted/60 px-3 py-2">
            <div className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/10 font-lexend text-xs font-semibold text-primary">
              {user.name.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">{user.name}</p>
              <p className="text-xs text-muted-foreground">{user.role === "admin" ? "Quản trị viên" : "Nhân viên"}</p>
            </div>
          </div>
          {logout(
            "w-full justify-start gap-2.5 rounded-md px-3 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground",
            <><LogOutIcon className="size-4" /> Đăng xuất</>,
          )}
          <p className="mt-2 px-3 text-[11px] text-muted-foreground tabular-nums">
            v{process.env.NEXT_PUBLIC_APP_VERSION ?? "0.1.0"} · {process.env.NEXT_PUBLIC_BUILD_TIME ?? ""}
          </p>
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-card/90 px-4 pt-[env(safe-area-inset-top)] backdrop-blur-md lg:hidden">
        <div className="flex items-center gap-2">
          {brand}
          <span className="rounded bg-muted px-1.5 py-0.5 font-lexend text-[11px] font-medium text-muted-foreground tabular-nums">
            v{process.env.NEXT_PUBLIC_APP_VERSION ?? "0.1.0"}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <span className="hidden text-[11px] text-muted-foreground tabular-nums sm:inline">
            {process.env.NEXT_PUBLIC_BUILD_TIME ?? ""}
          </span>
          {logout("size-9 rounded-md p-0 text-muted-foreground", <LogOutIcon className="size-4.5" />)}
        </div>
      </header>

      <nav
        aria-label="Điều hướng"
        className="fixed inset-x-0 bottom-0 z-30 flex border-t border-border bg-card/95 px-1.5 pt-1.5 pb-[calc(0.35rem+env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden"
      >
        {links.map(({ href, label, icon: Icon }) => {
          const active = path === href;
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex flex-1 flex-col items-center gap-0.5 rounded-md py-1.5 text-xs font-medium transition-colors",
                active ? "bg-accent/70 text-primary" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-5" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
