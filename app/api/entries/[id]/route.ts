import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { otEntries } from "@/db/schema";
import { otEntryPatch } from "@/lib/validation";
import { minutesBetween } from "@/lib/time";

export const dynamic = "force-dynamic";

function parseId(s: string): number | null {
  const n = Number(s);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: idStr } = await params;
  const id = parseId(idStr);
  if (!id) return NextResponse.json({ error: "invalid id" }, { status: 400 });

  const body = await req.json().catch(() => null);
  const parsed = otEntryPatch.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const [existing] = await db.select().from(otEntries).where(eq(otEntries.id, id));
  if (!existing) return NextResponse.json({ error: "not found" }, { status: 404 });

  const merged = { ...existing, ...parsed.data };
  const minutes = minutesBetween(merged.startTime, merged.endTime);
  if (minutes === null) {
    return NextResponse.json(
      { error: { fieldErrors: { endTime: ["endTime must be after startTime"] } } },
      { status: 400 },
    );
  }

  const [updated] = await db
    .update(otEntries)
    .set({
      date: merged.date,
      startTime: merged.startTime,
      endTime: merged.endTime,
      hoursMinutes: minutes,
      description: merged.description,
      projectTag: merged.projectTag ?? null,
      updatedAt: Date.now(),
    })
    .where(eq(otEntries.id, id))
    .returning();

  return NextResponse.json(updated);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: idStr } = await params;
  const id = parseId(idStr);
  if (!id) return NextResponse.json({ error: "invalid id" }, { status: 400 });

  const result = await db.delete(otEntries).where(eq(otEntries.id, id)).returning();
  if (result.length === 0) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
