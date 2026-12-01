import { NextResponse } from "next/server";
import { rangeOf, todayStr, type RangePreset } from "@/lib/date";
import { getUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { revenueReport } from "@/lib/server/revenue";

export async function GET(req: Request) {
  const user = await getUser();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const preset = searchParams.get("preset") as RangePreset | null;
  const fromParam = searchParams.get("from") ?? "";
  const toParam = searchParams.get("to") ?? "";
  const [from, to] = preset ? rangeOf(preset, todayStr()) : [fromParam, toParam];

  const report = await revenueReport(getDb(), from, to);
  return NextResponse.json({ report, from, to });
}
