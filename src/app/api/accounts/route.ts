import { NextResponse } from "next/server";
import { accountStats, listAccounts } from "@/lib/server/accounts";
import { getUser } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import type { AccountFilter } from "@/lib/types";

export async function GET(req: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const filter = (searchParams.get("filter") ?? "all") as AccountFilter;
  const service = searchParams.get("service") ?? "";
  const q = searchParams.get("q") ?? "";
  const page = Number(searchParams.get("page")) || 1;
  const per = Number(searchParams.get("per")) || 10;

  const db = getDb();
  const [stats, list] = await Promise.all([
    accountStats(db),
    listAccounts(db, { filter, service, q, page, per }),
  ]);
  return NextResponse.json({ stats, list });
}
