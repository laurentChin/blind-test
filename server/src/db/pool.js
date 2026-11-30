import pg from "pg";
import * as logger from "../logger.js";

// The database is optional for now: the game itself keeps its state in memory,
// and only the backstage (#106) persists anything. Without DATABASE_URL the
// server runs as before.
export function createPool(connectionString = process.env.DATABASE_URL) {
  if (!connectionString) {
    return null;
  }

  const pool = new pg.Pool({ connectionString });

  // An idle client losing its connection (database restart, network cut) emits
  // on the pool; unhandled, it would take the whole game server down.
  pool.on("error", err => logger.error(`database: ${err.message}`));

  return pool;
}

export async function checkConnection(pool) {
  try {
    await pool.query("SELECT 1");
    logger.info("Database connected");
    return true;
  } catch (err) {
    // A refused connection comes as an AggregateError with an empty message.
    logger.error(`Database unreachable: ${err.message || err.code}`);
    return false;
  }
}
