import fs from "node:fs";
import path from "node:path";
import { and, gte, lt, asc } from "drizzle-orm";
import { db } from "../db";
import { otEntries } from "../db/schema";
import { buildExportWorkbook } from "../lib/export";

const MONTH = process.argv[2] ?? "2026-05";
const OUT_DIR = path.resolve(process.cwd(), "out");
const OUT_FILE = path.join(OUT_DIR, `OT_Request_${MONTH}.xlsx`);

function monthBounds(month: string): { start: string; end: string } {
  const [y, m] = month.split("-").map(Number);
  const startDate = new Date(Date.UTC(y, m - 1, 1));
  const endDate = new Date(Date.UTC(y, m, 1));
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  return { start: fmt(startDate), end: fmt(endDate) };
}

async function main() {
  if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });

  const { start, end } = monthBounds(MONTH);
  const rows = await db
    .select()
    .from(otEntries)
    .where(and(gte(otEntries.date, start), lt(otEntries.date, end)))
    .orderBy(asc(otEntries.date), asc(otEntries.startTime));

  console.log(`> ${rows.length} entries for ${MONTH}`);
  const workbook = await buildExportWorkbook(rows, {
    userName: process.env.OT_USER_NAME ?? "Marc Codrington",
  });
  await workbook.xlsx.writeFile(OUT_FILE);
  console.log(`> wrote ${OUT_FILE}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
