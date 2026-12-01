/* Chuyển dữ liệu từ Google Sheet cũ sang SQL cho D1.
 * Trong Google Sheet: mở từng sheet > Tệp > Tải xuống > CSV, đặt tên Accounts.csv, Revenue.csv, Config.csv.
 *   node scripts/import-sheet.mjs <thư-mục-chứa-csv> [file.sql]
 *   pnpm exec wrangler d1 execute DB --remote --file=import.sql
 * Người dùng không chuyển được (khác thuật toán băm mật khẩu): tạo lại bằng create-admin hoặc trong Cài đặt. */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { join } from "node:path";

const [dir, out = "import.sql"] = process.argv.slice(2);
if (!dir) {
  console.error("Cách dùng: node scripts/import-sheet.mjs <thư-mục-chứa-csv> [file.sql]");
  process.exit(1);
}

function parseCsv(text) {
  const rows = [];
  let row = [], cell = "", quoted = false;
  const s = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (s[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (c !== "\r") cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head = [], ...body] = rows;
  return body
    .filter((r) => r.some((v) => v !== ""))
    .map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), r[i] ?? ""])));
}

const read = (name) => {
  const p = join(dir, name + ".csv");
  return existsSync(p) ? parseCsv(readFileSync(p, "utf8")) : [];
};
const q = (v) => (v == null ? "NULL" : typeof v === "number" ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const insert = (table, o) =>
  `INSERT OR REPLACE INTO ${table} (${Object.keys(o).join(", ")}) VALUES (${Object.values(o).map(q).join(", ")});`;
const normalize = (s) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").replace(/đ/gi, "d").toLowerCase().trim();
const warnings = [];
/** Nhận yyyy-MM-dd hoặc dd/MM/yyyy. */
const date = (v, where) => {
  const s = String(v || "").trim();
  if (!s) return "";
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const vn = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (vn) return `${vn[3]}-${vn[2].padStart(2, "0")}-${vn[1].padStart(2, "0")}`;
  warnings.push(`${where}: không hiểu ngày "${s}"`);
  return "";
};
const amount = (v) => {
  const digits = String(v ?? "").replace(/[^\d]/g, "");
  return digits ? Number(digits) : null;
};

const sql = [];
const accounts = read("Accounts");
for (const [i, a] of accounts.entries()) {
  const where = `Accounts dòng ${i + 2}`;
  const base = {};
  for (const k of ["service", "account", "password", "customer", "phone", "email", "zalo", "fb", "note"]) base[k] = a[k] ?? "";
  sql.push(insert("accounts", {
    id: a.id || randomUUID(),
    ...base,
    start_date: date(a.startDate, where),
    end_date: date(a.endDate, where),
    price: amount(a.price),
    status: a.status === "cancelled" ? "cancelled" : "active",
    last_notified: a.lastNotified ?? "",
    updated_at: a.updatedAt ?? "",
    search_text: normalize(["service", "account", "customer", "phone", "email", "fb", "note"].map((k) => base[k]).join(" | ")),
  }));
}
let revenueCount = 0;
for (const [i, r] of read("Revenue").entries()) {
  const d = date(r.date, `Revenue dòng ${i + 2}`);
  const money = amount(r.amount);
  if (!d || !money) continue;
  revenueCount++;
  sql.push(insert("revenue", {
    id: r.id || randomUUID(), date: d, account_id: r.accountId ?? "", service: r.service ?? "", account: r.account ?? "",
    customer: r.customer ?? "", amount: money, type: r.type === "renew" ? "renew" : "new", note: r.note ?? "",
    created_at: r.createdAt || d + " 00:00:00",
  }));
}
for (const c of read("Config")) if (c.key) sql.push(insert("config", { key: c.key, value: c.value }));

if (!sql.length) {
  console.error("Không tìm thấy dữ liệu trong " + dir);
  process.exit(1);
}
writeFileSync(out, sql.join("\n") + "\n");
console.log(`Đã ghi ${out}: ${accounts.length} tài khoản, ${revenueCount} giao dịch.`);
if (warnings.length) console.warn("Cảnh báo:\n  " + warnings.join("\n  "));
