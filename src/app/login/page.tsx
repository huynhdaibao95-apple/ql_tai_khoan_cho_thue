import { KeyRoundIcon } from "lucide-react";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/server/auth";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  if (await getUser()) redirect("/");
  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <div className="grid w-full max-w-sm gap-5 rounded-2xl border bg-card p-6">
        <div className="grid justify-items-center gap-2 text-center">
          <span className="grid size-12 place-items-center rounded-2xl bg-primary text-primary-foreground">
            <KeyRoundIcon className="size-6" />
          </span>
          <h1 className="text-xl font-bold tracking-tight">Quản Lý Tài Khoản Thuê</h1>
          <p className="text-sm text-muted-foreground">Đăng nhập để tiếp tục</p>
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
