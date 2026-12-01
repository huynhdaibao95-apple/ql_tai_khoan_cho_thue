import { splitList } from "../format";
import type { Config } from "../types";

export const DEFAULTS: Config = {
  services: "MS365, Capcut, Google AI Pro, ChatGPT",
  notifyHour: 8,
  remindDays: "30,14,7,3,1,0",
  weeklyEnabled: true,
  weeklyDay: 1,
  monthlyEnabled: true,
  monthlyDay: 1,
  emailEnabled: true,
  emailProvider: "cloudflare",
  emailTo: "huynhdaibao95@gmail.com",
  emailFrom: "noreply@huynhdaibao.io.vn",
  resendApiKey: "",
  zaloEnabled: false,
  zaloToken: "",
  zaloChatId: "",
  zaloApiBase: "https://bot-api.zaloplatforms.com",
  appUrl: "",
};

export async function getConfig(db: D1Database): Promise<Config> {
  const { results } = await db.prepare("SELECT key, value FROM config").all<{ key: string; value: string }>();
  const raw = new Map(results.map((r) => [r.key, r.value]));
  const cfg: Record<string, string | number | boolean> = { ...DEFAULTS };
  for (const [k, d] of Object.entries(DEFAULTS)) {
    const v = raw.get(k);
    if (v === undefined || v === "") continue;
    if (typeof d === "boolean") cfg[k] = v.toLowerCase() === "true";
    else if (typeof d === "number") cfg[k] = Number.isFinite(Number(v)) ? Number(v) : d;
    else cfg[k] = v;
  }
  return cfg as Config;
}

export function sanitizeConfig(c: Config): Config {
  const clamp = (v: unknown, lo: number, hi: number, d: number) => {
    const n = parseInt(String(v), 10);
    return Number.isNaN(n) ? d : Math.min(hi, Math.max(lo, n));
  };
  const str = (v: unknown) => String(v ?? "").trim().slice(0, 1000);
  const days = String(c.remindDays || "").split(/[,\s;]+/).map((x) => parseInt(x, 10)).filter((x) => !Number.isNaN(x));
  const seen = new Set<string>();
  const services = splitList(c.services)
    .map((x) => x.slice(0, 40))
    .filter((x) => !seen.has(x.toLowerCase()) && seen.add(x.toLowerCase()))
    .slice(0, 50);
  const zaloApiBase = str(c.zaloApiBase) || DEFAULTS.zaloApiBase;
  if (!/^https:\/\//i.test(zaloApiBase)) throw new Error("API base của Zalo phải bắt đầu bằng https://");
  return {
    services: services.length ? services.join(", ") : DEFAULTS.services,
    notifyHour: clamp(c.notifyHour, 0, 23, 8),
    remindDays: (days.length ? days : [7, 1, 0]).join(","),
    weeklyEnabled: !!c.weeklyEnabled,
    weeklyDay: clamp(c.weeklyDay, 1, 7, 1),
    monthlyEnabled: !!c.monthlyEnabled,
    monthlyDay: clamp(c.monthlyDay, 1, 28, 1),
    emailEnabled: !!c.emailEnabled,
    emailProvider: c.emailProvider === "resend" ? "resend" : "cloudflare",
    emailTo: str(c.emailTo),
    emailFrom: str(c.emailFrom) || (c.emailProvider === "resend" ? "onboarding@resend.dev" : DEFAULTS.emailFrom),
    resendApiKey: str(c.resendApiKey),
    zaloEnabled: !!c.zaloEnabled,
    zaloToken: str(c.zaloToken),
    zaloChatId: str(c.zaloChatId),
    zaloApiBase,
    appUrl: str(c.appUrl),
  };
}

export async function setConfig(db: D1Database, cfg: Config) {
  const stmt = db.prepare("INSERT INTO config (key, value) VALUES (?1, ?2) ON CONFLICT (key) DO UPDATE SET value = ?2");
  await db.batch(Object.entries(cfg).map(([k, v]) => stmt.bind(k, String(v))));
}
