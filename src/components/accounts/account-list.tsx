"use client";

import { CopyIcon, KeyRoundIcon, MoreHorizontalIcon, PencilIcon, RefreshCwIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { deleteAccountAction } from "@/app/actions";
import { Confirm } from "@/components/confirm";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
    return (
      <div className="rounded-2xl border bg-card px-4 py-12 text-center text-sm text-muted-foreground">
        {empty}
      </div>
    );
  }

  return (
    <>
      <div className={cn("overflow-hidden rounded-2xl border bg-card shadow-xs transition-opacity", pending && "opacity-60")}>
        <div className="hidden grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_10.5rem_auto] items-center gap-x-4 border-b bg-muted/40 px-4 py-2.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase md:grid">
          <span>Dịch vụ / Tài khoản</span>
          <span>Khách hàng</span>
          <span>Trạng thái / Hết hạn</span>
          <span className="text-right">Thao tác</span>
        </div>
        <ul className="divide-y">
          {rows.map((a) => {
            const status = statusOf(a, today);
            return (
              <li
                key={a.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-4 py-3.5 transition-colors hover:bg-muted/35 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_10.5rem_auto]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-semibold text-foreground">{a.service}</p>
                  </div>
                  <p className="truncate text-sm text-muted-foreground">{a.account}</p>
                </div>

                <div className="order-3 col-span-2 min-w-0 text-sm md:order-none md:col-span-1">
                  <p className="truncate font-medium text-foreground">
                    {a.customer || <span className="font-normal text-muted-foreground">Chưa có khách</span>}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {a.phone && <a className="hover:underline" href={`tel:${a.phone}`}>{a.phone}</a>}
                    {a.phone && a.price ? " · " : ""}
                    {a.price ? <span className="font-medium text-foreground">{money(a.price)}</span> : ""}
                    {(a.phone || a.price) && a.note ? " · " : ""}
                    {a.note && <span>{a.note}</span>}
                  </p>
                </div>

                <div className="grid justify-items-end gap-1 md:justify-items-start">
                  <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                  <span className="text-xs text-muted-foreground tabular-nums">{fmtDate(a.endDate)}</span>
                </div>

                <div className="order-4 col-span-2 flex items-center justify-end gap-1.5 md:order-none md:col-span-1">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 rounded-xl px-2.5 text-xs font-semibold"
                    onClick={() => setOpen({ type: "renew", account: a })}
                  >
                    <RefreshCwIcon className="size-3.5" /> Gia hạn
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="size-8 rounded-xl text-muted-foreground"
                        aria-label={`Thao tác: ${a.account}`}
                      >
                        <MoreHorizontalIcon className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => copy(a.account, "tài khoản")}>
                        <CopyIcon className="size-4 text-muted-foreground" /> Sao chép tài khoản
                      </DropdownMenuItem>
                      {a.password && (
                        <DropdownMenuItem onClick={() => copy(a.password, "mật khẩu")}>
                          <KeyRoundIcon className="size-4 text-muted-foreground" /> Sao chép mật khẩu
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem onClick={() => setOpen({ type: "edit", account: a })}>
                        <PencilIcon className="size-4 text-muted-foreground" /> Chỉnh sửa
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem variant="destructive" onClick={() => setOpen({ type: "delete", account: a })}>
                        <Trash2Icon className="size-4" /> Xoá tài khoản
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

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
