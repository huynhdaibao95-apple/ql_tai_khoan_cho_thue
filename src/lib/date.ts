/* Ngày được lưu dạng chuỗi yyyy-MM-dd theo giờ Việt Nam (so sánh chuỗi được). */
export const TZ = "Asia/Ho_Chi_Minh";

const pad = (n: number) => String(n).padStart(2, "0");
const utc = (s: string) => Date.parse(s + "T00:00:00Z");

export function isDate(s: unknown): s is string {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const t = utc(s);
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === s;
}

/** "yyyy-MM-dd HH:mm:ss" theo giờ Việt Nam. */
export function nowStr(now = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: TZ, dateStyle: "short", timeStyle: "medium" }).format(now);
}

export const todayStr = (now = new Date()) => nowStr(now).slice(0, 10);
export const hourOf = (now = new Date()) => Number(nowStr(now).slice(11, 13));

export const addDays = (s: string, n: number) => new Date(utc(s) + n * 864e5).toISOString().slice(0, 10);
export const daysBetween = (from: string, to: string) => Math.round((utc(to) - utc(from)) / 864e5);

export const lastDayOf = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();

export function addMonths(s: string, n: number) {
  const [y, m, d] = s.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1 + n, 1));
  const ty = t.getUTCFullYear();
  const tm = t.getUTCMonth() + 1;
  return `${ty}-${pad(tm)}-${pad(Math.min(d, lastDayOf(ty, tm)))}`;
}

/** 1 = Thứ 2 ... 7 = Chủ nhật */
export const weekdayOf = (s: string) => new Date(utc(s)).getUTCDay() || 7;

export const fmtDate = (s: string) => (isDate(s) ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : "");

/** Gia hạn cộng vào hạn cũ nếu còn hạn, ngược lại tính từ hôm nay. */
export const renewBase = (endDate: string, today: string) => (isDate(endDate) && endDate >= today ? endDate : today);

/** Ước lượng số tháng chu kỳ từ ngày bắt đầu và ngày hết hạn (mặc định 1 tháng). */
export function cycleMonthsOf(startDate: string, endDate: string, saved?: number | null): number {
  if (saved && Number.isInteger(saved) && saved >= 1 && saved <= 120) return saved;
  if (!isDate(startDate) || !isDate(endDate) || endDate <= startDate) return 1;
  const [y1, m1, d1] = startDate.split("-").map(Number);
  const [y2, m2, d2] = endDate.split("-").map(Number);
  let months = (y2 - y1) * 12 + (m2 - m1);
  if (d2 - d1 >= 25) months += 1;
  else if (d1 - d2 >= 25) months -= 1;
  return Math.min(120, Math.max(1, months));
}

export type RangePreset = "today" | "7d" | "month" | "lastmonth" | "quarter" | "year" | "all";

export function rangeOf(p: RangePreset, today: string): [string, string] {
  const [y, m] = today.split("-").map(Number);
  const ymd = (yy: number, mm: number, dd: number) => `${yy}-${pad(mm)}-${pad(dd)}`;
  switch (p) {
    case "today":
      return [today, today];
    case "7d":
      return [addDays(today, -6), today];
    case "month":
      return [ymd(y, m, 1), ymd(y, m, lastDayOf(y, m))];
    case "lastmonth": {
      const yy = m === 1 ? y - 1 : y;
      const mm = m === 1 ? 12 : m - 1;
      return [ymd(yy, mm, 1), ymd(yy, mm, lastDayOf(yy, mm))];
    }
    case "quarter": {
      const q = Math.floor((m - 1) / 3) * 3 + 1;
      return [ymd(y, q, 1), ymd(y, q + 2, lastDayOf(y, q + 2))];
    }
    case "year":
      return [`${y}-01-01`, `${y}-12-31`];
    default:
      return ["", ""];
  }
}
