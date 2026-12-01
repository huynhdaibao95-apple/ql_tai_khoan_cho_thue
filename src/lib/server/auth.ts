import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { hashPassword, verifyPassword } from "../password";
import type { Role, SessionUser } from "../types";
import { getDb } from "./db";

const COOKIE = "tkt_session";
const SESSION_TTL = 12 * 3600;
const REMEMBER_TTL = 30 * 86400;
const MAX_FAILS = 5;
const LOCK_MS = 10 * 60 * 1000;

async function sha256(s: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, "0")).join("");
}

export const getUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  return getDb()
    .prepare(
      `SELECT u.username, u.name, u.role FROM sessions s JOIN users u ON u.username = s.username
       WHERE s.token_hash = ? AND s.expires_at > ? AND u.active = 1`,
    )
    .bind(await sha256(token), Date.now())
    .first<SessionUser>();
});

/** Dùng cho trang: chưa đăng nhập -> /login, thiếu quyền -> trang chủ. */
export async function requireUser(role?: Role) {
  const user = await getUser();
  if (!user) redirect("/login");
  if (role === "admin" && user.role !== "admin") redirect("/");
  return user;
}

export async function login(usernameRaw: string, password: string, remember: boolean) {
  const db = getDb();
  const username = usernameRaw.trim().slice(0, 30);
  const key = username.toLowerCase();
  const now = Date.now();
  // đếm lượt thử trước khi kiểm tra để các yêu cầu song song không vượt giới hạn
  const attempt = await db
    .prepare(
      `INSERT INTO login_attempts (username, fails, expires_at) VALUES (?1, 1, ?2)
       ON CONFLICT (username) DO UPDATE SET
         fails = CASE WHEN expires_at < ?3 THEN 1 ELSE fails + 1 END,
         expires_at = CASE WHEN expires_at < ?3 OR fails < ?4 THEN ?2 ELSE expires_at END
       RETURNING fails`,
    )
    .bind(key, now + LOCK_MS, now, MAX_FAILS)
    .first<{ fails: number }>();
  if (attempt!.fails > MAX_FAILS) throw new Error("Sai quá nhiều lần, vui lòng thử lại sau 10 phút");

  const u = await db
    .prepare("SELECT username, password_hash, active FROM users WHERE username = ?")
    .bind(username)
    .first<{ username: string; password_hash: string; active: number }>();
  if (!u || !u.active || !(await verifyPassword(password, u.password_hash))) {
    throw new Error("Sai tài khoản hoặc mật khẩu");
  }
  await db.prepare("DELETE FROM login_attempts WHERE username = ?").bind(key).run();

  const token = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, "0")).join("");
  const ttl = remember ? REMEMBER_TTL : SESSION_TTL;
  await db
    .prepare("INSERT INTO sessions (token_hash, username, expires_at) VALUES (?,?,?)")
    .bind(await sha256(token), u.username, now + ttl * 1000)
    .run();
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    ...(remember ? { maxAge: ttl } : {}),
  });
}

export async function logout() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await getDb().prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256(token)).run();
  jar.delete(COOKIE);
}

/** Đổi mật khẩu của chính mình, đăng xuất mọi thiết bị khác. */
export async function changePassword(user: SessionUser, oldPassword: string, newPassword: string) {
  if (newPassword.length < 6) throw new Error("Mật khẩu mới tối thiểu 6 ký tự");
  const db = getDb();
  const stored = await db.prepare("SELECT password_hash FROM users WHERE username = ?").bind(user.username).first<string>("password_hash");
  if (!stored || !(await verifyPassword(oldPassword, stored))) throw new Error("Mật khẩu hiện tại không đúng");
  const current = await sha256((await cookies()).get(COOKIE)?.value ?? "");
  await db.batch([
    db.prepare("UPDATE users SET password_hash = ? WHERE username = ?").bind(await hashPassword(newPassword), user.username),
    db.prepare("DELETE FROM sessions WHERE username = ? AND token_hash <> ?").bind(user.username, current),
  ]);
}
