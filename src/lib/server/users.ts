import { hashPassword } from "../password";
import type { UserRow } from "../types";

export type UserInput = UserRow & { password: string; isNew: boolean };

export async function listUsers(db: D1Database) {
  const { results } = await db
    .prepare("SELECT username, name, role, active FROM users ORDER BY username")
    .all<Omit<UserRow, "active"> & { active: number }>();
  return results.map((u) => ({ ...u, active: !!u.active }));
}

const otherAdmins = async (db: D1Database, username: string) =>
  (await db
    .prepare("SELECT count(*) AS n FROM users WHERE role = 'admin' AND active = 1 AND username <> ?")
    .bind(username)
    .first<number>("n")) ?? 0;

export async function saveUser(db: D1Database, input: UserInput, me: string) {
  const username = String(input.username ?? "").trim();
  if (!/^[A-Za-z0-9._-]{3,30}$/.test(username)) throw new Error("Tên đăng nhập 3-30 ký tự (chữ, số, . _ -)");
  const old = await db.prepare("SELECT username FROM users WHERE username = ?").bind(username).first<{ username: string }>();
  if (input.isNew && old) throw new Error("Tên đăng nhập đã tồn tại");
  const password = String(input.password ?? "");
  if ((!old || password) && password.length < 6) throw new Error("Mật khẩu tối thiểu 6 ký tự");
  const role = input.role === "admin" ? "admin" : "staff";
  const active = input.active ? 1 : 0;
  const name = String(input.name ?? "").trim().slice(0, 100) || username;
  if (!(role === "admin" && active) && !(await otherAdmins(db, username))) {
    throw new Error("Phải còn ít nhất 1 quản trị viên đang hoạt động");
  }

  if (!old) {
    await db
      .prepare("INSERT INTO users (username, password_hash, role, name, active) VALUES (?,?,?,?,?)")
      .bind(username, await hashPassword(password), role, name, active)
      .run();
    return;
  }
  const statements = [
    db.prepare("UPDATE users SET role = ?, name = ?, active = ? WHERE username = ?").bind(role, name, active, old.username),
  ];
  if (password) {
    statements.push(
      db.prepare("UPDATE users SET password_hash = ? WHERE username = ?").bind(await hashPassword(password), old.username),
    );
  }
  // đặt lại mật khẩu người khác hoặc khoá tài khoản -> đăng xuất họ
  if (!active || (password && old.username.toLowerCase() !== me.toLowerCase())) {
    statements.push(db.prepare("DELETE FROM sessions WHERE username = ?").bind(old.username));
  }
  await db.batch(statements);
}

export async function deleteUser(db: D1Database, username: string, me: string) {
  if (username.toLowerCase() === me.toLowerCase()) throw new Error("Không thể xoá chính mình");
  if (!(await otherAdmins(db, username))) throw new Error("Phải còn ít nhất 1 quản trị viên đang hoạt động");
  await db.batch([
    db.prepare("DELETE FROM sessions WHERE username = ?").bind(username),
    db.prepare("DELETE FROM users WHERE username = ?").bind(username),
  ]);
}
