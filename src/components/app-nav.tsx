"use client";

import { ChartColumnIcon, KeyRoundIcon, LayoutDashboardIcon, ListIcon, LogOutIcon, SettingsIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/app/actions";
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
    <Link href="/" className="flex items-center gap-2 text-base font-bold text-primary">
      <KeyRoundIcon className="size-5" /> Thuê Tài Khoản
    </Link>
  );
  const logout = (className: string, label: React.ReactNode) => (
    <form action={logoutAction}>
      <button type="submit" className={className} aria-label="Đăng xuất">{label}</button>
    </form>
  );
  return (
    <>
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-1 border-r bg-card p-3 lg:flex">
        <div className="px-3 pt-3 pb-5">{brand}</div>
        {links.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={path === href ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
              path === href ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Icon className="size-5" /> {label}
          </Link>
        ))}
        <div className="mt-auto border-t px-3 pt-3">
          <p className="truncate text-sm font-semibold">{user.name}</p>
          <p className="text-xs text-muted-foreground">{user.role === "admin" ? "Quản trị viên" : "Nhân viên"}</p>
        </div>
        {logout(
          "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-muted",
          <><LogOutIcon className="size-5" /> Đăng xuất</>,
        )}
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between border-b bg-card px-4 pt-[env(safe-area-inset-top)] lg:hidden">
        <div className="py-3">{brand}</div>
        {logout("-mr-2 grid size-10 place-items-center rounded-lg text-muted-foreground", <LogOutIcon className="size-5" />)}
      </header>

      <nav aria-label="Điều hướng" className="fixed inset-x-0 bottom-0 z-30 flex border-t bg-card px-1 pt-1 pb-[calc(0.25rem+env(safe-area-inset-bottom))] lg:hidden">
        {links.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={path === href ? "page" : undefined}
            className={cn(
              "flex flex-1 flex-col items-center gap-0.5 rounded-lg py-1.5 text-xs font-medium",
              path === href ? "bg-accent text-accent-foreground" : "text-muted-foreground",
            )}
          >
            <Icon className="size-5" /> {label}
          </Link>
        ))}
      </nav>
    </>
  );
}
