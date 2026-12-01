"use client";

import { useState } from "react";
import { renewAccountAction } from "@/app/actions";
import { control, Field } from "@/components/field";
import { Segmented, segment } from "@/components/segmented";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { addMonths, fmtDate, renewBase } from "@/lib/date";
import type { Account } from "@/lib/types";
import { useAction } from "@/lib/use-action";

export function RenewDialog({ account, today, onClose }: { account: Account; today: string; onClose: () => void }) {
  const [months, setMonths] = useState("1");
  const [amount, setAmount] = useState(String(account.price ?? 0));
  const [date, setDate] = useState(today);
  const { pending, run } = useAction();
  const n = Number(months);
  const valid = Number.isInteger(n) && n >= 1 && n <= 120;

  return (
    <Dialog open onOpenChange={(open) => !open && !pending && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Gia hạn</DialogTitle>
          <DialogDescription className="break-all">{account.service} · {account.account}</DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => renewAccountAction(account.id, n, Number(amount) || 0, date), "Đã gia hạn", onClose);
          }}
        >
          <Segmented label="Số tháng chọn nhanh">
            {["1", "3", "6", "12"].map((m) => (
              <button key={m} type="button" aria-pressed={months === m} className={segment(months === m)} onClick={() => setMonths(m)}>
                {m} tháng
              </button>
            ))}
          </Segmented>
          <Field label="Số tháng"><Input className={control} type="number" min={1} max={120} required value={months} onChange={(e) => setMonths(e.target.value)} /></Field>
          <p className="text-sm">
            Hạn hiện tại <b>{fmtDate(account.endDate) || "chưa có"}</b>, hạn mới{" "}
            <b className="text-success">{valid ? fmtDate(addMonths(renewBase(account.endDate, today), n)) : "?"}</b>
          </p>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Số tiền thu (đ)"><Input className={control} type="number" inputMode="numeric" min={0} value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
            <Field label="Ngày thu"><Input className={control} type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          </div>
          <p className="text-xs text-muted-foreground">Số tiền được ghi vào doanh thu. Nhập 0 nếu không muốn ghi nhận.</p>
          <DialogFooter>
            <Button type="button" variant="outline" size="lg" onClick={onClose} disabled={pending}>Huỷ</Button>
            <Button type="submit" size="lg" disabled={pending || !valid}>{pending ? "Đang lưu..." : "Gia hạn"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
