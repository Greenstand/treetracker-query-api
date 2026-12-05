import { Knex } from 'knex';

// The ids of an organization and of the organizations below it, at each
// depth. A statement that calls getEntityRelationshipChildren itself gets the
// default estimate of 1,000 rows for the function, so the planner plans each
// organization as a large one and compiles the statement with JIT (seconds
// for a small organization). The statements of an organization read the ids
// first with this function, then bind them as one array:
// `organization_id = ANY(CAST(? AS integer[]))`.
export const ORGANIZATION_IDS_SQL =
  'SELECT DISTINCT children.entity_id FROM getEntityRelationshipChildren(?) AS children';

// The same ids for the organization of a map name.
export const MAP_NAME_ORGANIZATION_IDS_SQL =
  'SELECT DISTINCT children.entity_id FROM getEntityRelationshipChildren((SELECT id FROM entity WHERE map_name = ?)) AS children';

async function readIds(
  db: Knex | Knex.Transaction,
  sql: string,
  binding: number | string,
): Promise<number[]> {
  const result = await db.raw(sql, [binding]);
  return result.rows.map((row: { entity_id: number }) => Number(row.entity_id));
}

// An unknown organization gives an empty array: a statement with it finds no
// rows, as the function in the statement did.
export function getOrganizationIds(
  db: Knex | Knex.Transaction,
  organizationId: number,
): Promise<number[]> {
  return readIds(db, ORGANIZATION_IDS_SQL, organizationId);
}

// An unknown map name gives an empty array, as for an unknown organization.
export function getMapNameOrganizationIds(
  db: Knex | Knex.Transaction,
  mapName: string,
): Promise<number[]> {
  return readIds(db, MAP_NAME_ORGANIZATION_IDS_SQL, mapName);
}
