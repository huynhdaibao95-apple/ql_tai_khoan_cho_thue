"use client";

import { useState } from "react";
import { money } from "@/lib/format";
import { cn } from "@/lib/utils";

type Point = { key: string; label: string; amount: number; count: number };

/** Cột một chuỗi số liệu; rê chuột, chạm hoặc Tab vào cột để xem giá trị. */
export function RevenueChart({ points }: { points: Point[] }) {
  const [active, setActive] = useState<string | null>(null);
  const max = Math.max(1, ...points.map((p) => p.amount));
  const top = points.reduce((a, b) => (b.amount > a.amount ? b : a), points[0]);
  const shown = points.find((p) => p.key === active) ?? top;
  const step = Math.ceil(points.length / 8);

  return (
    <div className="grid gap-3">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {active ? shown.label : `Cao nhất ${shown.label}`}:{" "}
        <b className="text-foreground">{money(shown.amount)}</b> · {shown.count} giao dịch
      </p>
      <div className="overflow-x-auto">
        <div className="flex h-52 gap-0.5" style={{ minWidth: points.length * 14 }} onMouseLeave={() => setActive(null)}>
          {points.map((p, i) => (
            <button
              key={p.key}
              type="button"
              className="group flex min-w-0 flex-1 flex-col outline-none"
              aria-label={`${p.label}: ${money(p.amount)}, ${p.count} giao dịch`}
              onMouseEnter={() => setActive(p.key)}
              onFocus={() => setActive(p.key)}
              onClick={() => setActive(p.key)}
            >
              <span className="flex w-full flex-1 items-end justify-center border-b">
                <span
                  className={cn(
                    "w-full max-w-6 rounded-t transition-opacity group-focus-visible:ring-2 group-focus-visible:ring-foreground",
                    p.amount ? "bg-primary" : "bg-transparent",
                    active && active !== p.key && "opacity-45",
                  )}
                  style={{ height: p.amount ? `max(4px, ${(p.amount * 100) / max}%)` : 2 }}
                />
              </span>
              <span className="relative h-6 w-full text-xs text-muted-foreground">
                {i % step === 0 && <span className="absolute top-1 left-0 whitespace-nowrap">{p.label}</span>}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
