"use client";

import { useMemo, useState } from "react";
import { saveAccountAction } from "@/app/actions";
import { control, Field, MoneyInput } from "@/components/field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Textarea } from "@/components/ui/textarea";
import { addMonths, isDate, renewBase } from "@/lib/date";
import { normalize } from "@/lib/format";
import type { Account, AccountInput, CustomerSuggestion } from "@/lib/types";
import { useAction } from "@/lib/use-action";

const OTHER = "__other__";

export function AccountForm({ account, services, customers = [], today, onClose }: {
  account?: Account; services: string[]; customers?: CustomerSuggestion[]; today: string; onClose: () => void;
}) {
  const isNew = !account;
  const [f, setF] = useState<AccountInput>(() =>
    account
      ? { ...account, price: account.price == null ? "" : String(account.price) }
      : {
          id: "", service: services[0] ?? "", account: "", password: "", customer: "", phone: "", email: "", zalo: "",
          fb: "", startDate: today, endDate: addMonths(today, 12), price: "", status: "active", note: "",
        },
  );
  const [custom, setCustom] = useState(() => !services.includes(f.service));
  // tài khoản mới: hạn tự theo ngày bắt đầu cho tới khi người dùng tự chỉnh
  const [endTouched, setEndTouched] = useState(!isNew);
  const [showCustomers, setShowCustomers] = useState(false);
  const [recordRevenue, setRecordRevenue] = useState(false);
  const [revTouched, setRevTouched] = useState(false);
  const { pending, run } = useAction();

  const matches = useMemo(() => {
    if (!customers.length) return [];
    const q = normalize(f.customer);
    const list = q
      ? customers.filter((c) => normalize(c.customer).includes(q) || normalize(c.zalo).includes(q) || c.phone.includes(q))
      : customers;
    return list.slice(0, 8);
  }, [customers, f.customer]);

  const pickCustomer = (c: CustomerSuggestion) => {
    setF((s) => ({
      ...s,
      customer: c.customer,
      phone: s.phone || c.phone,
      email: s.email || c.email,
      zalo: s.zalo || c.zalo,
      fb: s.fb || c.fb,
    }));
    setShowCustomers(false);
  };

  const set = <K extends keyof AccountInput>(k: K, v: AccountInput[K]) => {
    setF((s) => {
      const next = { ...s, [k]: v };
      if (!isNew && !revTouched && (k === "endDate" || k === "price")) {
        const extended = account?.endDate ? next.endDate > account.endDate : false;
        const addedPrice = !account?.price && Number(next.price) > 0;
        setRecordRevenue((extended || addedPrice) && Number(next.price) > 0);
      }
      return next;
    });
  };
  const bind = (k: Exclude<keyof AccountInput, "status" | "cycleMonths" | "recordRevenue">) => ({
    value: f[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(k, e.target.value),
  });

  const quick = (months: number) => {
    const base = isNew ? (isDate(f.startDate) ? f.startDate : today) : renewBase(f.endDate, today);
    set("endDate", addMonths(base, months));
    setEndTouched(true);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !pending && onClose()}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-2xl [&>button]:top-3.5 [&>button]:right-4 [&>button]:text-white [&>button]:hover:bg-white/15">
        <div className="border-b border-primary/20 bg-primary px-6 py-4 pr-12 text-primary-foreground">
          <DialogTitle className="text-lg font-bold">{isNew ? "Thêm tài khoản" : "Sửa tài khoản"}</DialogTitle>
          <DialogDescription className="text-xs text-primary-foreground/80">Các ô có dấu * là bắt buộc.</DialogDescription>
        </div>
        <form
          id="account-form"
          className="grid flex-1 gap-3 overflow-y-auto p-6 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => saveAccountAction({ ...f, recordRevenue }), "Đã lưu tài khoản", onClose);
          }}
        >
          <div className="grid content-start gap-2">
            <Field label="Dịch vụ *">
              <SearchableSelect
                ariaLabel="Dịch vụ"
                value={custom ? OTHER : f.service}
                searchPlaceholder="Tìm dịch vụ..."
                options={[
                  ...services.map((s) => ({ value: s, label: s })),
                  { value: OTHER, label: "Dịch vụ khác..." },
                ]}
                onValueChange={(val) => {
                  const other = val === OTHER;
                  setCustom(other);
                  set("service", other ? "" : val);
                }}
              />
            </Field>
            {custom && <Input className={control} aria-label="Tên dịch vụ" placeholder="Nhập tên dịch vụ" required maxLength={40} {...bind("service")} />}
          </div>
          <Field label="Tài khoản đăng nhập *"><Input className={control} required autoComplete="off" autoCapitalize="off" {...bind("account")} /></Field>
          <Field label="Mật khẩu"><Input className={control} autoComplete="off" autoCapitalize="off" {...bind("password")} /></Field>
          <Field label="Giá thuê (đ)">
            <MoneyInput value={f.price} onValueChange={(v) => set("price", v)} />
          </Field>
          <div className="relative">
            <Field label="Khách hàng">
              <Input
                className={control}
                autoComplete="off"
                placeholder="Nhập hoặc chọn khách đã có..."
                value={f.customer}
                onFocus={() => setShowCustomers(true)}
                onBlur={() => setTimeout(() => setShowCustomers(false), 120)}
                onChange={(e) => {
                  set("customer", e.target.value);
                  setShowCustomers(true);
                }}
              />
            </Field>
            {showCustomers && matches.length > 0 && (
              <ul className="absolute z-20 mt-1 max-h-52 w-full overflow-y-auto rounded-lg border border-border bg-popover p-1 shadow-lg">
                {matches.map((c) => {
                  const sub = [c.phone, c.zalo !== c.customer ? c.zalo : "", c.email].filter(Boolean).join(" · ");
                  return (
                    <li key={c.customer}>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          pickCustomer(c);
                        }}
                        className="grid w-full rounded-md px-2.5 py-2 text-start text-sm transition-colors hover:bg-muted"
                      >
                        <span className="truncate font-medium text-foreground">{c.customer}</span>
                        {sub && <span className="truncate text-xs text-muted-foreground">{sub}</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <Field label="Số điện thoại"><Input className={control} type="tel" {...bind("phone")} /></Field>
          <Field label="Email khách"><Input className={control} inputMode="email" {...bind("email")} /></Field>
          <Field label="Zalo khách"><Input className={control} {...bind("zalo")} /></Field>
          <Field label="Facebook khách" className="sm:col-span-2"><Input className={control} placeholder="Link hoặc tên Facebook" {...bind("fb")} /></Field>
          <Field label="Ngày bắt đầu">
            <Input
              className={control}
              type="date"
              value={f.startDate}
              onChange={(e) => {
                const v = e.target.value;
                setF((s) => ({ ...s, startDate: v, endDate: !endTouched && isDate(v) ? addMonths(v, 12) : s.endDate }));
              }}
            />
          </Field>
          <Field label="Ngày hết hạn *">
            <Input
              className={control}
              type="date"
              required
              value={f.endDate}
              onChange={(e) => {
                set("endDate", e.target.value);
                setEndTouched(true);
              }}
            />
          </Field>
          <Field label={isNew ? "Chọn nhanh thời hạn (tính từ ngày bắt đầu)" : "Cộng thêm thời hạn"} className="sm:col-span-2">
            <SearchableSelect
              ariaLabel="Chọn số tháng"
              value=""
              placeholder="Chọn số tháng..."
              searchPlaceholder="Tìm số tháng..."
              options={[1, 3, 6, 12, 24].map((m) => ({ value: String(m), label: `${m} tháng` }))}
              onValueChange={(v) => v && quick(Number(v))}
            />
          </Field>
          {!isNew && Number(f.price) > 0 && (
            <Label className="flex items-center gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-xs font-medium text-foreground sm:col-span-2">
              <Checkbox
                checked={recordRevenue}
                onCheckedChange={(v) => {
                  setRecordRevenue(v === true);
                  setRevTouched(true);
                }}
              />
              Ghi nhận doanh thu cho lần cập nhật này ({Number(f.price).toLocaleString("vi-VN")} đ)
            </Label>
          )}
          <Field label="Ghi chú" className="sm:col-span-2"><Textarea className="bg-card" rows={2} {...bind("note")} /></Field>
          <Label className="flex items-center gap-2 py-1 sm:col-span-2">
            <Checkbox checked={f.status === "cancelled"} onCheckedChange={(v) => set("status", v === true ? "cancelled" : "active")} />
            Đã huỷ / ngừng cho thuê (không nhắc hạn)
          </Label>
        </form>
        <div className="flex justify-end gap-2 border-t bg-muted/40 px-6 py-3.5">
          <Button type="button" variant="outline" size="lg" className="rounded-xl" onClick={onClose} disabled={pending}>Huỷ</Button>
          <Button type="submit" form="account-form" size="lg" className="rounded-xl" disabled={pending}>{pending ? "Đang lưu..." : "Lưu tài khoản"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
