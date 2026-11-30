import { ROLE } from "./roles.js";

// Written straight to the database: the admin plugin only changes a role on
// behalf of a signed-in administrator, and the first one has to come from
// somewhere.
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function listUsers(pool) {
  const { rows } = await pool.query(
    'SELECT id, email, role, "createdAt" FROM "user" ORDER BY "createdAt"'
  );

  return rows;
}

export async function promoteUser(pool, id) {
  if (!UUID_PATTERN.test(id || "")) {
    throw new Error(`Not a user UUID: ${id ?? "(none)"}`);
  }

  const { rows } = await pool.query(
    'UPDATE "user" SET role = $1, "updatedAt" = now() WHERE id = $2 RETURNING id, email, role',
    [ROLE.ADMINISTRATOR, id]
  );

  if (rows.length === 0) {
    throw new Error(`No user with UUID ${id}`);
  }

  return rows[0];
}
