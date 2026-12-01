import { AccountList } from "@/components/accounts/account-list";
import { AddAccount } from "@/components/accounts/add-account";
import { Filters } from "@/components/accounts/filters";
import { ImportCsvDialog } from "@/components/accounts/import-dialog";
import { Pager } from "@/components/pager";
import { todayStr } from "@/lib/date";
import { splitList } from "@/lib/format";
import { listAccounts, listCustomers, usedServices } from "@/lib/server/accounts";
import { requireUser } from "@/lib/server/auth";
import { getConfig } from "@/lib/server/config";
import { getDb } from "@/lib/server/db";
import type { AccountFilter } from "@/lib/types";

type Search = { q?: string; filter?: string; service?: string; page?: string };

export default async function AccountsPage({ searchParams }: { searchParams: Promise<Search> }) {
  await requireUser();
  const sp = await searchParams;
  const q = String(sp.q ?? "");
  const filter = String(sp.filter ?? "all") as AccountFilter;
  const service = String(sp.service ?? "");
  const db = getDb();
  const [list, cfg, used, customers] = await Promise.all([
    listAccounts(db, { q, filter, service, page: Number(sp.page) || 1 }),
    getConfig(db),
    usedServices(db),
    listCustomers(db),
  ]);
  const services = [...new Set([...splitList(cfg.services), ...used])];
  const today = todayStr();
  const href = (page: number) => `/accounts?${new URLSearchParams({ q, filter, service, page: String(page) })}`;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Tài khoản cho thuê</h1>
          <p className="text-sm text-muted-foreground">{list.total} tài khoản</p>
        </div>
        <div className="flex items-center gap-2">
          <ImportCsvDialog services={services} />
          <AddAccount services={services} customers={customers} today={today} />
        </div>
      </div>
      <Filters q={q} filter={filter} service={service} services={services} />
      <AccountList rows={list.rows} services={services} customers={customers} today={today} empty="Không tìm thấy tài khoản nào." />
      <Pager page={list.page} pages={list.pages} total={list.total} href={href} />
    </>
  );
}
