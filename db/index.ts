import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import fs from "node:fs";
import path from "node:path";
import * as schema from "./schema";

// Local dev uses a file URL; production reads TURSO_DATABASE_URL + TURSO_AUTH_TOKEN.
function resolveUrl(): string {
  const env = process.env.TURSO_DATABASE_URL;
  if (env && env.length > 0) return env;
  const dir = path.resolve(process.cwd(), "data");
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return `file:${path.join(dir, "ot.db")}`;
}

const client = createClient({
  url: resolveUrl(),
  authToken: process.env.TURSO_AUTH_TOKEN,
});

export const db = drizzle(client, { schema });
export { schema };
