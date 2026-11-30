import * as dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { runner } from "node-pg-migrate";

const MIGRATIONS_DIR = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "migrations"
);

// Applies every pending migration and resolves with the ones it ran.
export function migrate(databaseUrl, options = {}) {
  return runner({
    databaseUrl,
    dir: MIGRATIONS_DIR,
    direction: "up",
    migrationsTable: "pgmigrations",
    ...options,
  });
}

if (import.meta.main) {
  dotenv.config();

  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is not set");
    process.exit(1);
  }

  migrate(process.env.DATABASE_URL);
}
