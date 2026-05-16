// One-time import: copies rows from the local SQLite file (./data/ot.db) into
// the Turso DB pointed to by TURSO_DATABASE_URL + TURSO_AUTH_TOKEN.
//
// Usage (PowerShell):
//   $env:TURSO_DATABASE_URL="libsql://<your-db>.turso.io"
//   $env:TURSO_AUTH_TOKEN="<token>"
//   npx tsx scripts/import-to-turso.ts
//
// Run AFTER applying migrations against the Turso DB so the table exists.

import { createClient } from "@libsql/client";
import path from "node:path";

const LOCAL_PATH = path.resolve(process.cwd(), "data", "ot.db");

const tursoUrl = process.env.TURSO_DATABASE_URL;
const tursoToken = process.env.TURSO_AUTH_TOKEN;
if (!tursoUrl) {
  console.error("TURSO_DATABASE_URL is not set");
  process.exit(1);
}

const src = createClient({ url: `file:${LOCAL_PATH}` });
const dst = createClient({ url: tursoUrl, authToken: tursoToken });

const rows = (
  await src.execute(
    "SELECT date, start_time, end_time, hours_minutes, description, project_tag, created_at, updated_at, submitted_at FROM ot_entries ORDER BY id",
  )
).rows;

console.log(`> read ${rows.length} row(s) from ${LOCAL_PATH}`);

if (rows.length === 0) {
  console.log("> nothing to import");
  src.close();
  dst.close();
  process.exit(0);
}

const existing = (await dst.execute("SELECT COUNT(*) AS n FROM ot_entries")).rows[0]
  ?.n as number | bigint | undefined;
if (existing && Number(existing) > 0) {
  console.error(
    `> refusing to import: Turso DB already has ${existing} row(s). Clear it first or import into an empty DB.`,
  );
  src.close();
  dst.close();
  process.exit(1);
}

await dst.batch(
  rows.map((r) => ({
    sql: "INSERT INTO ot_entries (date, start_time, end_time, hours_minutes, description, project_tag, created_at, updated_at, submitted_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    args: [
      r.date,
      r.start_time,
      r.end_time,
      r.hours_minutes,
      r.description,
      r.project_tag,
      r.created_at,
      r.updated_at,
      r.submitted_at,
    ],
  })),
  "write",
);

console.log(`> imported ${rows.length} row(s) into ${tursoUrl}`);
src.close();
dst.close();
