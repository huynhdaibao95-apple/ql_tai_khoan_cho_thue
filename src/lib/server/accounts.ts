import { addDays, addMonths, cycleMonthsOf, isDate, nowStr, renewBase, todayStr } from "../date";
import { normalize } from "../format";
import type { Account, AccountFilter, AccountInput, CustomerSuggestion } from "../types";

type Row = Omit<Account, "startDate" | "endDate" | "cycleMonths"> & {
  start_date: string;
  end_date: string;
  last_notified: string;
  cycle_months: number | null;
};

const FIELDS =
  "id, service, account, password, customer, phone, email, zalo, fb, start_date, end_date, price, status, note, last_notified, cycle_months";

const toAccount = (r: Row): Account => ({
  id: r.id, service: r.service, account: r.account, password: r.password, customer: r.customer,
  phone: r.phone, email: r.email, zalo: r.zalo, fb: r.fb, startDate: r.start_date, endDate: r.end_date,
  price: r.price, status: r.status, note: r.note, cycleMonths: r.cycle_months,
});

export const searchTextOf = (a: Pick<Account, "service" | "account" | "customer" | "phone" | "email" | "fb" | "note">) =>
  normalize([a.service, a.account, a.customer, a.phone, a.email, a.fb, a.note].join(" | "));

export type ListOptions = { filter?: AccountFilter; service?: string; q?: string; page?: number; per?: number };

function where(o: ListOptions, today: string) {
  const cond: string[] = [];
  const args: string[] = [];
  const add = (sql: string, ...values: string[]) => {
    cond.push(sql);
    args.push(...values);
  };
  const active = "status = 'active'";
  // end_date rỗng không được tính là "đã hết hạn"
  switch (o.filter) {
    case "expired": add(`${active} AND end_date <> '' AND end_date < ?`, today); break;
    case "week": add(`${active} AND end_date >= ? AND end_date <= ?`, today, addDays(today, 7)); break;
    case "month8": add(`${active} AND end_date > ? AND end_date <= ?`, addDays(today, 7), addDays(today, 30)); break;
    case "month30": add(`${active} AND end_date >= ? AND end_date <= ?`, today, addDays(today, 30)); break;
    case "ok": add(`${active} AND end_date > ?`, addDays(today, 30)); break;
    case "cancelled": add("status = 'cancelled'"); break;
  }
  if (o.service) add("service = ?", o.service);
  const q = normalize(o.q ?? "");
  if (q) add("instr(search_text, ?) > 0", q);
  return { sql: cond.length ? " WHERE " + cond.join(" AND ") : "", args };
}

export async function listAccounts(db: D1Database, o: ListOptions) {
  const per = Math.min(50, Math.max(5, Math.trunc(o.per ?? 20) || 20));
  const w = where(o, todayStr());
  const total = (await db.prepare(`SELECT count(*) AS n FROM accounts${w.sql}`).bind(...w.args).first<number>("n")) ?? 0;
  const pages = Math.max(1, Math.ceil(total / per));
  const page = Math.min(pages, Math.max(1, Math.trunc(o.page ?? 1) || 1));
  const { results } = await db
    .prepare(`SELECT ${FIELDS} FROM accounts${w.sql} ORDER BY end_date, service, id LIMIT ? OFFSET ?`)
    .bind(...w.args, per, (page - 1) * per)
    .all<Row>();
  return { rows: results.map(toAccount), total, page, pages };
}

export async function accountStats(db: D1Database) {
  const t = todayStr();
  const d7 = addDays(t, 7);
  const d30 = addDays(t, 30);
  const row = await db
    .prepare(
      `SELECT
         coalesce(sum(end_date <> '' AND end_date < ?1), 0) AS expired,
         coalesce(sum(end_date >= ?1 AND end_date <= ?2), 0) AS week,
         coalesce(sum(end_date > ?2 AND end_date <= ?3), 0) AS month8,
         coalesce(sum(end_date >= ?1), 0) AS active,
         coalesce(sum(CASE WHEN end_date >= ?1 THEN price END), 0) AS value
       FROM accounts WHERE status = 'active'`,
    )
    .bind(t, d7, d30)
    .first<{ expired: number; week: number; month8: number; active: number; value: number }>();
  return row!;
}

export async function usedServices(db: D1Database) {
  const { results } = await db.prepare("SELECT DISTINCT service FROM accounts ORDER BY service").all<{ service: string }>();
  return results.map((r) => r.service);
}

