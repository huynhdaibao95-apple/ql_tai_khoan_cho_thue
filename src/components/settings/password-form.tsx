"use client";

import { useState } from "react";
import { toast } from "sonner";
import { changePasswordAction } from "@/app/actions";
import { control, Field } from "@/components/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAction } from "@/lib/use-action";

const empty = { old: "", next: "", again: "" };

export function PasswordForm() {
  const [pw, setPw] = useState(empty);
  const { pending, run } = useAction();
  const field = (k: keyof typeof empty, label: string) => (
    <Field label={label}>
      <Input
        className={control}
        type="password"
        required
        minLength={k === "old" ? undefined : 6}
        autoComplete={k === "old" ? "current-password" : "new-password"}
        value={pw[k]}
        onChange={(e) => setPw({ ...pw, [k]: e.target.value })}
      />
    </Field>
  );
  return (
    <form
      className="grid gap-3 rounded-2xl border bg-card p-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (pw.next !== pw.again) return void toast.error("Mật khẩu nhập lại không khớp");
        run(() => changePasswordAction(pw.old, pw.next), "Đã đổi mật khẩu", () => setPw(empty));
      }}
    >
      <h2 className="font-semibold">Đổi mật khẩu</h2>
      <div className="grid gap-3 md:grid-cols-3">
        {field("old", "Mật khẩu hiện tại")}
        {field("next", "Mật khẩu mới (từ 6 ký tự)")}
        {field("again", "Nhập lại mật khẩu mới")}
      </div>
      <Button type="submit" size="lg" className="w-fit" disabled={pending}>Đổi mật khẩu</Button>
    </form>
  );
}
