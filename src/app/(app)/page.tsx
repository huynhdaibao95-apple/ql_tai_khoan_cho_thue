import { AlertCircleIcon, CalendarClockIcon, ClockIcon } from "lucide-react";
import Link from "next/link";
import { AccountList } from "@/components/accounts/account-list";
import { AddAccount } from "@/components/accounts/add-account";
import { Pager } from "@/components/pager";
import { Card } from "@/components/ui/card";
import { fmtDate, todayStr } from "@/lib/date";
import { money, splitList } from "@/lib/format";
import { accountStats, listAccounts, listCustomers, usedServices } from "@/lib/server/accounts";
import { requireUser } from "@/lib/server/auth";
import { getConfig } from "@/lib/server/config";
import { getDb } from "@/lib/server/db";
import { cn } from "@/lib/utils";

const TABS = ["expired", "week", "month8"] as const;

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ tab?: string; page?: string }> }) {
  await requireUser();
  const sp = await searchParams;
  const db = getDb();
  const [stats, cfg, used, customers] = await Promise.all([accountStats(db), getConfig(db), usedServices(db), listCustomers(db)]);
  const tab = TABS.find((t) => t === sp.tab) ?? TABS.find((t) => stats[t] > 0) ?? "expired";
  const list = await listAccounts(db, { filter: tab, page: Number(sp.page) || 1, per: 10 });
  const services = [...new Set([...splitList(cfg.services), ...used])];
  const today = todayStr();

  const cards = [
    {
      key: "expired",
      label: "Đã quá hạn",
      color: "text-destructive",
      iconBox: "bg-danger-soft text-destructive",
      activeRing: "border-destructive ring-1 ring-destructive/30",
      icon: AlertCircleIcon,
    },
    {
      key: "week",
      label: "Trong 7 ngày",
      color: "text-warning",
      iconBox: "bg-warning-soft text-warning",
      activeRing: "border-warning ring-1 ring-warning/30",
      icon: ClockIcon,
    },
    {
      key: "month8",
      label: "Từ 8 đến 30 ngày",
      color: "text-primary",
      iconBox: "bg-accent text-primary",
      activeRing: "border-primary ring-1 ring-primary/30",
      icon: CalendarClockIcon,
    },
  ] as const;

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
            <Link key={c.key} href={`/?tab=${c.key}`} scroll={false} aria-current={active ? "true" : undefined}>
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
            </Link>
          );
        })}
      </nav>

      <AccountList rows={list.rows} services={services} customers={customers} today={today} empty="Không có tài khoản nào trong nhóm này." />
      <Pager page={list.page} pages={list.pages} total={list.total} href={(p) => `/?tab=${tab}&page=${p}`} />
    </>
  );
}
