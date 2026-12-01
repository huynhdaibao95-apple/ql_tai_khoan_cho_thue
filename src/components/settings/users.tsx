"use client";

import { PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";
import { deleteUserAction, saveUserAction } from "@/app/actions";
import { Confirm } from "@/components/confirm";
import { control, Field, selectControl } from "@/components/field";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import type { Role, UserRow } from "@/lib/types";
import { useAction } from "@/lib/use-action";

type Draft = UserRow & { password: string; isNew: boolean };

function UserForm({ initial, onClose }: { initial: Draft; onClose: () => void }) {
  const [f, setF] = useState(initial);
  const { pending, run } = useAction();
  return (
    <Dialog open onOpenChange={(open) => !open && !pending && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{f.isNew ? "Thêm người dùng" : "Sửa người dùng"}</DialogTitle>
          <DialogDescription>Nhân viên quản lý tài khoản; quản trị viên xem thêm doanh thu và cài đặt.</DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => saveUserAction(f), "Đã lưu người dùng", onClose);
          }}
        >
          <Field label="Tên đăng nhập">
            <Input className={control} required disabled={!f.isNew} autoComplete="off" autoCapitalize="off" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} />
          </Field>
          <Field label="Tên hiển thị"><Input className={control} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="Vai trò">
            <NativeSelect className={selectControl} value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as Role })}>
              <NativeSelectOption value="staff">Nhân viên</NativeSelectOption>
              <NativeSelectOption value="admin">Quản trị viên</NativeSelectOption>
            </NativeSelect>
          </Field>
          <Field label={f.isNew ? "Mật khẩu (từ 6 ký tự)" : "Mật khẩu mới (bỏ trống để giữ nguyên)"}>
            <Input className={control} type="password" required={f.isNew} minLength={6} autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
          </Field>
          <Label className="flex items-center gap-3 py-1">
            <Switch checked={f.active} onCheckedChange={(active) => setF({ ...f, active })} /> Cho phép đăng nhập
          </Label>
          <DialogFooter>
            <Button type="button" variant="outline" size="lg" onClick={onClose} disabled={pending}>Huỷ</Button>
            <Button type="submit" size="lg" disabled={pending}>Lưu người dùng</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function Users({ users, me }: { users: UserRow[]; me: string }) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const { run } = useAction();
  return (
    <section className="grid gap-2 rounded-2xl border bg-card p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-semibold">Người dùng</h2>
        <Button size="lg" onClick={() => setDraft({ username: "", name: "", role: "staff", password: "", active: true, isNew: true })}>
          <PlusIcon /> Thêm người dùng
        </Button>
      </div>
      <ul className="divide-y">
        {users.map((u) => (
          <li key={u.username} className="flex items-center gap-3 py-2">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{u.username}</p>
              <p className="truncate text-sm text-muted-foreground">{u.name}</p>
            </div>
            {!u.active && <StatusBadge tone="red">Đã khoá</StatusBadge>}
            <StatusBadge tone={u.role === "admin" ? "blue" : "gray"}>{u.role === "admin" ? "Quản trị" : "Nhân viên"}</StatusBadge>
            <Button variant="ghost" size="icon-lg" aria-label={`Sửa ${u.username}`} onClick={() => setDraft({ ...u, password: "", isNew: false })}><PencilIcon /></Button>
            <Button variant="ghost" size="icon-lg" aria-label={`Xoá ${u.username}`} disabled={u.username === me} onClick={() => setRemoving(u.username)}><Trash2Icon /></Button>
          </li>
        ))}
      </ul>
      {draft && <UserForm initial={draft} onClose={() => setDraft(null)} />}
      {removing && (
        <Confirm title="Xoá người dùng?" text={`${removing} sẽ không đăng nhập được nữa.`} action="Xoá người dùng"
          onClose={() => setRemoving(null)} onConfirm={() => run(() => deleteUserAction(removing), "Đã xoá")} />
      )}
    </section>
  );
}
