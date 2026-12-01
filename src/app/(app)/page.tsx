import { DashboardClient } from "@/components/dashboard-client";
import { todayStr } from "@/lib/date";
import { splitList } from "@/lib/format";
import { accountStats, listAccounts, listCustomers, usedServices } from "@/lib/server/accounts";
import { requireUser } from "@/lib/server/auth";
import { getConfig } from "@/lib/server/config";
import { getDb } from "@/lib/server/db";

const TABS = ["expired", "week", "month8"] as const;

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ tab?: string; page?: string }> }) {
  await requireUser();
  const sp = await searchParams;
  const db = getDb();
  const [stats, cfg, used, customers] = await Promise.all([accountStats(db), getConfig(db), usedServices(db), listCustomers(db)]);
  const tab = TABS.find((t) => t === sp.tab) ?? TABS.find((t) => stats[t] > 0) ?? "expired";
  const page = Number(sp.page) || 1;
  const list = await listAccounts(db, { filter: tab, page, per: 10 });
  const services = [...new Set([...splitList(cfg.services), ...used])];
  const today = todayStr();

  return (
    <DashboardClient
      initialStats={stats}
      initialList={list}
      initialTab={tab}
      initialPage={page}
      services={services}
      customers={customers}
      today={today}
    />
  );
}
