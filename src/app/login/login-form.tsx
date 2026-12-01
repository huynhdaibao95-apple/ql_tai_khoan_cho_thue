"use client";

import { useActionState, useState } from "react";
import { loginAction } from "@/app/actions";
import { control, Field } from "@/components/field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm() {
  const [error, action, pending] = useActionState(loginAction, "");
  // giữ giá trị đã nhập khi đăng nhập sai (React tự reset form sau action)
  const [username, setUsername] = useState("");
  const [remember, setRemember] = useState(true);
  return (
    <form action={action} className="grid gap-3">
      <Field label="Tài khoản">
        <Input className={control} name="username" autoComplete="username" autoCapitalize="off" required value={username} onChange={(e) => setUsername(e.target.value)} />
      </Field>
      <Field label="Mật khẩu">
        <Input className={control} name="password" type="password" autoComplete="current-password" required />
      </Field>
      <Label className="flex items-center gap-2 py-1 font-normal">
        <Checkbox name="remember" checked={remember} onCheckedChange={(v) => setRemember(v === true)} />
        Ghi nhớ đăng nhập 30 ngày
      </Label>
      {error && <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-destructive">{error}</p>}
      <Button type="submit" size="lg" className="h-10" disabled={pending}>{pending ? "Đang đăng nhập..." : "Đăng nhập"}</Button>
    </form>
  );
}
