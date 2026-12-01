import { addDays, daysBetween, isDate, todayStr } from "../date";

export type RevenueEntry = {
  id: string; date: string; service: string; account: string; customer: string; amount: number; type: "new" | "renew";
};

const LIMIT = 50;

/** Thống kê doanh thu trong khoảng [from, to] (bỏ trống = không giới hạn). */
export async function revenueReport(db: D1Database, fromRaw: string, toRaw: string) {
  const from = isDate(fromRaw) ? fromRaw : "";
  const to = isDate(toRaw) ? toRaw : "";
  const where = "WHERE (?1 = '' OR date >= ?1) AND (?2 = '' OR date <= ?2)";
  const q = (sql: string) => db.prepare(sql).bind(from, to);

  const [summary, days, services, rows] = await db.batch<Record<string, unknown>>([
    q(`SELECT coalesce(sum(amount),0) AS total, count(*) AS count, coalesce(sum(type='renew'),0) AS renew,
         min(date) AS lo, max(date) AS hi FROM revenue ${where}`),
    q(`SELECT date, sum(amount) AS amount, count(*) AS count FROM revenue ${where} GROUP BY date`),
    q(`SELECT coalesce(nullif(service,''),'(Khác)') AS service, sum(amount) AS amount, count(*) AS count
         FROM revenue ${where} GROUP BY 1 ORDER BY amount DESC`),
    q(`SELECT id, date, service, account, customer, amount, type FROM revenue ${where}
         ORDER BY date DESC, created_at DESC LIMIT ${LIMIT}`),
  ]);

  const s = summary.results[0] as { total: number; count: number; renew: number; lo: string | null; hi: string | null };
  const today = todayStr();
  const lo = from || s.lo || today;
  const hi = to || s.hi || today;
  const monthly = !from || !to || daysBetween(lo, hi) > 62;

  const buckets = new Map<string, { amount: number; count: number }>();
  for (const d of days.results as { date: string; amount: number; count: number }[]) {
    const key = monthly ? d.date.slice(0, 7) : d.date;
    const b = buckets.get(key) ?? { amount: 0, count: 0 };
    buckets.set(key, { amount: b.amount + d.amount, count: b.count + d.count });
  }
  const keys: string[] = [];
  if (monthly) {
    let [y, m] = lo.split("-").map(Number);
    const [ey, em] = hi.split("-").map(Number);
    while (keys.length < 240 && (y < ey || (y === ey && m <= em))) {
      keys.push(`${y}-${String(m).padStart(2, "0")}`);
      if (++m > 12) { m = 1; y++; }
    }
  } else {
    for (let d = lo; d <= hi && keys.length < 70; d = addDays(d, 1)) keys.push(d);
  }

  return {
    monthly,
    total: s.total,
    count: s.count,
    renewCount: s.renew,
    newCount: s.count - s.renew,
    avg: s.count ? Math.round(s.total / s.count) : 0,
    series: keys.map((key) => ({ key, ...(buckets.get(key) ?? { amount: 0, count: 0 }) })),
    byService: services.results as { service: string; amount: number; count: number }[],
    rows: rows.results as RevenueEntry[],
    moreRows: Math.max(0, s.count - LIMIT),
  };
}
