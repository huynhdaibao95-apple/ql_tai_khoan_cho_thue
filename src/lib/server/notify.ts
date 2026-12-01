/* Báo cáo hết hạn qua Email (Resend) và Zalo Bot. Chạy từ cron hoặc từ trang Cài đặt. */
import { daysBetween, fmtDate, hourOf, isDate, nowStr, todayStr, weekdayOf } from "../date";
import { splitList } from "../format";
import type { Config, LogRow } from "../types";
import { DEFAULTS, getConfig } from "./config";

export const APP_NAME = "Quản Lý Tài Khoản Thuê";

type Due = {
  id: string; service: string; account: string; customer: string; phone: string;
  end_date: string; last_notified: string; days: number;
};
type SendResult = { ok: true } | { ok: false; error: string };

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

export async function appendLog(db: D1Database, type: string, channel: string, result: string, detail: string) {
  await db.batch([
    db.prepare("INSERT INTO logs (time, type, channel, result, detail) VALUES (?,?,?,?,?)")
      .bind(nowStr(), type, channel, result, detail.slice(0, 500)),
    db.prepare("DELETE FROM logs WHERE id <= (SELECT max(id) FROM logs) - 500"),
  ]);
}

export async function recentLogs(db: D1Database) {
  const { results } = await db.prepare("SELECT * FROM logs ORDER BY id DESC LIMIT 40").all<LogRow>();
  return results;
}

function composeReport(html: boolean, cfg: Config, today: string, groups: [string, Due[]][]) {
  const t = html ? esc : (x: string) => x;
  const b = html ? (x: string) => `<b>${x}</b>` : (x: string) => x;
  const line = (a: Due) => {
    const state = a.days < 0 ? `ĐÃ QUÁ HẠN ${-a.days} ngày` : a.days === 0 ? "HẾT HẠN HÔM NAY" : `còn ${a.days} ngày`;
    return `• ${b(t(a.service))} | ${t(a.account)}${a.customer ? " | KH: " + t(a.customer) : ""}` +
      `${a.phone ? ` (${t(a.phone)})` : ""} | ${fmtDate(a.end_date)} (${state})`;
  };
  const parts = [`📢 ${b(`${APP_NAME} - ${fmtDate(today)}`)}`];
  for (const [title, list] of groups) {
    if (list.length) parts.push(`\n${b(`${title} (${list.length}):`)}\n${list.map(line).join("\n")}`);
  }
  if (cfg.appUrl) parts.push(`\n🔗 ${t(cfg.appUrl)}`);
  return parts.join("\n");
}

export async function sendEmail(cfg: Config, subject: string, text: string): Promise<SendResult> {
  const to = splitList(cfg.emailTo);
  if (!to.length) return { ok: false, error: "Chưa nhập email nhận thông báo" };
  if (!cfg.resendApiKey) return { ok: false, error: "Chưa nhập Resend API key" };
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.resendApiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: cfg.emailFrom, to, subject, text,
        html: `<div style="font:14px/1.6 Arial,sans-serif">${esc(text).replace(/\n/g, "<br>")}</div>`,
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (res.ok) return { ok: true };
    const body = (await res.json().catch(() => ({}))) as { message?: string };
    return { ok: false, error: body.message || `HTTP ${res.status}` };
  } catch (e) {
    return { ok: false, error: message(e) };
  }
}

function chunk(text: string, max: number) {
  const out: string[] = [];
  let cur = "";
  for (const l of text.split("\n")) {
    if (cur && (cur + "\n" + l).length > max) { out.push(cur); cur = l; }
    else cur = cur ? cur + "\n" + l : l;
  }
  if (cur) out.push(cur);
  return out;
}

/** text phải là HTML đã escape. */
export async function sendZalo(cfg: Config, text: string): Promise<SendResult> {
  if (!cfg.zaloToken || !cfg.zaloChatId) return { ok: false, error: "Thiếu Bot Token hoặc Chat ID" };
  try {
    const url = `${(cfg.zaloApiBase || DEFAULTS.zaloApiBase).replace(/\/+$/, "")}/bot${cfg.zaloToken}/sendMessage`;
    const chunks = chunk(text, 1800).map((c, i, all) => (all.length > 1 ? `<b>[Phần ${i + 1}/${all.length}]</b>\n${c}` : c));
    const errors: string[] = [];
    for (const chat of cfg.zaloChatId.split(/[,;\s]+/).filter(Boolean)) {
      for (const part of chunks) {
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chat_id: chat, text: part, parse_mode: "html" }),
          signal: AbortSignal.timeout(15000),
        });
        const body = (await res.json().catch(() => ({}))) as {
          ok?: boolean; error_code?: number; description?: string; message?: string;
        };
        if (res.status !== 200 || body.ok === false) {
          const code = body.error_code || res.status;
          const reason =
            code === 410 ? "Chat ID không hợp lệ (410): kiểm tra đã thêm bot vào nhóm Zalo và Chat ID đúng chưa"
            : code === 404 ? "Bot Token sai (404): token phải có dạng bot_id:secret"
            : body.description || body.message || `HTTP ${res.status}`;
          errors.push(`${chat}: ${reason}`);
          break;
        }
      }
    }
    return errors.length ? { ok: false, error: errors.join("; ") } : { ok: true };
  } catch (e) {
    return { ok: false, error: message(e) };
  }
}