export async function listCustomers(db: D1Database): Promise<CustomerSuggestion[]> {
  const { results } = await db
    .prepare("SELECT customer, phone, email, zalo, fb FROM accounts WHERE trim(customer) <> '' ORDER BY updated_at DESC, customer")
    .all<CustomerSuggestion>();
  const map = new Map<string, CustomerSuggestion>();
  for (const r of results) {
    const key = normalize(r.customer);
    if (!key) continue;
    const prev = map.get(key);
    if (!prev) {
      map.set(key, r);
    } else {
      map.set(key, {
        customer: prev.customer,
        phone: prev.phone || r.phone,
        email: prev.email || r.email,
        zalo: prev.zalo || r.zalo,
        fb: prev.fb || r.fb,
      });
    }
  }
  return [...map.values()].sort((a, b) => a.customer.localeCompare(b.customer, "vi"));
}

function revenueInsert(db: D1Database, a: Account, amount: number, date: string, type: "new" | "renew") {
  return db
    .prepare(
      "INSERT INTO revenue (id, date, account_id, service, account, customer, amount, type, created_at) VALUES (?,?,?,?,?,?,?,?,?)",
    )
    .bind(crypto.randomUUID(), date, a.id, a.service, a.account, a.customer, amount, type, nowStr());
}

function parseMoney(v: unknown) {
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0 || n > 1e12) throw new Error("Số tiền không hợp lệ");
  return Math.round(n);
}

export async function saveAccount(db: D1Database, input: AccountInput) {
  const text = (v: unknown, max = 500) => String(v ?? "").trim().slice(0, max);
  const old = input.id
    ? await db.prepare(`SELECT ${FIELDS} FROM accounts WHERE id = ?`).bind(input.id).first<Row>()
    : null;
  if (input.id && !old) throw new Error("Tài khoản này đã bị xoá");

  const a: Account = {
    id: old?.id ?? crypto.randomUUID(),
    service: text(input.service, 40),
    account: text(input.account, 200),
    password: String(input.password ?? "").slice(0, 200),
    customer: text(input.customer, 200),
    phone: text(input.phone, 50),
    email: text(input.email, 200),
    zalo: text(input.zalo, 200),
    fb: text(input.fb),
    startDate: isDate(input.startDate) ? input.startDate : "",
    endDate: String(input.endDate ?? ""),
    price: String(input.price ?? "").trim() === "" ? null : parseMoney(input.price),
    status: input.status === "cancelled" ? "cancelled" : "active",
    note: text(input.note, 2000),
  };
  if (!a.service || !a.account) throw new Error("Nhập dịch vụ và tài khoản đăng nhập");
  if (!isDate(a.endDate)) throw new Error("Ngày hết hạn không hợp lệ");

  // đổi hạn -> nhắc lại từ đầu
  const lastNotified = old && old.end_date === a.endDate ? old.last_notified : "";
  const cycleMonths =
    old && old.start_date === a.startDate && old.end_date === a.endDate
      ? old.cycle_months
      : cycleMonthsOf(a.startDate, a.endDate, input.cycleMonths);
  const statements = [
    db
      .prepare(
        `INSERT INTO accounts (${FIELDS}, updated_at, search_text) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17,?18)
         ON CONFLICT (id) DO UPDATE SET service=?2, account=?3, password=?4, customer=?5, phone=?6, email=?7, zalo=?8, fb=?9,
           start_date=?10, end_date=?11, price=?12, status=?13, note=?14, last_notified=?15, cycle_months=?16, updated_at=?17, search_text=?18`,
      )
      .bind(
        a.id, a.service, a.account, a.password, a.customer, a.phone, a.email, a.zalo, a.fb,
        a.startDate, a.endDate, a.price, a.status, a.note, lastNotified, cycleMonths, nowStr(), searchTextOf(a),
      ),
  ];
  // bán mới hoặc cập nhật có ghi nhận doanh thu
  if (a.price && a.price > 0) {
    if (!old) {
      statements.push(revenueInsert(db, a, a.price, a.startDate || todayStr(), "new"));
    } else if (input.recordRevenue) {
      const kind = old.end_date && a.endDate > old.end_date ? "renew" : "new";
      statements.push(revenueInsert(db, a, a.price, todayStr(), kind));
    }
  }
  await db.batch(statements);
}

export async function renewAccount(db: D1Database, id: string, months: number, amount: number, date: string) {
  const row = await db.prepare(`SELECT ${FIELDS} FROM accounts WHERE id = ?`).bind(id).first<Row>();
  if (!row) throw new Error("Tài khoản này đã bị xoá");
  if (!Number.isInteger(months) || months < 1 || months > 120) throw new Error("Số tháng từ 1 đến 120");
  const money = parseMoney(amount);
  const a = toAccount(row);
  const endDate = addMonths(renewBase(a.endDate, todayStr()), months);
  const statements = [
    db
      .prepare("UPDATE accounts SET end_date = ?, status = 'active', last_notified = '', cycle_months = ?, updated_at = ? WHERE id = ?")
      .bind(endDate, months, nowStr(), id),
  ];
  if (money > 0) statements.push(revenueInsert(db, a, money, isDate(date) ? date : todayStr(), "renew"));
  await db.batch(statements);
  return endDate;
}

