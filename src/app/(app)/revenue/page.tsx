import Link from "next/link";
import { DateRange } from "@/components/date-range";
import { RevenueChart } from "@/components/revenue-chart";
import { Segmented, segment } from "@/components/segmented";
import { StatusBadge } from "@/components/status-badge";
import { fmtDate, rangeOf, todayStr, type RangePreset } from "@/lib/date";
import { money } from "@/lib/format";
import { requireUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { revenueReport } from "@/lib/server/revenue";

const PRESETS: [RangePreset, string][] = [
  ["today", "Hôm nay"], ["7d", "7 ngày"], ["month", "Tháng này"], ["lastmonth", "Tháng trước"],
  ["quarter", "Quý này"], ["year", "Năm nay"], ["all", "Tất cả"],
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
  const pct = (a: number) => (r.total ? Math.round((a * 100) / r.total) : 0);
  const summary = [
    ["Giao dịch", `${r.count}`, `${r.newCount} mới, ${r.renewCount} gia hạn`],
    ["Trung bình mỗi giao dịch", money(r.avg), ""],
    ["Dịch vụ cao nhất", r.byService[0]?.service ?? "Chưa có", money(r.byService[0]?.amount)],
  ];
  const panel = "grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-4 rounded-2xl border bg-card p-4";

  return (
    <>
      <h1 className="text-xl font-bold tracking-tight">Doanh thu</h1>
      <Segmented label="Khoảng thời gian" className="w-fit">
        {PRESETS.map(([p, text]) => (
          <Link key={p} href={`/revenue?preset=${p}`} scroll={false} aria-current={preset === p ? "true" : undefined} className={segment(preset === p)}>
            {text}
          </Link>
        ))}
      </Segmented>
      <DateRange from={from} to={to} />

      <section className={panel}>
        <dl className="grid gap-4 sm:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <dt className="text-xs font-medium text-muted-foreground">Tổng doanh thu</dt>
            <dd className="text-3xl font-bold tracking-tight">{money(r.total)}</dd>
          </div>
          {summary.map(([title, value, note]) => (
            <div key={title} className="min-w-0">
              <dt className="text-xs font-medium text-muted-foreground">{title}</dt>
              <dd className="truncate text-xl font-semibold">{value}</dd>
              {note && <dd className="text-xs text-muted-foreground">{note}</dd>}
            </div>
          ))}
        </dl>
      </section>

      {!r.count ? (
        <p className="rounded-2xl border bg-card px-4 py-12 text-center text-muted-foreground">Chưa có giao dịch trong khoảng này.</p>
      ) : (
        <>
          <section className={panel}>
            <h2 className="font-semibold">Doanh thu theo {r.monthly ? "tháng" : "ngày"}</h2>
            <RevenueChart points={r.series.map((s) => ({ ...s, label: label(s.key) }))} />
          </section>
          <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 xl:grid-cols-2">
            <section className={panel}>
              <h2 className="font-semibold">Theo dịch vụ</h2>
              <ul className="grid gap-3">
                {r.byService.map((s) => (
                  <li key={s.service} className="grid gap-1 text-sm">
                    <div className="flex justify-between gap-3">
                      <span className="truncate font-medium">{s.service}</span>
                      <span className="shrink-0">
                        <b>{money(s.amount)}</b>
                        <span className="text-muted-foreground"> · {s.count} giao dịch · {pct(s.amount)}%</span>
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded bg-muted">
                      <div className="h-full rounded-r bg-primary" style={{ width: `${pct(s.amount)}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
            <section className={panel}>
              <h2 className="font-semibold">Giao dịch gần nhất</h2>
              <ul className="divide-y">
                {r.rows.map((e) => (
                  <li key={e.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{e.service} · {e.account}</p>
                      <p className="truncate text-muted-foreground">{fmtDate(e.date)}{e.customer && ` · ${e.customer}`}</p>
                    </div>
                    <div className="grid shrink-0 justify-items-end gap-1">
                      <b>{money(e.amount)}</b>
                      <StatusBadge tone={e.type === "renew" ? "blue" : "green"}>{e.type === "renew" ? "Gia hạn" : "Mới"}</StatusBadge>
                    </div>
                  </li>
                ))}
              </ul>
              {r.moreRows > 0 && <p className="text-xs text-muted-foreground">Còn {r.moreRows} giao dịch cũ hơn. Thu hẹp khoảng ngày để xem.</p>}
            </section>
          </div>
        </>
      )}
    </>
  );
}
