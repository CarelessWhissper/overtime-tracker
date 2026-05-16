import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import fs from "node:fs";
import path from "node:path";

const DB_DIR = path.resolve(process.cwd(), "data");
const DB_PATH = path.join(DB_DIR, "ot.db");
const MIGRATIONS_DIR = path.resolve(process.cwd(), "db/migrations");

if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });

const sqlite = new Database(DB_PATH);
const db = drizzle(sqlite);

console.log(`> migrating ${DB_PATH} using ${MIGRATIONS_DIR}`);
migrate(db, { migrationsFolder: MIGRATIONS_DIR });
console.log("> migrations applied");

sqlite.close();