export async function deleteAccount(db: D1Database, id: string) {
  await db.prepare("DELETE FROM accounts WHERE id = ?").bind(id).run();
}

function parseCsvLines(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const s = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (s[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell.trim()); cell = ""; }
    else if (c === "\n") { row.push(cell.trim()); rows.push(row); row = []; cell = ""; }
    else if (c !== "\r") cell += c;
  }
  if (cell || row.length) { row.push(cell.trim()); rows.push(row); }
  return rows.filter((r) => r.some((v) => v !== ""));
}

function parseDateFlex(raw: string): string {
  const s = raw.trim();
  if (!s) return "";
  const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) return `${iso[1]}-${iso[2].padStart(2, "0")}-${iso[3].padStart(2, "0")}`;
  const vn = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (vn) return `${vn[3]}-${vn[2].padStart(2, "0")}-${vn[1].padStart(2, "0")}`;
  return "";
}

function detectService(account: string, fallback: string) {
  const low = normalize(account);
  if (low.includes("capcut")) return "Capcut";
  if (low.includes("chatgpt")) return "ChatGPT";
  if (low.includes("ms365") || low.includes("office")) return "MS365";
  if (low.includes("google ai")) return "Google AI Pro";
  return fallback;
}

export async function importAccountsCsv(
  db: D1Database,
  csvText: string,
  defaultService = "Chưa phân loại",
  months = 12,
) {
  const rows = parseCsvLines(csvText);
  if (rows.length < 2) throw new Error("CSV cần có dòng tiêu đề và ít nhất 1 dòng dữ liệu");
  const headers = rows[0].map((h) => normalize(h));
  const col = (...names: string[]) => headers.findIndex((h) => names.some((n) => h === n || h.includes(n)));

  const iAcc = col("tai khoan", "account");
  const iService = col("dich vu", "service");
  const iStart = col("ngay dang ky", "ngay bat dau", "startdate", "start_date");
  const iEnd = col("ngay het han", "enddate", "end_date");
  const iNote = col("ghi chu", "note");
  const iCustomer = col("khach hang", "customer");
  const iPhone = col("sdt", "so dien thoai", "phone");
  if (iAcc < 0) throw new Error("Không tìm thấy cột 'Tài khoản' hoặc 'account' trong CSV");

  const existing = await db.prepare("SELECT account, start_date FROM accounts").all<{ account: string; start_date: string }>();
  const seen = new Set(existing.results.map((r) => `${r.account.toLowerCase()}|${r.start_date}`));
  const today = todayStr();
  const safeMonths = Math.min(120, Math.max(1, Math.trunc(months) || 12));
  const stmt = db.prepare(
    `INSERT INTO accounts (${FIELDS}, updated_at, search_text) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17,?18)`,
  );

  const batch: D1PreparedStatement[] = [];
  let skipped = 0;
  for (const r of rows.slice(1)) {
    const account = (r[iAcc] ?? "").slice(0, 200);
    if (!account) continue;
    const startDate = iStart >= 0 ? parseDateFlex(r[iStart] ?? "") : today;
    const endRaw = iEnd >= 0 ? parseDateFlex(r[iEnd] ?? "") : "";
    const endDate = endRaw || (isDate(startDate) ? addMonths(startDate, safeMonths) : addMonths(today, safeMonths));
    const key = `${account.toLowerCase()}|${startDate}`;
    if (seen.has(key)) { skipped++; continue; }
    seen.add(key);

    const service = (iService >= 0 && r[iService]) ? r[iService].slice(0, 40) : detectService(account, defaultService);
    const customer = iCustomer >= 0 ? (r[iCustomer] ?? "").slice(0, 200) : "";
    const phone = iPhone >= 0 ? (r[iPhone] ?? "").slice(0, 50) : "";
    const note = iNote >= 0 ? (r[iNote] ?? "").slice(0, 2000) : "";
    const search = searchTextOf({ service, account, customer, phone, email: "", fb: "", note });
    const cycleMonths = cycleMonthsOf(startDate, endDate);
    batch.push(
      stmt.bind(
        crypto.randomUUID(), service, account, "", customer, phone, "", "", "",
        startDate, endDate, null, "active", note, "", cycleMonths, nowStr(), search,
      ),
    );
  }
  if (batch.length) await db.batch(batch);
  return { imported: batch.length, skipped };
}
