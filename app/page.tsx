import { desc, isNull } from "drizzle-orm";
import { db } from "@/db";
import { otEntries } from "@/db/schema";
import { OtTracker } from "@/components/ot-tracker";

export const dynamic = "force-dynamic";

function readDeadlineDay(): number {
  const raw = process.env.OT_DEADLINE_DAY;
  const n = raw ? Number(raw) : 14;
  return Number.isInteger(n) && n >= 1 && n <= 28 ? n : 14;
}

export default async function HomePage() {
  const rows = await db
    .select()
    .from(otEntries)
    .where(isNull(otEntries.submittedAt))
    .orderBy(desc(otEntries.date), desc(otEntries.id));
  return <OtTracker initialEntries={rows} deadlineDay={readDeadlineDay()} />;
}
