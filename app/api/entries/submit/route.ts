import { NextRequest, NextResponse } from "next/server";
import { and, gte, lt, isNull } from "drizzle-orm";
import { db } from "@/db";
import { otEntries } from "@/db/schema";
import { monthParam } from "@/lib/validation";

export const dynamic = "force-dynamic";

function monthBounds(month: string): { start: string; end: string } {
  const [y, m] = month.split("-").map(Number);
  const startDate = new Date(Date.UTC(y, m - 1, 1));
  const endDate = new Date(Date.UTC(y, m, 1));
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  return { start: fmt(startDate), end: fmt(endDate) };
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = monthParam.safeParse(body?.month);
  if (!parsed.success) {
    return NextResponse.json({ error: "month must be YYYY-MM" }, { status: 400 });
  }
  const month = parsed.data;
  const { start, end } = monthBounds(month);

  const stamped = await db
    .update(otEntries)
    .set({ submittedAt: Date.now(), updatedAt: Date.now() })
    .where(
      and(
        gte(otEntries.date, start),
        lt(otEntries.date, end),
        isNull(otEntries.submittedAt),
      ),
    )
    .returning({ id: otEntries.id });

  return NextResponse.json({ month, count: stamped.length });
}
