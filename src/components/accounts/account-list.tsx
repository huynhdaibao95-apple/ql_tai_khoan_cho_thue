"use client";

import { CopyIcon, KeyRoundIcon, PencilIcon, RefreshCwIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { deleteAccountAction } from "@/app/actions";
import { Confirm } from "@/components/confirm";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { fmtDate } from "@/lib/date";
import { money, statusOf } from "@/lib/format";
import type { Account } from "@/lib/types";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { AccountForm } from "./account-form";
import { RenewDialog } from "./renew-dialog";

async function copy(text: string, what: string) {
  if (!text) return toast.error(`Chưa có ${what}`);
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`Đã sao chép ${what}`);
  } catch {
    toast.error("Trình duyệt không cho phép sao chép");
  }
}

type Open = { type: "edit" | "renew" | "delete"; account: Account } | null;

export function AccountList({ rows, services, today, empty }: {
  rows: Account[]; services: string[]; today: string; empty: string;
}) {
  const [open, setOpen] = useState<Open>(null);
  const { pending, run } = useAction();
  const close = () => setOpen(null);

  if (!rows.length) {
    return <p className="rounded-2xl border bg-card px-4 py-12 text-center text-muted-foreground">{empty}</p>;
  }

  return (
    <>
      <ul className={cn("divide-y overflow-hidden rounded-2xl border bg-card transition-opacity", pending && "opacity-60")}>
        {rows.map((a) => {
          const status = statusOf(a, today);
          const action = (label: string, Icon: typeof CopyIcon, onClick: () => void, danger = false) => (
            <Button
              variant="ghost"
              size="icon-lg"
              className={cn("text-muted-foreground", danger && "hover:bg-danger-soft hover:text-destructive")}
              aria-label={`${label}: ${a.account}`}
              title={label}
              onClick={onClick}
            >
              <Icon />
            </Button>
          );
          return (
            <li
              key={a.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-4 py-3 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_10.5rem_auto]"
            >
              <div className="min-w-0">
                <p className="truncate font-semibold">{a.service}</p>
                <p className="truncate text-sm text-muted-foreground">{a.account}</p>
              </div>
              <div className="order-3 col-span-2 min-w-0 text-sm md:order-none md:col-span-1">
                <p className="truncate">{a.customer || <span className="text-muted-foreground">Chưa có khách</span>}</p>
                <p className="truncate text-muted-foreground">
                  {a.phone && <a className="hover:underline" href={`tel:${a.phone}`}>{a.phone}</a>}
                  {a.phone && a.price ? " · " : ""}
                  {a.price ? money(a.price) : ""}
                </p>
              </div>
              <div className="grid justify-items-end gap-1 md:justify-items-start">
                <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                <span className="text-xs text-muted-foreground">{fmtDate(a.endDate)}</span>
              </div>
              <div className="order-4 col-span-2 -mr-2 flex justify-end md:order-none md:col-span-1">
                {action("Sao chép tài khoản", CopyIcon, () => copy(a.account, "tài khoản"))}
                {action("Sao chép mật khẩu", KeyRoundIcon, () => copy(a.password, "mật khẩu"))}
                {action("Gia hạn", RefreshCwIcon, () => setOpen({ type: "renew", account: a }))}
                {action("Sửa", PencilIcon, () => setOpen({ type: "edit", account: a }))}
                {action("Xoá", Trash2Icon, () => setOpen({ type: "delete", account: a }), true)}
              </div>
            </li>
          );
        })}
      </ul>
      {open?.type === "edit" && <AccountForm account={open.account} services={services} today={today} onClose={close} />}
      {open?.type === "renew" && <RenewDialog account={open.account} today={today} onClose={close} />}
      {open?.type === "delete" && (
        <Confirm
          title="Xoá tài khoản?"
          text={`${open.account.service} · ${open.account.account} sẽ bị xoá. Doanh thu đã ghi nhận vẫn được giữ.`}
          action="Xoá tài khoản"
          onClose={close}
          onConfirm={() => run(() => deleteAccountAction(open.account.id), "Đã xoá")}
        />
      )}
    </>
  );
}
