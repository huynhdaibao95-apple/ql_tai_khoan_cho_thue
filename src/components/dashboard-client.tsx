"use client";

import { AlertCircleIcon, CalendarClockIcon, ClockIcon } from "lucide-react";
import { useEffect, useState } from "react";
import useSWR from "swr";
import { AccountList } from "@/components/accounts/account-list";
import { AddAccount } from "@/components/accounts/add-account";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { fmtDate } from "@/lib/date";
import { money } from "@/lib/format";
import type { Account, CustomerSuggestion } from "@/lib/types";
import { cn } from "@/lib/utils";

type TabKey = "expired" | "week" | "month8";

type Stats = { expired: number; week: number; month8: number; active: number; value: number };
type ListData = { rows: Account[]; total: number; page: number; pages: number };

const fetcher = (url: string) => fetch(url).then((r) => {
  if (!r.ok) throw new Error("Fetch failed");
  return r.json() as Promise<{ stats: Stats; list: ListData }>;
});

export function DashboardClient({
  initialStats,
  initialList,
  initialTab,
  initialPage,
  services,
  customers,
  today,
}: {
  initialStats: Stats;
  initialList: ListData;
  initialTab: TabKey;
  initialPage: number;
  services: string[];
  customers: CustomerSuggestion[];
  today: string;
}) {
  const [tab, setTab] = useState<TabKey>(initialTab);
  const [page, setPage] = useState(initialPage);

  const key = `/api/accounts?filter=${tab}&page=${page}&per=10`;
  const isInitial = tab === initialTab && page === initialPage;

  const { data, isValidating, mutate } = useSWR(key, fetcher, {
    fallbackData: isInitial ? { stats: initialStats, list: initialList } : undefined,
    keepPreviousData: true,
    revalidateOnFocus: false,
  });

  // Sync when server actions trigger Next.js RSC refresh
  useEffect(() => {
    if (isInitial) {
      mutate({ stats: initialStats, list: initialList }, false);
    } else {
      mutate();
    }
  }, [initialStats, initialList, isInitial, mutate]);

  const stats = data?.stats ?? initialStats;
  const list = data?.list ?? initialList;

  const switchTab = (nextTab: TabKey) => {
    setTab(nextTab);
    setPage(1);
    window.history.replaceState(null, "", `/?tab=${nextTab}`);
  };

  const switchPage = (nextPage: number) => {
    setPage(nextPage);
    window.history.replaceState(null, "", `/?tab=${tab}&page=${nextPage}`);
  };

  const cards = [
    {
      key: "expired" as const,
      label: "Đã quá hạn",
      color: "text-destructive",
      iconBox: "bg-danger-soft text-destructive",
      activeRing: "border-destructive ring-1 ring-destructive/30",
      icon: AlertCircleIcon,
    },
    {
      key: "week" as const,
      label: "Trong 7 ngày",
      color: "text-warning",
      iconBox: "bg-warning-soft text-warning",
      activeRing: "border-warning ring-1 ring-warning/30",
      icon: ClockIcon,
    },
    {
      key: "month8" as const,
      label: "Từ 8 đến 30 ngày",
      color: "text-primary",
      iconBox: "bg-accent text-primary",
      activeRing: "border-primary ring-1 ring-primary/30",
      icon: CalendarClockIcon,
    },
  ];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-lexend text-xl font-bold tracking-tight text-foreground">Tổng quan</h1>
          <p className="text-sm text-muted-foreground">
            {fmtDate(today)} · <span className="font-lexend font-semibold text-foreground tabular-nums">{stats.active}</span> đang cho thuê
            {stats.value > 0 ? (
              <> · tổng giá trị <span className="font-lexend font-semibold text-foreground tabular-nums">{money(stats.value)}</span></>
            ) : null}
          </p>
        </div>
        <AddAccount services={services} customers={customers} today={today} />
      </div>

      <nav aria-label="Nhóm hết hạn" className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          const active = tab === c.key;
          return (
            <button
              key={c.key}
              type="button"
              onClick={() => switchTab(c.key)}
              aria-current={active ? "true" : undefined}
              className="text-start outline-none"
            >
              <Card
                className={cn(
                  "flex items-center justify-between gap-3 p-4 transition-colors lg:p-5",
                  active ? c.activeRing : "hover:bg-muted/30",
                )}
              >
                <div className="grid gap-1">
                  <span className="text-xs font-medium text-muted-foreground">{c.label}</span>
                  <span className={cn("font-lexend text-2xl font-bold tabular-nums", c.color)}>{stats[c.key]}</span>
                </div>
                <div className={cn("grid size-11 shrink-0 place-items-center rounded-xl", c.iconBox)}>
                  <Icon className="size-5" />
                </div>
              </Card>
            </button>
          );
        })}
      </nav>

      <div className={cn("transition-opacity", isValidating && "opacity-75")}>
        <AccountList rows={list.rows} services={services} customers={customers} today={today} empty="Không có tài khoản nào trong nhóm này." />
      </div>

      {list.pages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
          <span>Trang {list.page} / {list.pages} ({list.total} mục)</span>
          <div className="flex gap-2">
            {list.page > 1 && (
              <Button variant="outline" size="sm" onClick={() => switchPage(list.page - 1)}>
                Trước
              </Button>
            )}
            {list.page < list.pages && (
              <Button variant="outline" size="sm" onClick={() => switchPage(list.page + 1)}>
                Sau
              </Button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
