/* Tạo (hoặc đặt lại mật khẩu) tài khoản quản trị.
 *   node scripts/create-admin.mjs --local            D1 local
 *   node scripts/create-admin.mjs --remote           D1 trên Cloudflare
 *   Tuỳ chọn: --user=ten  (mặc định admin). Mật khẩu: biến ADMIN_PASSWORD, bỏ trống = sinh ngẫu nhiên. */
import { execFileSync } from "node:child_process";
import { pbkdf2Sync, randomBytes } from "node:crypto";

const args = process.argv.slice(2);
const target = args.includes("--remote") ? "--remote" : args.includes("--local") ? "--local" : null;
if (!target) {
  console.error("Cần chỉ rõ --local hoặc --remote");
  process.exit(1);
}
const user = args.find((a) => a.startsWith("--user="))?.slice(7) || "admin";
if (!/^[A-Za-z0-9._-]{3,30}$/.test(user)) {
  console.error("Tên đăng nhập 3-30 ký tự (chữ, số, . _ -)");
  process.exit(1);
}
const password = process.env.ADMIN_PASSWORD || randomBytes(12).toString("base64url");
if (password.length < 6) {
  console.error("Mật khẩu tối thiểu 6 ký tự");
  process.exit(1);
}
const salt = randomBytes(16);
const hash = `pbkdf2$100000$${salt.toString("base64")}$${pbkdf2Sync(password, salt, 100000, 32, "sha256").toString("base64")}`;
const sql = `INSERT INTO users (username, password_hash, role, name, active) VALUES ('${user}', '${hash}', 'admin', 'Quản trị', 1)
ON CONFLICT (username) DO UPDATE SET password_hash = excluded.password_hash, role = 'admin', active = 1;
DELETE FROM sessions WHERE username = '${user}';
DELETE FROM login_attempts WHERE username = '${user.toLowerCase()}';`;

execFileSync("pnpm", ["exec", "wrangler", "d1", "execute", "DB", target, "--command", sql, "--yes"], { stdio: "inherit" });
console.log(`\nTài khoản: ${user}\nMật khẩu:  ${password}\nHãy đăng nhập rồi đổi mật khẩu trong Cài đặt.`);
