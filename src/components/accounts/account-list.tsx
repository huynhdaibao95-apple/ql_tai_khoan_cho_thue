"use client";

import { CalendarPlusIcon, CopyIcon, KeyRoundIcon, MoreHorizontalIcon, PencilIcon, RefreshCwIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { deleteAccountAction, renewAccountAction } from "@/app/actions";
import { Confirm } from "@/components/confirm";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cycleMonthsOf, fmtDate } from "@/lib/date";
import { money, statusOf } from "@/lib/format";
import type { Account, CustomerSuggestion } from "@/lib/types";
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

export function AccountList({ rows, services, customers = [], today, empty }: {
  rows: Account[]; services: string[]; customers?: CustomerSuggestion[]; today: string; empty: string;
}) {
  const [open, setOpen] = useState<Open>(null);
  const { pending, run } = useAction();
  const close = () => setOpen(null);

  if (!rows.length) {
    return (
      <Card className="px-4 py-12 text-center text-sm text-muted-foreground">
        {empty}
      </Card>
    );
  }

  const quickRenew = (a: Account, cycle: number) =>
    run(() => renewAccountAction(a.id, cycle, a.price ?? 0, today), `Đã gia hạn +${cycle} tháng`);

  const menuFor = (a: Account) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="icon-sm"
          className="size-9 rounded-md text-muted-foreground md:size-8"
          aria-label={`Thao tác: ${a.account}`}
        >
          <MoreHorizontalIcon className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => setOpen({ type: "renew", account: a })}>
          <CalendarPlusIcon className="size-4 text-muted-foreground" /> Gia hạn tuỳ chọn...
        </DropdownMenuItem>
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
  );

  return (
    <>
      {/* Mobile-first Cards (< md) */}
      <div className={cn("grid gap-3 transition-opacity md:hidden", pending && "opacity-60")}>
        {rows.map((a) => {
          const status = statusOf(a, today);
          const cycle = cycleMonthsOf(a.startDate, a.endDate, a.cycleMonths);
          return (
            <Card key={a.id} className="grid gap-3 p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-lexend truncate text-sm font-semibold text-foreground">{a.service}</p>
                  <p className="truncate text-sm text-muted-foreground">{a.account}</p>
                </div>
                <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-border pt-2.5 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">
                    {a.customer || <span className="font-normal text-muted-foreground">Chưa có khách</span>}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {a.phone && <a className="hover:underline" href={`tel:${a.phone}`}>{a.phone}</a>}
                    {a.phone && a.price ? " · " : ""}
                    {a.price ? <span className="font-lexend font-medium text-foreground tabular-nums">{money(a.price)}</span> : ""}
                    {(a.phone || a.price) && a.note ? " · " : ""}
                    {a.note && <span>{a.note}</span>}
                  </p>
                </div>
                <span className="font-lexend text-xs font-medium text-muted-foreground tabular-nums">
                  Hết hạn: {fmtDate(a.endDate) || "—"}
                </span>
              </div>

              <div className="flex items-center gap-2 pt-0.5">
                <Button
                  size="sm"
                  className="h-9 flex-1 rounded-md text-xs font-semibold"
                  disabled={pending}
                  onClick={() => quickRenew(a, cycle)}
                >
                  <RefreshCwIcon className="size-3.5" /> Gia hạn +{cycle}T
                </Button>
                {menuFor(a)}
              </div>
            </Card>
          );
        })}
      </div>

      {/* Desktop Table (>= md) */}
      <Card className={cn("hidden overflow-hidden transition-opacity md:block", pending && "opacity-60")}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Dịch vụ / Tài khoản</TableHead>
              <TableHead>Khách hàng</TableHead>
              <TableHead>Trạng thái / Hết hạn</TableHead>
              <TableHead className="text-end">Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((a) => {
              const status = statusOf(a, today);
              const cycle = cycleMonthsOf(a.startDate, a.endDate, a.cycleMonths);
              return (
                <TableRow key={a.id}>
                  <TableCell className="max-w-[260px]">
                    <p className="font-lexend truncate font-semibold text-foreground">{a.service}</p>
                    <p className="truncate text-sm text-muted-foreground">{a.account}</p>
                  </TableCell>
                  <TableCell className="max-w-[240px]">
                    <p className="truncate font-medium text-foreground">
                      {a.customer || <span className="font-normal text-muted-foreground">Chưa có khách</span>}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {a.phone && <a className="hover:underline" href={`tel:${a.phone}`}>{a.phone}</a>}
                      {a.phone && a.price ? " · " : ""}
                      {a.price ? <span className="font-lexend font-medium text-foreground tabular-nums">{money(a.price)}</span> : ""}
                      {(a.phone || a.price) && a.note ? " · " : ""}
                      {a.note && <span>{a.note}</span>}
                    </p>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <div className="grid justify-items-start gap-1">
                      <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                      <span className="font-lexend text-xs text-muted-foreground tabular-nums">{fmtDate(a.endDate)}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-end whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 rounded-md px-2.5 text-xs font-semibold text-primary hover:bg-accent/60 hover:text-primary"
                        disabled={pending}
                        onClick={() => quickRenew(a, cycle)}
                        title={`Gia hạn nhanh +${cycle} tháng (${a.price ? money(a.price) : "0 đ"})`}
                      >
                        <RefreshCwIcon className="size-3.5" /> Gia hạn +{cycle}T
                      </Button>
                      {menuFor(a)}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>

      {open?.type === "edit" && <AccountForm account={open.account} services={services} customers={customers} today={today} onClose={close} />}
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
