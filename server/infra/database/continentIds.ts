import { Knex } from 'knex';

// The condition that a row of the region table is a continent.
export const CONTINENT_TYPE_CHECK =
  "region.type_id IN (SELECT region_type.id FROM region_type WHERE region_type.type = 'continents')";

// The ids of the continent rows of the region table. The region table has no
// index on type_id, so this read scans the whole table.
export const CONTINENT_IDS_SQL = `
  SELECT region.id
  FROM region
  WHERE ${CONTINENT_TYPE_CHECK}
  ORDER BY region.id`;

// The process keeps the ids for this time, then reads them again. The
// continent rows change seldom; a new continent row is counted after this
// time at the latest. A continent row that is gone or changed its type is
// found at once by the check of the count (continent_rows), which makes the
// method read the ids again.
export const CONTINENT_IDS_MAX_AGE_MS = 60 * 60 * 1000;

let cache: { ids: number[]; readAt: number } | undefined;
let pendingRead: Promise<number[]> | undefined;

async function readContinentIds(
  db: Knex | Knex.Transaction,
): Promise<number[]> {
  try {
    const result = await db.raw(CONTINENT_IDS_SQL);
    const ids = result.rows.map((row: { id: number }) => Number(row.id));
    cache = { ids, readAt: Date.now() };
    return ids;
  } finally {
    // A failed read is not kept: the next call reads again.
    pendingRead = undefined;
  }
}

// Calls at the same time share one read of the ids.
export async function getContinentIds(
  db: Knex | Knex.Transaction,
): Promise<number[]> {
  if (cache && Date.now() - cache.readAt < CONTINENT_IDS_MAX_AGE_MS) {
    return cache.ids;
  }
  pendingRead ??= readContinentIds(db);
  return pendingRead;
}

export function forgetContinentIds(): void {
  cache = undefined;
}
