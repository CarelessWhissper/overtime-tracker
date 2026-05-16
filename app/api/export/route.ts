import { NextRequest, NextResponse } from "next/server";
import { and, gte, lt, asc } from "drizzle-orm";
import { db } from "@/db";
import { otEntries } from "@/db/schema";
import { monthParam } from "@/lib/validation";
import { buildExportWorkbook } from "@/lib/export";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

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

  const rows = await db
    .select()
    .from(otEntries)
    .where(and(gte(otEntries.date, start), lt(otEntries.date, end)))
    .orderBy(asc(otEntries.date), asc(otEntries.startTime));

  try {
    const workbook = await buildExportWorkbook(rows, {
      userName: process.env.OT_USER_NAME ?? "Marc Codrington",
    });
    const buffer = (await workbook.xlsx.writeBuffer()) as ArrayBuffer;
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="OT_Request_${month}.xlsx"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Export failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
