// Themes and their tracks, written straight to the database. Every function
// takes the pool first, like users.js, and trusts its caller (the backstage
// API) to have checked who is asking.

const THEME_COLUMNS =
  'theme.id, theme.name, theme.illustration, theme."authorId", theme.locked, theme.highlighted, theme."createdAt", theme."updatedAt"';

export async function listThemes(pool) {
  const { rows } = await pool.query(
    `SELECT ${THEME_COLUMNS}, "user".email AS "authorEmail",
       count(theme_track."trackId")::int AS "trackCount"
     FROM theme
     JOIN "user" ON "user".id = theme."authorId"
     LEFT JOIN theme_track ON theme_track."themeId" = theme.id
     GROUP BY theme.id, "user".email
     ORDER BY theme.name`
  );

  return rows;
}

// What anyone may know of the themes: nothing about who made them. A locked
// theme with no track has nothing to play, so it is left out.
export async function listPublicThemes(pool) {
  const { rows } = await pool.query(
    `SELECT theme.id, theme.name, theme.illustration, theme.locked,
       theme.highlighted
     FROM theme
     WHERE NOT theme.locked OR EXISTS
       (SELECT 1 FROM theme_track WHERE theme_track."themeId" = theme.id)
     ORDER BY theme.name`
  );

  return rows;
}

export async function getTheme(pool, id) {
  const { rows } = await pool.query(
    `SELECT ${THEME_COLUMNS}, "user".email AS "authorEmail"
     FROM theme JOIN "user" ON "user".id = theme."authorId"
     WHERE theme.id = $1`,
    [id]
  );

  if (rows.length === 0) {
    return null;
  }

  const { rows: tracks } = await pool.query(
    `SELECT track.id, track.title, track.performers, track.year,
       track."audioIds"
     FROM theme_track JOIN track ON track.id = theme_track."trackId"
     WHERE theme_track."themeId" = $1
     ORDER BY theme_track."addedAt" DESC, track.title`,
    [id]
  );

  return { ...rows[0], tracks };
}

export async function createTheme(
  pool,
  { name, illustration, authorId, locked = false, highlighted = false }
) {
  const { rows } = await pool.query(
    `INSERT INTO theme (name, illustration, "authorId", locked, highlighted)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id`,
    [name, illustration, authorId, locked, highlighted]
  );

  return getTheme(pool, rows[0].id);
}

// Only the fields given change.
export async function updateTheme(
  pool,
  id,
  { name, illustration, locked, highlighted }
) {
  const { rowCount } = await pool.query(
    `UPDATE theme SET
       name = COALESCE($2, name),
       illustration = CASE WHEN $3::boolean THEN $4 ELSE illustration END,
       locked = COALESCE($5, locked),
       highlighted = COALESCE($6, highlighted),
       "updatedAt" = now()
     WHERE id = $1`,
    [
      id,
      name ?? null,
      illustration !== undefined,
      illustration ?? null,
      locked ?? null,
      highlighted ?? null,
    ]
  );

  return rowCount === 0 ? null : getTheme(pool, id);
}

export async function deleteTheme(pool, id) {
  return withTransaction(pool, async client => {
    const { rowCount } = await client.query("DELETE FROM theme WHERE id = $1", [
      id,
    ]);
    await deleteOrphanTracks(client);

    return rowCount > 0;
  });
}

// The same title, performers and year is the same track, whichever theme it
// is added to first.
export async function addTrack(pool, themeId, { title, performers, year }) {
  return withTransaction(pool, async client => {
    const { rowCount } = await client.query(
      'UPDATE theme SET "updatedAt" = now() WHERE id = $1',
      [themeId]
    );

    if (rowCount === 0) {
      return null;
    }

    const { rows } = await client.query(
      `INSERT INTO track (title, performers, year) VALUES ($1, $2, $3)
       ON CONFLICT (title, performers, year)
         DO UPDATE SET title = EXCLUDED.title
       RETURNING id, title, performers, year, "audioIds"`,
      [title, performers, year]
    );
    await client.query(
      `INSERT INTO theme_track ("themeId", "trackId") VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [themeId, rows[0].id]
    );

    return rows[0];
  });
}

// Only the fields given change. A track is shared: every theme holding it
// sees the change. `audioIds` is merged provider by provider, null removing
// one. Resolves to false when another track already has the new title,
// performers and year.
export async function updateTrack(
  pool,
  themeId,
  trackId,
  { title, performers, audioIds = {} }
) {
  const removed = Object.keys(audioIds).filter(key => audioIds[key] === null);
  const added = Object.fromEntries(
    Object.entries(audioIds).filter(([, value]) => value !== null)
  );

  try {
    return await withTransaction(pool, async client => {
      const { rows } = await client.query(
        `UPDATE track SET
           title = COALESCE($3, title),
           performers = COALESCE($4, performers),
           "audioIds" = ("audioIds" - $5::text[]) || $6::jsonb
         WHERE id = $2 AND EXISTS
           (SELECT 1 FROM theme_track
            WHERE "themeId" = $1 AND "trackId" = $2)
         RETURNING id, title, performers, year, "audioIds"`,
        [
          themeId,
          trackId,
          title ?? null,
          performers ?? null,
          removed,
          JSON.stringify(added),
        ]
      );

      if (rows.length === 0) {
        return null;
      }

      await client.query(
        `UPDATE theme SET "updatedAt" = now() WHERE id IN
           (SELECT "themeId" FROM theme_track WHERE "trackId" = $1)`,
        [trackId]
      );

      return rows[0];
    });
  } catch (err) {
    // unique_violation
    if (err.code === "23505") {
      return false;
    }

    throw err;
  }
}

export async function removeTrack(pool, themeId, trackId) {
  return withTransaction(pool, async client => {
    const { rowCount } = await client.query(
      'DELETE FROM theme_track WHERE "themeId" = $1 AND "trackId" = $2',
      [themeId, trackId]
    );

    if (rowCount > 0) {
      await client.query('UPDATE theme SET "updatedAt" = now() WHERE id = $1', [
        themeId,
      ]);
      await deleteOrphanTracks(client);
    }

    return rowCount > 0;
  });
}

// A track no theme holds any more is of no use to anyone.
function deleteOrphanTracks(client) {
  return client.query(
    `DELETE FROM track WHERE NOT EXISTS
       (SELECT 1 FROM theme_track WHERE theme_track."trackId" = track.id)`
  );
}

async function withTransaction(pool, work) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
