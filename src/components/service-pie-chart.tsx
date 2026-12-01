"use client";

import { useState } from "react";
import { money } from "@/lib/format";
import { cn } from "@/lib/utils";

type ServicePoint = {
  service: string;
  amount: number;
  count: number;
};

const PALETTE = [
  "#3872FA", // Primary Blue
  "#00A76F", // Emerald
  "#6B46FF", // Indigo
  "#F59E0B", // Amber
  "#00B8D9", // Sky
  "#64748B", // Slate
];

export function ServicePieChart({ items, total }: { items: ServicePoint[]; total: number }) {
  const [active, setActive] = useState<string | null>(null);

  if (!items.length || total <= 0) {
    return <p className="py-10 text-center text-sm text-muted-foreground">Chưa có dữ liệu dịch vụ.</p>;
  }

  const r = 68;
  const c = 2 * Math.PI * r;
  const gap = items.length > 1 ? 3 : 0;

  const slices = items.reduce<
    Array<ServicePoint & { pct: number; color: string; dashArray: string; dashOffset: number; endOffset: number }>
  >((acc, item, i) => {
    const prevOffset = i === 0 ? 0 : acc[i - 1].endOffset;
    const ratio = item.amount / total;
    const rawLen = ratio * c;
    const len = Math.max(2, rawLen - gap);
    acc.push({
      ...item,
      pct: Math.round(ratio * 100),
      color: PALETTE[i % PALETTE.length],
      dashArray: `${len} ${c - len}`,
      dashOffset: -prevOffset,
      endOffset: prevOffset + rawLen,
    });
    return acc;
  }, []);

  const current = slices.find((s) => s.service === active) ?? null;

  return (
    <div className="grid items-center gap-5 sm:grid-cols-[190px_minmax(0,1fr)]">
      <div className="relative mx-auto size-[184px] shrink-0">
        <svg viewBox="0 0 180 180" className="size-full -rotate-90" role="img" aria-label="Biểu đồ tỷ trọng doanh thu theo dịch vụ">
          <circle cx="90" cy="90" r={r} fill="none" stroke="var(--muted)" strokeWidth="22" />
          {slices.map((s) => {
            const isDim = active !== null && active !== s.service;
            const isSel = active === s.service;
            return (
              <circle
                key={s.service}
                cx="90"
                cy="90"
                r={r}
                fill="none"
                stroke={s.color}
                strokeWidth={isSel ? 26 : 22}
                strokeDasharray={s.dashArray}
                strokeDashoffset={s.dashOffset}
                className={cn("cursor-pointer transition-opacity", isDim && "opacity-30")}
                onMouseEnter={() => setActive(s.service)}
                onMouseLeave={() => setActive(null)}
                onClick={() => setActive((prev) => (prev === s.service ? null : s.service))}
              />
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
          <span className="max-w-full truncate text-[11px] font-medium text-muted-foreground">
            {current ? current.service : "Tổng cộng"}
          </span>
          <span className="font-lexend mt-0.5 text-base font-bold text-foreground tabular-nums">
            {money(current ? current.amount : total)}
          </span>
          <span className="font-lexend text-xs font-medium text-primary tabular-nums">
            {current ? `${current.pct}% · ${current.count} GD` : `${items.length} dịch vụ`}
          </span>
        </div>
      </div>

      <ul className="grid gap-2">
        {slices.map((s) => {
          const isActive = active === s.service;
          return (
            <li key={s.service}>
              <button
                type="button"
                onMouseEnter={() => setActive(s.service)}
                onMouseLeave={() => setActive(null)}
                onClick={() => setActive((prev) => (prev === s.service ? null : s.service))}
                className={cn(
                  "flex w-full items-center justify-between gap-3 rounded-md px-2.5 py-2 text-start text-sm transition-colors",
                  isActive ? "bg-muted" : "hover:bg-muted/60",
                )}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
                  <span className="truncate font-medium text-foreground">{s.service}</span>
                </span>
                <span className="flex shrink-0 items-center gap-2 text-xs">
                  <span className="font-lexend font-semibold text-foreground tabular-nums">{money(s.amount)}</span>
                  <span className="font-lexend min-w-10 rounded bg-muted px-1.5 py-0.5 text-center font-semibold text-muted-foreground tabular-nums">
                    {s.pct}%
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