/** force = gửi ngay từ trang Cài đặt: bỏ qua lịch tuần/tháng và dấu "đã nhắc". */
export async function runCheck(db: D1Database, force: boolean, now = new Date()) {
  const cfg = await getConfig(db);
  const today = todayStr(now);
  const { results } = await db
    .prepare(
      `SELECT id, service, account, customer, phone, end_date, last_notified FROM accounts
       WHERE status = 'active' AND end_date <> '' ORDER BY end_date`,
    )
    .all<Omit<Due, "days">>();
  const accounts: Due[] = results
    .filter((a) => isDate(a.end_date))
    .map((a) => ({ ...a, days: daysBetween(today, a.end_date) }));

  const remind = cfg.remindDays.split(",").map(Number);
  const mark = (a: Due) => `${a.days}|${a.end_date}`;
  const due = accounts.filter((a) => remind.includes(a.days) && (force || a.last_notified !== mark(a)));
  const weekly = cfg.weeklyEnabled && (force || weekdayOf(today) === cfg.weeklyDay) ? accounts.filter((a) => a.days <= 7) : [];
  const monthly =
    cfg.monthlyEnabled && (force || Number(today.slice(8)) === cfg.monthlyDay)
      ? accounts.filter((a) => a.days > 7 && a.days <= 30)
      : [];
  const shown = new Set([...weekly, ...monthly].map((a) => a.id));
  const dueOnly = due.filter((a) => !shown.has(a.id));
  const total = dueOnly.length + weekly.length + monthly.length;

  if (!total) {
    if (force) await appendLog(db, "report", "-", "OK", "Không có tài khoản nào cần nhắc");
    return { ok: true as const, message: "Không có tài khoản nào cần nhắc hôm nay" };
  }

  const groups: [string, Due[]][] = [
    ["⏰ Đến mốc nhắc", dueOnly],
    ["📅 Tuần này - hết hạn trong 7 ngày / đã quá hạn", weekly],
    ["🗓 Tháng này - hết hạn trong 8-30 ngày", monthly],
  ];
  const results_: [string, SendResult][] = [];
  if (cfg.emailEnabled) {
    const subject = `[Hết hạn] ${total} tài khoản cần chú ý - ${fmtDate(today)}`;
    results_.push(["email", await sendEmail(cfg, subject, composeReport(false, cfg, today, groups))]);
  }
  if (cfg.zaloEnabled) results_.push(["zalo", await sendZalo(cfg, composeReport(true, cfg, today, groups))]);

  if (!results_.length) {
    await appendLog(db, "report", "-", "BỎ QUA", `Chưa bật kênh thông báo nào (${total} tài khoản cần nhắc)`);
    return { ok: false as const, error: "Chưa bật kênh thông báo nào (Email / Zalo)" };
  }
  for (const [channel, r] of results_) {
    await appendLog(db, "report", channel, r.ok ? "OK" : "LỖI", r.ok ? `${total} tài khoản` : r.error);
  }
  const errors = results_.flatMap(([channel, r]) => (r.ok ? [] : [`${channel}: ${r.error}`])).join(" | ");
  const anyOk = results_.some(([, r]) => r.ok);
  // ghi nhớ mốc đã nhắc, tránh gửi lặp
  if (anyOk && due.length) {
    const stmt = db.prepare("UPDATE accounts SET last_notified = ? WHERE id = ?");
    await db.batch(due.map((a) => stmt.bind(mark(a), a.id)));
  }
  if (!anyOk) return { ok: false as const, error: errors };
  return { ok: true as const, message: `Đã gửi báo cáo ${total} tài khoản${errors ? ` (một phần lỗi: ${errors})` : ""}` };
}

/** Cron chạy mỗi giờ: chỉ làm việc đúng giờ đã cấu hình, mỗi ngày một lần. */
export async function runScheduled(db: D1Database, now: Date) {
  const cfg = await getConfig(db);
  if (hourOf(now) !== cfg.notifyHour) return;
  const claim = await db.prepare("INSERT OR IGNORE INTO cron_runs (day) VALUES (?)").bind(todayStr(now)).run();
  if (!claim.meta.changes) return;
  await db.batch([
    db.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(now.getTime()),
    db.prepare("DELETE FROM login_attempts WHERE expires_at < ?").bind(now.getTime()),
  ]);
  try {
    await runCheck(db, false, now);
  } catch (e) {
    await appendLog(db, "report", "-", "LỖI", message(e));
    throw e;
  }
}
