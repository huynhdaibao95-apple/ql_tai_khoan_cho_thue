"use client";

import { useRouter } from "next/navigation";
import { control, Field } from "@/components/field";
import { Input } from "@/components/ui/input";

export function DateRange({ from, to }: { from: string; to: string }) {
  const router = useRouter();
  const go = (f: string, t: string) => router.replace(`/revenue?${new URLSearchParams({ from: f, to: t })}`, { scroll: false });
  return (
    <div className="grid max-w-md grid-cols-2 gap-2">
      <Field label="Từ ngày"><Input className={control} type="date" value={from} onChange={(e) => go(e.target.value, to)} /></Field>
      <Field label="Đến ngày"><Input className={control} type="date" value={to} onChange={(e) => go(from, e.target.value)} /></Field>
    </div>
  );
}
