/*
 * The columns that the reads of people and organizations select.
 *
 * They are the columns of the public fields in `models/publicFields.ts`.
 * So the other columns of these tables do not leave the database, and a
 * family name leaves it only as its first letter.
 */

export const PLANTER_COLUMNS: readonly string[] = [
  'id',
  'first_name',
  'last_name',
  'image_url',
  'image_rotation',
  'organization_id',
];

export const ENTITY_COLUMNS: readonly string[] = [
  'id',
  'type',
  'name',
  'map_name',
  'logo_url',
  'website',
];

export const STAKEHOLDER_COLUMNS: readonly string[] = [
  'id',
  'type',
  'org_name',
  'website',
  'logo_url',
  'map',
  'active',
  'created_at',
];

export const GROWER_ACCOUNT_COLUMNS: readonly string[] = [
  'id',
  'organization_id',
  'first_name',
  'last_name',
  'image_url',
  'image_rotation',
  'created_at',
];

export const AGREEMENT_COLUMNS: readonly string[] = [
  'id',
  'type',
  'owner_id',
  'funder_id',
  'growing_organization_id',
  'coordination_team_id',
  'species_agreement_id',
  'consolidation_rule_id',
  'name',
  'description',
  'capture_payment',
  'capture_payment_currency',
  'max_captures',
  'status',
  'created_at',
  'updated_at',
  'opened_at',
  'closed_at',
  'listed',
];

// The SQL value of a column. LEFT counts characters, not bytes.
function valueOf(table: string, column: string): string {
  return column === 'last_name'
    ? // eslint-disable-next-line no-restricted-syntax -- the table is a name of the code, not a value of a request
      `LEFT(${table}.last_name, 1)`
    : `${table}.${column}`;
}

// The select list of `columns` of `table`, for raw SQL.
export function columnsOf(table: string, columns: readonly string[]): string {
  return (
    columns
      // eslint-disable-next-line no-restricted-syntax -- the table and the columns are names of the code, not values of a request
      .map((column) => `${valueOf(table, column)} AS ${column}`)
      .join(', ')
  );
}

// One JSON object with `columns` of `table`, for raw SQL. A row that a left
// join did not find gives NULL, as `row_to_json` does.
export function jsonObjectOf(
  table: string,
  columns: readonly string[],
): string {
  const pairs = columns.map(
    // eslint-disable-next-line no-restricted-syntax -- the table and the columns are names of the code, not values of a request
    (column) => `'${column}', ${valueOf(table, column)}`,
  );
  // eslint-disable-next-line no-restricted-syntax -- the table and the columns are names of the code, not values of a request
  return `CASE WHEN ${table}.id IS NULL THEN NULL ELSE json_build_object(${pairs.join(
    ', ',
  )}) END`;
}
