import { NextRequest, NextResponse } from "next/server";
import { desc, isNull } from "drizzle-orm";
import { db } from "@/db";
import { otEntries } from "@/db/schema";
import { otEntryInput } from "@/lib/validation";
import { minutesBetween } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const includeArchived = req.nextUrl.searchParams.get("includeArchived") === "1";
  const rows = includeArchived
    ? await db.select().from(otEntries).orderBy(desc(otEntries.date), desc(otEntries.id))
    : await db
        .select()
        .from(otEntries)
        .where(isNull(otEntries.submittedAt))
        .orderBy(desc(otEntries.date), desc(otEntries.id));
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = otEntryInput.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const data = parsed.data;
  const minutes = minutesBetween(data.startTime, data.endTime)!;
  const now = Date.now();
  const [inserted] = await db
    .insert(otEntries)
    .values({
      date: data.date,
      startTime: data.startTime,
      endTime: data.endTime,
      hoursMinutes: minutes,
      description: data.description,
      projectTag: data.projectTag,
      createdAt: now,
      updatedAt: now,
    })
    .returning();
  return NextResponse.json(inserted, { status: 201 });
}
