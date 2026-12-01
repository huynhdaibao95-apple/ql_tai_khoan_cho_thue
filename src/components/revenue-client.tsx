"use client";

import { AwardIcon, BanknoteIcon, ReceiptIcon, TrendingUpIcon } from "lucide-react";
import { useState } from "react";
import useSWR from "swr";
import { RevenueChart } from "@/components/revenue-chart";
import { Segmented, segment } from "@/components/segmented";
import { ServicePieChart } from "@/components/service-pie-chart";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { fmtDate, type RangePreset } from "@/lib/date";
import { money } from "@/lib/format";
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

export type RevenueReportData = {
  total: number;
  count: number;
  newCount: number;
  renewCount: number;
  avg: number;
  monthly: boolean;
  series: { key: string; amount: number; count: number }[];
  byService: { service: string; amount: number; count: number }[];
  rows: {
    id: string;
    date: string;
    service: string;
    account: string;
    customer: string;
    amount: number;
    type: "new" | "renew";
  }[];
  moreRows: number;
};

const fetcher = (url: string) =>
  fetch(url).then((r) => {
    if (!r.ok) throw new Error("Fetch failed");
    return r.json() as Promise<{ report: RevenueReportData; from: string; to: string }>;
  });

export function RevenueClient({
  initialReport,
  initialPreset,
  initialFrom,
  initialTo,
}: {
  initialReport: RevenueReportData;
  initialPreset: RangePreset | null;
  initialFrom: string;
  initialTo: string;
}) {
  const [preset, setPreset] = useState<RangePreset | null>(initialPreset);
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const [draftFrom, setDraftFrom] = useState(initialFrom);
  const [draftTo, setDraftTo] = useState(initialTo);

  const key = preset
    ? `/api/revenue?preset=${preset}`
    : `/api/revenue?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;

  const isInitial = preset === initialPreset && from === initialFrom && to === initialTo;

  const { data, isValidating } = useSWR(key, fetcher, {
    fallbackData: isInitial ? { report: initialReport, from: initialFrom, to: initialTo } : undefined,
    keepPreviousData: true,
    revalidateOnFocus: false,
  });

  const r = data?.report ?? initialReport;
  const label = (k: string) => (r.monthly ? `T${k.slice(5)}/${k.slice(2, 4)}` : `${k.slice(8)}/${k.slice(5, 7)}`);

  const selectPreset = (p: RangePreset) => {
    setPreset(p);
    window.history.replaceState(null, "", `/revenue?preset=${p}`);
  };

  const applyRange = (e: React.FormEvent) => {
    e.preventDefault();
    setPreset(null);
    setFrom(draftFrom);
    setTo(draftTo);
    const params = new URLSearchParams();
    if (draftFrom) params.set("from", draftFrom);
    if (draftTo) params.set("to", draftTo);
    window.history.replaceState(null, "", `/revenue?${params}`);
  };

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
            <button
              key={p}
              type="button"
              onClick={() => selectPreset(p)}
              aria-current={preset === p ? "true" : undefined}
              className={segment(preset === p)}
            >
              {text}
            </button>
          ))}
        </Segmented>

        <form onSubmit={applyRange} className="flex flex-wrap items-center gap-2">
          <Input
            type="date"
            aria-label="Từ ngày"
            className="h-9 w-auto bg-card text-xs"
            value={draftFrom}
            onChange={(e) => setDraftFrom(e.target.value)}
          />
          <span className="text-xs text-muted-foreground">→</span>
          <Input
            type="date"
            aria-label="Đến ngày"
            className="h-9 w-auto bg-card text-xs"
            value={draftTo}
            onChange={(e) => setDraftTo(e.target.value)}
          />
          <Button type="submit" variant="outline" size="sm" className="h-9 rounded-md">
            Xem
          </Button>
        </form>
      </div>

      <div className={cn("grid gap-4 transition-opacity", isValidating && "opacity-75")}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4 lg:gap-4">
          {kpis.map((k) => {
            const Icon = k.icon;
            return (
              <Card key={k.title} className="flex items-center justify-between gap-3 p-4 lg:p-5">
                <div className="grid min-w-0 gap-1">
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
      </div>
    </>
  );
}
