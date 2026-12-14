import { Knex } from 'knex';
import log from 'loglevel';
import {
  getMapNameOrganizationIds,
  getOrganizationIds,
} from './organizationIds';
import Session from './Session';

// The settings of `nearest` (see the README).
const DEFAULT_FILTER_TREE_CAP = 50000;
const DEFAULT_TIME_LIMIT_MS = 5000;
// The error code of PostgreSQL for a stopped statement (query_canceled).
const QUERY_CANCELED = '57014';
// `nearest` at zoom 11 and less: the center of the nearest region of the
// zoom level. The bindings: the zoom level, the longitude, the latitude.
const NEAREST_REGION_CENTER = `
  SELECT ST_AsGeoJSON(centroid) AS st_asgeojson
  FROM active_tree_region
  WHERE zoom_level = ?
  ORDER BY active_tree_region.centroid <-> ST_SetSRID(ST_MakePoint(?, ?), 4326)
  LIMIT 1
`;
// `nearest` at zoom 12 to 14: the nearest cluster. The bindings: the
// longitude, the latitude.
const NEAREST_CLUSTER = `
  SELECT ST_AsGeoJSON(location) AS st_asgeojson
  FROM clusters
  ORDER BY location <-> ST_SetSRID(ST_MakePoint(?, ?), 4326)
  LIMIT 1
`;
const JOIN_PLANTER = 'JOIN planter ON trees.planter_id = planter.id';
// The ids of the organization and of its child organizations, read first
// (see organizationIds.ts), as one array binding.
const ORGANIZATION_IDS = 'planter.organization_id = ANY(CAST(? AS integer[]))';

// An env value of whole digits, or the default.
function readSetting(value: string | undefined, fallback: number): number {
  return value !== undefined && /^\d+$/.test(value) ? Number(value) : fallback;
}

// The filters of a request. `joins`, `conditions` and `bindings` are for the
// read of the trees in the order of their distance. `planters` is only for
// one planter, organization or map name filter: the SQL of the planters of
// that filter, for the first read of their trees.
type Binding = string | number | number[];
type TreeFilter = {
  joins: string[];
  conditions: string[];
  bindings: Binding[];
  planters?: { sql: string; binding: Binding };
};

// An organization or map name filter first reads the ids of the
// organization and of its child organizations with `trx`.
async function treeFilter(trx: Knex.Transaction, params): Promise<TreeFilter> {
  const filter: TreeFilter = { joins: [], conditions: [], bindings: [] };
  let planters: TreeFilter['planters'];
  if (params.wallet_id) {
    filter.joins.push(
      'JOIN wallet.token ON trees.uuid = wallet.token.capture_id::text JOIN wallet.wallet ON wallet.token.wallet_id = wallet.wallet.id',
    );
    filter.conditions.push(
      /[0-9a-f-]{36}/.test(params.wallet_id)
        ? 'wallet.token.wallet_id = ?'
        : 'wallet.wallet.name = ?',
    );
    filter.bindings.push(params.wallet_id);
  }
  if (params.planter_id) {
    const planterId = parseInt(params.planter_id);
    filter.conditions.push('trees.planter_id = ?');
    filter.bindings.push(planterId);
    planters = { sql: 'SELECT CAST(? AS integer) AS id', binding: planterId };
  }
  if (params.organization_id || params.map_name) {
    filter.joins.push(JOIN_PLANTER);
  }
  if (params.organization_id) {
    const organizationIds = await getOrganizationIds(
      trx,
      parseInt(params.organization_id),
    );
    filter.conditions.push(ORGANIZATION_IDS);
    filter.bindings.push(organizationIds);
    planters = {
      sql: `SELECT planter.id FROM planter WHERE ${ORGANIZATION_IDS}`,
      binding: organizationIds,
    };
  }
  if (params.map_name) {
    const organizationIds = await getMapNameOrganizationIds(
      trx,
      params.map_name,
    );
    filter.conditions.push(ORGANIZATION_IDS);
    filter.bindings.push(organizationIds);
    planters = {
      sql: `SELECT planter.id FROM planter WHERE ${ORGANIZATION_IDS}`,
      binding: organizationIds,
    };
  }
  if (filter.conditions.length === 1 && !params.wallet_id) {
    filter.planters = planters;
  }
  return filter;
}

// The GeoJSON point of the first row, or null when there is no row.
function firstPoint(rows: { st_asgeojson: string | null }[]): unknown {
  return rows.length > 0 && rows[0].st_asgeojson
    ? JSON.parse(rows[0].st_asgeojson)
    : null;
}

