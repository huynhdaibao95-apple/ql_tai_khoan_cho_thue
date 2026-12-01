import { AwardIcon, BanknoteIcon, ReceiptIcon, TrendingUpIcon } from "lucide-react";
import Link from "next/link";
import { DateRange } from "@/components/date-range";
import { RevenueChart } from "@/components/revenue-chart";
import { Segmented, segment } from "@/components/segmented";
import { ServicePieChart } from "@/components/service-pie-chart";
import { StatusBadge } from "@/components/status-badge";
import { Card } from "@/components/ui/card";
import { fmtDate, rangeOf, todayStr, type RangePreset } from "@/lib/date";
import { money } from "@/lib/format";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { revenueReport } from "@/lib/server/revenue";
import { cn } from "@/lib/utils";

const PRESETS: [RangePreset, string][] = [
  ["today", "Hôm nay"],
  ["7d", "7 ngày"],
  ["month", "Tháng này"],
  ["lastmonth", "Tháng trước"],
  ["quarter", "Quý này"],
  ["year", "Năm nay"],
  ["all", "Tất cả"],
];

export default async function RevenuePage({ searchParams }: {
  searchParams: Promise<{ preset?: string; from?: string; to?: string }>;
}) {
  await requireUser("admin");
  const sp = await searchParams;
  const custom = sp.from !== undefined || sp.to !== undefined;
  const preset = custom ? null : (PRESETS.find(([p]) => p === sp.preset)?.[0] ?? "month");
  const [from, to] = preset ? rangeOf(preset, todayStr()) : [String(sp.from ?? ""), String(sp.to ?? "")];
  const r = await revenueReport(getDb(), from, to);
  const label = (k: string) => (r.monthly ? `T${k.slice(5)}/${k.slice(2, 4)}` : `${k.slice(8)}/${k.slice(5, 7)}`);

  const kpis = [
    {
      title: "Tổng doanh thu",
      value: money(r.total),
      note: r.count ? `${r.count} giao dịch` : "Chưa có giao dịch",
      icon: BanknoteIcon,
      iconBox: "bg-accent text-primary",
    },
    {
      title: "Số giao dịch",
      value: String(r.count),
      note: `${r.newCount} mới · ${r.renewCount} gia hạn`,
      icon: ReceiptIcon,
      iconBox: "bg-success-soft text-success",
    },
    {
      title: "Trung bình / giao dịch",
      value: money(r.avg),
      note: "Giá trị bình quân",
      icon: TrendingUpIcon,
      iconBox: "bg-muted text-foreground",
    },
    {
      title: "Dịch vụ dẫn đầu",
      value: r.byService[0]?.service ?? "Chưa có",
      note: r.byService[0] ? money(r.byService[0].amount) : "—",
      icon: AwardIcon,
      iconBox: "bg-warning-soft text-warning",
    },
  ];

  return (
    <>
      <div className="grid gap-1">
        <h1 className="font-lexend text-xl font-bold tracking-tight text-foreground">Doanh thu</h1>
        <p className="text-sm text-muted-foreground">Theo dõi doanh thu, tỷ trọng dịch vụ và lịch sử giao dịch.</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented label="Khoảng thời gian" className="w-fit">
          {PRESETS.map(([p, text]) => (
            <Link key={p} href={`/revenue?preset=${p}`} scroll={false} aria-current={preset === p ? "true" : undefined} className={segment(preset === p)}>
              {text}
            </Link>
          ))}
        </Segmented>
        <DateRange from={from} to={to} />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4 lg:gap-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <Card key={k.title} className="flex items-center justify-between gap-3 p-4 lg:p-5">
              <div className="min-w-0 grid gap-1">
                <span className="text-xs font-medium text-muted-foreground">{k.title}</span>
                <span className="font-lexend truncate text-xl font-bold text-foreground tabular-nums">{k.value}</span>
                <span className="truncate text-xs text-muted-foreground">{k.note}</span>
              </div>
              <div className={cn("grid size-11 shrink-0 place-items-center rounded-xl", k.iconBox)}>
                <Icon className="size-5" />
              </div>
            </Card>
          );
        })}
      </div>

      {!r.count ? (
        <Card className="px-4 py-12 text-center text-sm text-muted-foreground">
          Chưa có giao dịch trong khoảng thời gian này.
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-12">
            <Card className="grid min-w-0 gap-4 p-5 lg:p-6 xl:col-span-7">
              <h2 className="font-lexend text-base font-semibold">Doanh thu theo {r.monthly ? "tháng" : "ngày"}</h2>
              <RevenueChart points={r.series.map((s) => ({ ...s, label: label(s.key) }))} />
            </Card>

            <Card className="grid min-w-0 gap-4 p-5 lg:p-6 xl:col-span-5">
              <h2 className="font-lexend text-base font-semibold">Tỷ trọng theo dịch vụ</h2>
              <ServicePieChart items={r.byService} total={r.total} />
            </Card>
          </div>

          <Card className="grid min-w-0 gap-3 p-5 lg:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-lexend text-base font-semibold">Giao dịch gần nhất</h2>
              <span className="text-xs text-muted-foreground">{r.rows.length} giao dịch</span>
            </div>
            <ul className="divide-y divide-border">
              {r.rows.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{e.service} · {e.account}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      <span className="font-lexend tabular-nums">{fmtDate(e.date)}</span>
                      {e.customer && ` · ${e.customer}`}
                    </p>
                  </div>
                  <div className="grid shrink-0 justify-items-end gap-1">
                    <b className="font-lexend tabular-nums">{money(e.amount)}</b>
                    <StatusBadge tone={e.type === "renew" ? "blue" : "green"}>{e.type === "renew" ? "Gia hạn" : "Mới"}</StatusBadge>
                  </div>
                </li>
              ))}
            </ul>
            {r.moreRows > 0 && (
              <p className="text-xs text-muted-foreground">Còn {r.moreRows} giao dịch cũ hơn. Thu hẹp khoảng ngày để xem.</p>
            )}
          </Card>
        </>
      )}
    </>
  );
}
