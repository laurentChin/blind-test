import * as dotenv from "dotenv";
import { createPool } from "../db/pool.js";
import { listUsers, promoteUser } from "./users.js";

dotenv.config({ quiet: true });

const [command, id] = process.argv.slice(2);
const commands = {
  list: async pool => console.table(await listUsers(pool)),
  promote: async pool => {
    const user = await promoteUser(pool, id);
    console.log(`${user.email} is now ${user.role}`);
  },
};

const pool = createPool();

if (!pool || !commands[command]) {
  console.error(
    pool ? "Usage: user:list | user:promote <uuid>" : "DATABASE_URL is not set"
  );
  process.exit(1);
}

commands[command](pool)
  .catch(err => {
    console.error(err.message || err.code);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
