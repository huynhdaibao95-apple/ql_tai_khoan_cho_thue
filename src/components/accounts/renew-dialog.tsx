"use client";

import { useState } from "react";
import { renewAccountAction } from "@/app/actions";
import { control, Field } from "@/components/field";
import { Segmented, segment } from "@/components/segmented";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { addMonths, cycleMonthsOf, fmtDate, renewBase } from "@/lib/date";
import type { Account } from "@/lib/types";
import { useAction } from "@/lib/use-action";

export function RenewDialog({ account, today, onClose }: { account: Account; today: string; onClose: () => void }) {
  const detectedCycle = cycleMonthsOf(account.startDate, account.endDate, account.cycleMonths);
  const [months, setMonths] = useState(String(detectedCycle));
  const [amount, setAmount] = useState(String(account.price ?? 0));
  const [date, setDate] = useState(today);
  const { pending, run } = useAction();
  const n = Number(months);
  const valid = Number.isInteger(n) && n >= 1 && n <= 120;
  const presets = Array.from(new Set([String(detectedCycle), "1", "3", "6", "12"])).sort((a, b) => Number(a) - Number(b));

  return (
    <Dialog open onOpenChange={(open) => !open && !pending && onClose()}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden rounded-lg p-0 sm:max-w-md [&>button]:top-3.5 [&>button]:end-4 [&>button]:text-white [&>button]:hover:bg-white/15">
        <div className="border-b border-primary/20 bg-primary px-6 py-4 pe-12 text-primary-foreground">
          <DialogTitle className="font-lexend text-lg font-semibold">Gia hạn tài khoản</DialogTitle>
          <DialogDescription className="truncate text-xs text-primary-foreground/85">{account.service} · {account.account}</DialogDescription>
        </div>
        <form
          id="renew-form"
          className="grid flex-1 gap-3.5 overflow-y-auto p-5 lg:p-6"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => renewAccountAction(account.id, n, Number(amount) || 0, date), "Đã gia hạn", onClose);
          }}
        >
          <Segmented label="Số tháng chọn nhanh">
            {presets.map((m) => (
              <button key={m} type="button" aria-pressed={months === m} className={segment(months === m)} onClick={() => setMonths(m)}>
                {m} tháng
              </button>
            ))}
          </Segmented>
          <Field label="Số tháng gia hạn"><Input className={control} type="number" min={1} max={120} required value={months} onChange={(e) => setMonths(e.target.value)} /></Field>
          <div className="rounded-md border border-border bg-muted/50 px-3.5 py-2.5 text-sm">
            Hạn hiện tại <b className="font-lexend tabular-nums">{fmtDate(account.endDate) || "chưa có"}</b> → hạn mới{" "}
            <b className="font-lexend text-success tabular-nums">{valid ? fmtDate(addMonths(renewBase(account.endDate, today), n)) : "?"}</b>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Số tiền thu (đ)"><Input className={control} type="number" inputMode="numeric" min={0} value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
            <Field label="Ngày thu"><Input className={control} type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          </div>
          <p className="text-xs text-muted-foreground">Số tiền được ghi vào doanh thu. Nhập 0 nếu không muốn ghi nhận.</p>
        </form>
        <div className="flex justify-end gap-2 border-t bg-muted/40 px-5 py-3.5 lg:px-6">
          <Button type="button" variant="outline" size="lg" className="rounded-md" onClick={onClose} disabled={pending}>Huỷ</Button>
          <Button type="submit" form="renew-form" size="lg" className="rounded-md" disabled={pending || !valid}>{pending ? "Đang lưu..." : "Gia hạn"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
