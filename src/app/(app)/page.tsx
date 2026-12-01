import { AlertCircleIcon, CalendarClockIcon, ClockIcon } from "lucide-react";
import Link from "next/link";
import { AccountList } from "@/components/accounts/account-list";
import { AddAccount } from "@/components/accounts/add-account";
import { Pager } from "@/components/pager";
import { fmtDate, todayStr } from "@/lib/date";
import { money, splitList } from "@/lib/format";
import { accountStats, listAccounts, usedServices } from "@/lib/server/accounts";
import { requireUser } from "@/lib/server/auth";
import { getConfig } from "@/lib/server/config";
import { getDb } from "@/lib/server/db";
import { cn } from "@/lib/utils";

const TABS = ["expired", "week", "month8"] as const;

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ tab?: string; page?: string }> }) {
  await requireUser();
  const sp = await searchParams;
  const db = getDb();
  const [stats, cfg, used] = await Promise.all([accountStats(db), getConfig(db), usedServices(db)]);
  const tab = TABS.find((t) => t === sp.tab) ?? TABS.find((t) => stats[t] > 0) ?? "expired";
  const list = await listAccounts(db, { filter: tab, page: Number(sp.page) || 1, per: 10 });
  const services = [...new Set([...splitList(cfg.services), ...used])];
  const today = todayStr();

  const cards = [
    { key: "expired", label: "Đã quá hạn", color: "text-destructive", bg: "bg-danger-soft/50 border-destructive/20", icon: AlertCircleIcon },
    { key: "week", label: "Trong 7 ngày", color: "text-warning", bg: "bg-warning-soft/50 border-warning/20", icon: ClockIcon },
    { key: "month8", label: "Từ 8 đến 30 ngày", color: "text-primary", bg: "bg-accent/60 border-primary/20", icon: CalendarClockIcon },
  ] as const;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Tổng quan</h1>
          <p className="text-sm text-muted-foreground">
            {fmtDate(today)} · <span className="font-medium text-foreground">{stats.active}</span> đang cho thuê
            {stats.value > 0 ? <> · tổng giá trị <span className="font-medium text-foreground tabular-nums">{money(stats.value)}</span></> : null}
          </p>
        </div>
        <AddAccount services={services} today={today} />
      </div>
      <nav aria-label="Nhóm hết hạn" className="grid grid-cols-3 gap-2.5 sm:gap-3">
        {cards.map((c) => {
          const Icon = c.icon;
          const active = tab === c.key;
          return (
            <Link
              key={c.key}
              href={`/?tab=${c.key}`}
              scroll={false}
              aria-current={active ? "true" : undefined}
              className={cn(
                "grid content-start gap-2 rounded-2xl border bg-card p-3.5 shadow-xs transition-all sm:p-4",
                active ? `${c.bg} ring-1 ring-primary` : "hover:border-input hover:bg-muted/25",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={cn("text-2xl font-bold tabular-nums", c.color)}>{stats[c.key]}</span>
                <Icon className={cn("hidden size-5 sm:block", c.color)} />
              </div>
              <span className="text-xs font-medium text-muted-foreground">{c.label}</span>
            </Link>
          );
        })}
      </nav>
      <AccountList rows={list.rows} services={services} today={today} empty="Không có tài khoản nào trong nhóm này." />
      <Pager page={list.page} pages={list.pages} total={list.total} href={(p) => `/?tab=${tab}&page=${p}`} />
    </>
  );
}