export default class GisRepository {
  session: Session;

  constructor(session: Session) {
    this.session = session;
  }

  async getNearest(params): Promise<unknown> {
    let { zoom_level, lng, lat } = params;
    zoom_level = parseInt(zoom_level);
    lng = parseFloat(lng);
    lat = parseFloat(lat);
    if (zoom_level >= 15) {
      return this.getNearestTree(lng, lat, params);
    }
    const [sql, bindings] =
      zoom_level <= 11
        ? [NEAREST_REGION_CENTER, [zoom_level, lng, lat]]
        : [NEAREST_CLUSTER, [lng, lat]];
    return this.withTimeLimit(async (trx) => {
      const result = await trx.raw(sql, bindings);
      return firstPoint(result.rows);
    });
  }

  // The nearest tree at zoom 15 and more. One planter, organization or map
  // name filter with at most `cap` trees gives its exact nearest tree from
  // any distance. Other requests read the trees in the order of their
  // distance, with no box. Each statement stops at the time limit, and the
  // answer is then null.
  private async getNearestTree(
    lng: number,
    lat: number,
    params,
  ): Promise<unknown> {
    const cap = readSetting(
      process.env.NEAREST_FILTER_TREE_CAP,
      DEFAULT_FILTER_TREE_CAP,
    );
    return this.withTimeLimit(async (trx) => {
      const filter = await treeFilter(trx, params);
      const joinsSql = filter.joins.join(' ');
      const conditionsSql = filter.conditions
        .map((conditionSql) => `AND ${conditionSql}`)
        .join(' ');
      if (filter.planters) {
        // The trees of the filter first, up to the cap. The planters of the
        // filter are one step (a MATERIALIZED CTE), and the trees of each
        // planter come through the index of trees.planter_id. With a join
        // and a LIMIT, the planner can read the whole trees table instead.
        // A LIMIT with no ORDER BY is enough here: above the cap, the read
        // only counts; below the cap, it reads all trees of the filter.
        const result = await trx.raw(
          `
          WITH filter_planters AS MATERIALIZED (
            ${filter.planters.sql}
          ),
          filter_trees AS MATERIALIZED (
            SELECT planter_trees.estimated_geometric_location
            FROM filter_planters
            CROSS JOIN LATERAL (
              SELECT trees.estimated_geometric_location
              FROM trees
              WHERE trees.planter_id = filter_planters.id
                AND trees.active = true
              LIMIT ?
            ) AS planter_trees
            LIMIT ?
          )
          SELECT
            (SELECT count(*) FROM filter_trees) AS tree_count,
            (
              SELECT ST_AsGeoJSON(filter_trees.estimated_geometric_location)
              FROM filter_trees
              ORDER BY filter_trees.estimated_geometric_location <-> ST_SetSRID(ST_MakePoint(?, ?), 4326)
              LIMIT 1
            ) AS st_asgeojson
          `,
          [filter.planters.binding, cap + 1, cap + 1, lng, lat],
        );
        const row = result.rows[0];
        if (Number(row.tree_count) <= cap) {
          return row.st_asgeojson ? JSON.parse(row.st_asgeojson) : null;
        }
      }
      const ordered = await trx.raw(
        `
        SELECT ST_AsGeoJSON(trees.estimated_geometric_location) AS st_asgeojson
        FROM trees
        ${joinsSql}
        WHERE trees.active = true
          ${conditionsSql}
        ORDER BY trees.estimated_geometric_location <-> ST_SetSRID(ST_MakePoint(?, ?), 4326)
        LIMIT 1
        `,
        [...filter.bindings, lng, lat],
      );
      return firstPoint(ordered.rows);
    });
  }

  // Runs the statements of `search` in one transaction with the time limit
  // of `nearest`. At the limit, the answer is null and the log gets a line.
  private async withTimeLimit(
    search: (trx: Knex.Transaction) => Promise<unknown>,
  ): Promise<unknown> {
    const limitMs = readSetting(
      process.env.NEAREST_TIME_LIMIT_MS,
      DEFAULT_TIME_LIMIT_MS,
    );
    try {
      return await this.session.getDB().transaction(async (trx) => {
        await trx.raw("SELECT set_config('statement_timeout', ?, true)", [
          String(limitMs),
        ]);
        return search(trx);
      });
    } catch (error) {
      if ((error as { code?: unknown }).code !== QUERY_CANCELED) {
        throw error;
      }
      log.warn(`nearest: stopped at the time limit of ${limitMs} ms`);
      return null;
    }
  }
}
