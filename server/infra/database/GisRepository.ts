import log from 'loglevel';
import Session from './Session';

// The settings of `nearest` at zoom 15 and more (see the README).
const DEFAULT_FILTER_TREE_CAP = 50000;
const DEFAULT_TIME_LIMIT_MS = 5000;
// The error code of PostgreSQL for a stopped statement (query_canceled).
const QUERY_CANCELED = '57014';
const JOIN_PLANTER = 'JOIN planter ON trees.planter_id = planter.id';
const ORGANIZATION_CHILDREN =
  'planter.organization_id IN (SELECT children.entity_id FROM getEntityRelationshipChildren(?) AS children)';
const MAP_NAME_CHILDREN =
  'planter.organization_id IN (SELECT children.entity_id FROM getEntityRelationshipChildren((SELECT id FROM entity WHERE map_name = ?)) AS children)';

// An env value of whole digits, or the default.
function readSetting(value: string | undefined, fallback: number): number {
  return value !== undefined && /^\d+$/.test(value) ? Number(value) : fallback;
}

// The filters of a request. `joins`, `conditions` and `bindings` are for the
// read of the trees in the order of their distance. `planters` is only for
// one planter, organization or map name filter: the SQL of the planters of
// that filter, for the first read of their trees.
type TreeFilter = {
  joins: string[];
  conditions: string[];
  bindings: (string | number)[];
  planters?: { sql: string; binding: string | number };
};

function treeFilter(params): TreeFilter {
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
    const organizationId = parseInt(params.organization_id);
    filter.conditions.push(ORGANIZATION_CHILDREN);
    filter.bindings.push(organizationId);
    planters = {
      sql: `SELECT planter.id FROM planter WHERE ${ORGANIZATION_CHILDREN}`,
      binding: organizationId,
    };
  }
  if (params.map_name) {
    filter.conditions.push(MAP_NAME_CHILDREN);
    filter.bindings.push(params.map_name);
    planters = {
      sql: `SELECT planter.id FROM planter WHERE ${MAP_NAME_CHILDREN}`,
      binding: params.map_name,
    };
  }
  if (filter.conditions.length === 1 && !params.wallet_id) {
    filter.planters = planters;
  }
  return filter;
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
      return this.getNearestTree(lng, lat, treeFilter(params));
    }
    let sql;
    if (zoom_level <= 11) {
      sql = `
    SELECT
      ST_ASGeoJson(centroid)
    FROM
      active_tree_region
    WHERE 
      zoom_level = ${zoom_level}
    ORDER BY
      active_tree_region.centroid <->
      ST_SetSRID(ST_MakePoint(${lng}, ${lat}),4326)
    LIMIT 1;
    `;
    } else if (zoom_level < 15 && zoom_level > 11) {
      sql = `
  SELECT
    ST_ASGeoJson(location)
  FROM
    clusters
  ORDER BY
    location <->
    ST_SetSRID(ST_MakePoint(${lng}, ${lat}),4326)
  LIMIT 1;
    `;
    }
    const result = await this.session.getDB().raw(sql);
    // {"st_asgeojson":"{\"type\":\"Point\",\"coordinates\":[39.1089215842116,-5.12839483715479]}"}
    return result.rows.length > 0
      ? JSON.parse(result.rows[0].st_asgeojson)
      : null;
  }

  // The nearest tree at zoom 15 and more. One planter, organization or map
  // name filter with at most `cap` trees gives its exact nearest tree from
  // any distance. Other requests read the trees in the order of their
  // distance, with no box. Each statement stops at the time limit, and the
  // answer is then null.
  private async getNearestTree(
    lng: number,
    lat: number,
    filter: TreeFilter,
  ): Promise<unknown> {
    const cap = readSetting(
      process.env.NEAREST_FILTER_TREE_CAP,
      DEFAULT_FILTER_TREE_CAP,
    );
    const limitMs = readSetting(
      process.env.NEAREST_TIME_LIMIT_MS,
      DEFAULT_TIME_LIMIT_MS,
    );
    const joins = filter.joins.join(' ');
    const conditions = filter.conditions
      .map((condition) => `AND ${condition}`)
      .join(' ');
    try {
      return await this.session.getDB().transaction(async (trx) => {
        await trx.raw("SELECT set_config('statement_timeout', ?, true)", [
          String(limitMs),
        ]);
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
        ${joins}
        WHERE trees.active = true
          ${conditions}
        ORDER BY trees.estimated_geometric_location <-> ST_SetSRID(ST_MakePoint(?, ?), 4326)
        LIMIT 1
        `,
          [...filter.bindings, lng, lat],
        );
        return ordered.rows.length > 0
          ? JSON.parse(ordered.rows[0].st_asgeojson)
          : null;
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
