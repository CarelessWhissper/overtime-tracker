import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import fs from "node:fs";
import path from "node:path";

const MIGRATIONS_DIR = path.resolve(process.cwd(), "db/migrations");

function resolveUrl(): string {
  const env = process.env.TURSO_DATABASE_URL;
  if (env && env.length > 0) return env;
  const dir = path.resolve(process.cwd(), "data");
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return `file:${path.join(dir, "ot.db")}`;
}

const url = resolveUrl();
const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
const db = drizzle(client);

console.log(`> migrating ${url} using ${MIGRATIONS_DIR}`);
await migrate(db, { migrationsFolder: MIGRATIONS_DIR });
console.log("> migrations applied");
client.close();
