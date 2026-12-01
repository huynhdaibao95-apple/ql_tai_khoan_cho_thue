import { daysBetween, isDate } from "./date";
import type { Account } from "./types";

export const money = (n: number | null | undefined) => (n == null || Number.isNaN(n) ? "" : n.toLocaleString("vi-VN") + "đ");

export const splitList = (s: string) =>
  String(s || "")
    .split(/[,;\n]+/)
    .map((x) => x.trim())
    .filter(Boolean);

/** Chữ thường, bỏ dấu tiếng Việt. */
export const normalize = (s: string) =>
  s.normalize("NFD").replace(/\p{Diacritic}/gu, "").replace(/đ/gi, "d").toLowerCase().trim();

export type Tone = "red" | "amber" | "blue" | "green" | "gray";

export function statusOf(a: Pick<Account, "status" | "endDate">, today: string): { label: string; tone: Tone } {
  if (a.status === "cancelled") return { label: "Đã huỷ", tone: "gray" };
  if (!isDate(a.endDate)) return { label: "Chưa có hạn", tone: "gray" };
  const d = daysBetween(today, a.endDate);
  if (d < 0) return { label: `Quá hạn ${-d} ngày`, tone: "red" };
  if (d === 0) return { label: "Hết hạn hôm nay", tone: "red" };
  return { label: `Còn ${d} ngày`, tone: d <= 7 ? "amber" : d <= 30 ? "blue" : "green" };
}
