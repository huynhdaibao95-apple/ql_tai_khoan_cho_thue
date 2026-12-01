import { RevenueClient } from "@/components/revenue-client";
import { rangeOf, todayStr, type RangePreset } from "@/lib/date";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { revenueReport } from "@/lib/server/revenue";

const PRESETS: RangePreset[] = ["today", "7d", "month", "lastmonth", "quarter", "year", "all"];

export default async function RevenuePage({ searchParams }: {
  searchParams: Promise<{ preset?: string; from?: string; to?: string }>;
}) {
  await requireUser("admin");
  const sp = await searchParams;
  const custom = sp.from !== undefined || sp.to !== undefined;
  const preset = custom ? null : (PRESETS.find((p) => p === sp.preset) ?? "month");
  const [from, to] = preset ? rangeOf(preset, todayStr()) : [String(sp.from ?? ""), String(sp.to ?? "")];
  const r = await revenueReport(getDb(), from, to);

  return (
    <RevenueClient
      initialReport={r}
      initialPreset={preset}
      initialFrom={from}
      initialTo={to}
    />
  );
}
