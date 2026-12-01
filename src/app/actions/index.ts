"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { AccountInput, ActionResult, Config, Role, SessionUser } from "@/lib/types";
import { fmtDate, nowStr } from "@/lib/date";
import * as accounts from "@/lib/server/accounts";
import * as auth from "@/lib/server/auth";
import { sanitizeConfig, setConfig } from "@/lib/server/config";
import { getDb, getEmail } from "@/lib/server/db";
import * as notify from "@/lib/server/notify";
import * as users from "@/lib/server/users";

/** Kiểm tra đăng nhập / quyền rồi chạy; lỗi trả về cho giao diện hiển thị. */
async function run(role: Role | null, fn: (user: SessionUser) => Promise<string | void>): Promise<ActionResult> {
  const user = await auth.getUser();
  if (!user) redirect("/login");
  if (role === "admin" && user.role !== "admin") return { ok: false, error: "Bạn không có quyền thực hiện thao tác này" };
  try {
    const message = await fn(user);
    revalidatePath("/", "layout");
    return { ok: true, message: message || undefined };
  } catch (e) {
    revalidatePath("/", "layout");
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export async function loginAction(_: string, form: FormData): Promise<string> {
  const username = String(form.get("username") ?? "");
  const password = String(form.get("password") ?? "");
  if (!username.trim() || !password) return "Nhập tài khoản và mật khẩu";
  try {
    await auth.login(username, password, form.get("remember") === "on");
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
  redirect("/");
}

export async function logoutAction() {
  await auth.logout();
  redirect("/login");
}

export async function saveAccountAction(input: AccountInput) {
  return run(null, () => accounts.saveAccount(getDb(), input));
}

export async function renewAccountAction(id: string, months: number, amount: number, date: string) {
  return run(null, async () => {
    const end = await accounts.renewAccount(getDb(), id, months, amount, date);
    return `Đã gia hạn đến ${fmtDate(end)}`;
  });
}

export async function deleteAccountAction(id: string) {
  return run(null, () => accounts.deleteAccount(getDb(), id));
}

export async function importAccountsAction(csvText: string, defaultService: string, months: number) {
  return run(null, async () => {
    const res = await accounts.importAccountsCsv(getDb(), csvText, defaultService, months);
    return `Đã nhập ${res.imported} tài khoản${res.skipped ? ` (bỏ qua ${res.skipped} trùng lặp)` : ""}`;
  });
}

export async function saveConfigAction(cfg: Config) {
  return run("admin", () => setConfig(getDb(), sanitizeConfig(cfg)));
}

export async function testNotifyAction(channel: "email" | "zalo", draft: Config) {
  return run("admin", async () => {
    const cfg = sanitizeConfig(draft);
    const text = `✅ Tin nhắn thử từ ${notify.APP_NAME} - ${nowStr()}`;
    const r =
      channel === "email"
        ? await notify.sendEmail(cfg, `[Thử] ${notify.APP_NAME}`, text, getEmail())
        : await notify.sendZalo(cfg, text);
    await notify.appendLog(getDb(), "test", channel === "email" ? `email (${cfg.emailProvider})` : channel, r.ok ? "OK" : "LỖI", r.ok ? "Gửi thử thành công" : r.error);
    if (!r.ok) throw new Error(r.error);
    return channel === "email" ? "Đã gửi email thử" : "Đã gửi tin Zalo thử";
  });
}

export async function runCheckAction() {
  return run("admin", async () => {
    const r = await notify.runCheck(getDb(), true, new Date(), getEmail());
    if (!r.ok) throw new Error(r.error);
    return r.message;
  });
}

export async function saveUserAction(input: users.UserInput) {
  return run("admin", (me) => users.saveUser(getDb(), input, me.username));
}

export async function deleteUserAction(username: string) {
  return run("admin", (me) => users.deleteUser(getDb(), username, me.username));
}

export async function changePasswordAction(oldPassword: string, newPassword: string) {
  return run(null, (me) => auth.changePassword(me, String(oldPassword), String(newPassword)));
}
