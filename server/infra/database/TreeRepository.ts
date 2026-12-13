import { Knex } from 'knex';
import FilterOptions from 'interfaces/FilterOptions';
import Tree from 'interfaces/Tree';
import HttpError from 'utils/HttpError';
import BaseRepository from './BaseRepository';
import { getOrganizationIds } from './organizationIds';
import {
  getOrganizationTotal,
  noteWalkFindsTooFew,
} from './organizationTotals';
import Session from './Session';

// capture_id is uuid and trees.uuid is text: cast the text side, or the index
// on capture_id is lost. Legacy rows are not uuids, hence the guard.
const UUID_PATTERN =
  '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
const asUuid = (column: string) =>
  // eslint-disable-next-line no-restricted-syntax -- the column is a name of the code, not a value of a request
  `(CASE WHEN ${column} ~* '${UUID_PATTERN}' THEN ${column}::uuid END)`;

// The ids of the active trees of an organization: the trees that it planted,
// then the trees of the planters of the organization and of its child
// organizations. Each lookup uses an index. One OR across the trees and
// planter tables makes PostgreSQL read the whole trees table. The second
// lookup skips the trees of the first, so no tree shows twice. The bindings:
// :organization_id, and :organization_ids (the organization and its child
// organizations, organizationIds.ts).
const ORGANIZATION_TREE_IDS_SQL = `
      SELECT t.id
      FROM trees t
      WHERE t.planting_organization_id = :organization_id
        AND t.active = true
      UNION ALL
      SELECT t.id
      FROM trees t
      JOIN planter p ON t.planter_id = p.id
      WHERE p.organization_id = ANY(CAST(:organization_ids AS integer[]))
        AND t.active = true
        AND t.planting_organization_id IS DISTINCT FROM :organization_id
    `;

// A large organization has its first trees early in the id order: the
// first 20 trees of organization 178 (3,285,671 trees) come before id
// 313,003. So its page comes faster from one read of trees in id order, with
// the test of the organization as a filter, than from a collect and a sort
// of all its ids (a read of the whole trees table). The walk runs only for a
// total of this size or more: for a small organization the planner would also
// pick it, and it would read most of the table.
export const ORGANIZATION_WALK_MIN_TOTAL = 300000;

// The time limit of a count of an organization in the background
// (organizationTotals.ts). The count of the largest organization takes 4 to
// 12 s on the prod replica.
export const ORGANIZATION_BACKGROUND_COUNT_LIMIT_MS = 30000;

// The walk stops at the id `total * ORGANIZATION_WALK_BOUND_FACTOR`, so a
// large organization whose trees all come late in the id order reads a part
// of the table only. The ids of trees are dense (about one row for each id).
export const ORGANIZATION_WALK_BOUND_FACTOR = 1.5;

// The ids of a page of the trees of an organization, in id order, below
// :bound. The trees of the organization below the bound, in id order, are the
// first part of all its trees in id order, so a full page from this walk is
// the same page as the page of the sorted ids.
const ORGANIZATION_WALK_SQL = `
        SELECT t.id
        FROM trees t
        WHERE t.id < :bound
          AND t.active = true
          AND (
            t.planting_organization_id = :organization_id
            OR t.planter_id IN (
              SELECT p.id
              FROM planter p
              WHERE p.organization_id = ANY(CAST(:organization_ids AS integer[]))
            )
          )
        ORDER BY t.id
        LIMIT :limit
        OFFSET :offset`;

// The rows of a page of trees: `pickedSql` selects the ids of the page, in
// the order of the page; the other tables join only these trees.
const pageOfTreesSql = (pickedSql: string) => `
      SELECT
      trees.*,
      tree_species.id as species_id,
      tree_species.name as species_name,
      region.id as country_id,
      region.name as country_name,
      entity.id as organization_id,
      entity.name as organization_name
      FROM (${pickedSql}
      ) picked
      JOIN trees ON trees.id = picked.id
      LEFT JOIN planter ON trees.planter_id = planter.id
      LEFT JOIN entity ON entity.id = planter.organization_id
      LEFT JOIN tree_species
        on trees.species_id = tree_species.id
      LEFT JOIN region
        on ST_WITHIN(trees.estimated_geometric_location, region.geom)
        and region.type_id in (select id from region_type where type = 'country')
      ORDER BY trees.id
    `;

type GeoJson = Partial<{
  geometry: {
    coordinates: number[];
  };
}>;

export default class TreeRepository extends BaseRepository<Tree> {
  constructor(session: Session) {
    super('trees', session);
  }

  async getById(id: number) {
    const object = await this.session
      .getDB()
      .select(
        this.session.getDB().raw(`
          trees.*,
          tree_species.id as species_id,
          tree_species.name as species_name,
          tree_species.desc as species_desc,
          region.name as country_name,
          region.id as country_id,
          entity.id as organization_id,
          entity.name as organization_name,
          wallet.wallet.id as wallet_id,
          wallet.wallet.name as wallet_name,
          wallet.token.id as token_id
          from trees
            left JOIN planter 
              on trees.planter_id = planter.id
            left JOIN entity 
              on entity.id = planter.organization_id
            left JOIN tree_species 
              on trees.species_id = tree_species.id 
            left JOIN region
              on ST_WITHIN(trees.estimated_geometric_location, region.geom)
              and region.type_id in (select id from region_type where type = 'country')
            left JOIN wallet.token
              on wallet.token.capture_id = ${asUuid('trees.uuid')}
            left JOIN wallet.wallet
              on wallet.token.wallet_id = wallet.wallet.id
      `),
      )
      .where('trees.id', id)
      .first();

    if (!object) {
      throw new HttpError(404, `Can not find ${this.tableName} by id:${id}`);
    }
    return object;
  }

  async getByUUID(uuid: string) {
    const object = await this.session
      .getDB()
      .select(
        this.session.getDB().raw(`
          trees.*,
          tree_species.id as species_id,
          tree_species.name as species_name,
          tree_species.desc as species_desc,
          region.name as country_name,
          region.id as country_id,
          entity.id as organization_id,
          entity.name as organization_name,
          wallet.wallet.id as wallet_id,
          wallet.wallet.name as wallet_name,
          wallet.token.id as token_id
          from trees
            left JOIN planter 
              on trees.planter_id = planter.id
            left JOIN entity 
              on entity.id = planter.organization_id
            left JOIN tree_species 
              on trees.species_id = tree_species.id 
            left JOIN region
              on ST_WITHIN(trees.estimated_geometric_location, region.geom)
              and region.type_id in (select id from region_type where type = 'country')
            left JOIN wallet.token
              on wallet.token.capture_id = ${asUuid('trees.uuid')}
            left JOIN wallet.wallet
              on wallet.token.wallet_id = wallet.wallet.id
      `),
      )
      .where('trees.uuid', uuid)
      .first();

    if (!object) {
      throw new HttpError(
        404,
        `Can not find ${this.tableName} by uuid:${uuid}`,
      );
    }
    return object;
  }

  // A page of the active trees of an organization, and their total. The
  // total comes first: the total of a large organization comes from the
  // process (organizationTotals.ts), and the page depends on it.
  async getPageByOrganization(
    organization_id: number,
    options: FilterOptions,
  ): Promise<{ trees: Tree[]; total: number }> {
    // The defaults of the routers. The router passes the query values as
    // text, and the walk does arithmetic with them.
    const limit = Number(options.limit ?? 20);
    const offset = Number(options.offset ?? 0);
    const db = this.session.getDB();

    // The ids of the organization and of its child organizations.
    const organization_ids = await getOrganizationIds(db, organization_id);
    const ids = { organization_id, organization_ids };

    const count = async (trx: Knex | Knex.Transaction) => {
      const result = await trx.raw(
        `SELECT COUNT(*) FROM (${ORGANIZATION_TREE_IDS_SQL}) tree_ids`,
        ids,
      );
      return parseInt(result.rows[0].count.toString());
    };
    const { total, walkFindsTooFew } = await getOrganizationTotal(
      organization_id,
      (background) =>
        background
          ? // No request waits for this count: a time limit keeps it from
            // holding a connection of the pool for long.
            db.transaction(async (trx) => {
              await trx.raw("SELECT set_config('statement_timeout', ?, true)", [
                String(ORGANIZATION_BACKGROUND_COUNT_LIMIT_MS),
              ]);
              return count(trx);
            })
          : count(db),
    );

    // A page past the total has no full page below the bound.
    if (
      total >= ORGANIZATION_WALK_MIN_TOTAL &&
      offset + limit <= total &&
      !walkFindsTooFew
    ) {
      const walked = await db.raw(pageOfTreesSql(ORGANIZATION_WALK_SQL), {
        ...ids,
        bound: Math.floor(total * ORGANIZATION_WALK_BOUND_FACTOR),
        limit,
        offset,
      });
      if (walked.rows.length === limit) {
        return { trees: walked.rows, total };
      }
      // The trees of this page come after the bound: the form below finds
      // them. When the first page is not below the bound, the next requests
      // skip the walk until the next count.
      if (offset === 0) {
        noteWalkFindsTooFew(organization_id);
      }
    }

    // Pick the ids of the page first, then join the other tables only for
    // the trees of the page. The ids are sorted before the page, so each page
    // is stable: without an order, a tree can show on two pages or on none.
    // MATERIALIZED keeps the two lookups as one step. Without it, the planner
    // can move the sort into the lookups and read the trees in id order.
    const picked = `
        SELECT tree_ids.id
        FROM tree_ids
        ORDER BY tree_ids.id
        LIMIT :limit
        OFFSET :offset`;
    const result = await db.raw(
      `WITH tree_ids AS MATERIALIZED (${ORGANIZATION_TREE_IDS_SQL})${pageOfTreesSql(
        picked,
      )}`,
      { ...ids, limit, offset },
    );
    return { trees: result.rows, total };
  }

  async getByDateRange(
    date_range: { startDate: string; endDate: string },
    options: FilterOptions,
    totalCount = false,
  ) {
    // the defaults of the routers
    const { limit = 20, offset = 0 } = options;
    const startDateISO = `${date_range.startDate}T00:00:00.000Z`;
    const endDateISO = new Date(
      new Date(`${date_range.endDate}T00:00:00.000Z`).getTime() + 86400000,
    ).toISOString();

    if (totalCount) {
      const totalSql = `
        SELECT
        COUNT(*)
        FROM trees
        WHERE time_created >= CAST(:start_date AS timestamp)
        AND time_created < CAST(:end_date AS timestamp)
        and trees.active = true
      `;
      const total = await this.session.getDB().raw(totalSql, {
        start_date: startDateISO,
        end_date: endDateISO,
      });
      return parseInt(total.rows[0].count.toString());
    }

    const sql = `
      SELECT
      trees.*,
      tree_species.id as species_id,
      tree_species.name as species_name,
      region.id as country_id,
      region.name as country_name,
      entity.id as organization_id,
      entity.name as organization_name
      FROM trees
      LEFT JOIN planter ON trees.planter_id = planter.id
      LEFT JOIN entity ON entity.id = planter.organization_id
      LEFT JOIN tree_species 
        on trees.species_id = tree_species.id 
      LEFT JOIN region
        on ST_WITHIN(trees.estimated_geometric_location, region.geom)
        and region.type_id in (select id from region_type where type = 'country')
      WHERE time_created >= CAST(:start_date AS timestamp)
      AND time_created < CAST(:end_date AS timestamp)
      and trees.active = true
      LIMIT :limit
      OFFSET :offset
    `;
    const object = await this.session.getDB().raw(sql, {
      start_date: startDateISO,
      end_date: endDateISO,
      limit,
      offset,
    });
    return object.rows;
  }

  async getByTag(tag: string, options: FilterOptions, totalCount = false) {
    // the defaults of the routers
    const { limit = 20, offset = 0 } = options;

    if (totalCount) {
      const totalSql = `
      SELECT
        COUNT(*)
      FROM trees
      INNER JOIN tree_tag
        on tree_tag.tree_id = trees.id
      INNER JOIN tag
        on tree_tag.tag_id = tag.id
      WHERE
        tag.tag_name in (?)
        and trees.active = true
      `;
      const total = await this.session.getDB().raw(totalSql, [tag]);
      return parseInt(total.rows[0].count.toString());
    }
    const sql = `
    SELECT 
    trees.*,
    tree_species.id as species_id,
    tree_species.name as species_name,
    region.id as country_id,
    region.name as country_name,
    entity.id as organization_id,
    entity.name as organization_name
    FROM trees
    LEFT JOIN planter ON trees.planter_id = planter.id
    LEFT JOIN entity ON entity.id = planter.organization_id
    LEFT JOIN tree_species 
      on trees.species_id = tree_species.id 
    LEFT JOIN region
      on ST_WITHIN(trees.estimated_geometric_location, region.geom)
      and region.type_id in (select id from region_type where type = 'country')
    INNER JOIN tree_tag 
      on tree_tag.tree_id = trees.id
    INNER JOIN tag 
      on tree_tag.tag_id = tag.id
    WHERE
      tag.tag_name in (:tag)
      and trees.active = true
    LIMIT :limit
    OFFSET :offset
    `;
    const object = await this.session.getDB().raw(sql, { tag, limit, offset });
    return object.rows;
  }

  async getFeaturedTree() {
    const sql = `
      SELECT trees.* ,tree_species.name as species_name,
      country.id as country_id, country.name as country_name
      FROM trees 
      join (
      --- convert json array to row
      SELECT json_array_elements(data -> 'trees') AS tree_id FROM webmap.config WHERE name = 'featured-tree'
      ) AS t ON 
      --- cast json type t.tree_id to integer
      t.tree_id::text::integer = trees.id
      LEFT JOIN tree_species 
      ON trees.species_id = tree_species.id
      LEFT JOIN region as country ON ST_WITHIN(trees.estimated_geometric_location, country.geom)
            and country.type_id in
              (SELECT id FROM region_type WHERE type = 'country')
    `;
    const object = await this.session.getDB().raw(sql);
    return object.rows;
  }

  async getByWallet(
    wallet_id: string,
    options: FilterOptions,
    totalCount = false,
  ) {
    // the defaults of the routers
    const { limit = 20, offset = 0 } = options;

    if (totalCount) {
      const totalSql = `
        SELECT
          COUNT(*)
        FROM trees
        LEFT JOIN wallet.token ON token.capture_id::text = trees.uuid
        WHERE wallet.token.wallet_id = ?
        and trees.active = true
      `;
      const total = await this.session.getDB().raw(totalSql, [wallet_id]);
      return parseInt(total.rows[0].count.toString());
    }

    const sql = `
      SELECT
      trees.*
      FROM trees
      LEFT JOIN wallet.token ON token.capture_id::text = trees.uuid
      WHERE wallet.token.wallet_id = :wallet_id
      and trees.active = true
      LIMIT :limit
      OFFSET :offset
    `;
    const object = await this.session
      .getDB()
      .raw(sql, { wallet_id, limit, offset });
    return object.rows;
  }

  async getByGeometry(
    geoJsonArr: GeoJson[],
    options: FilterOptions,
    totalCount = false,
  ) {
    // the defaults of the routers
    const { limit = 20 } = options;
    // The points of the request, then the first point again, to close the
    // line. Each coordinate is a binding.
    const points = [...geoJsonArr, geoJsonArr[0]].map(
      (item) => item?.geometry?.coordinates || [],
    );
    const coordinates = points.flatMap((point) => [point[0], point[1]]);
    if (
      geoJsonArr.length === 0 ||
      !coordinates.every(
        (value) => typeof value === 'number' && Number.isFinite(value),
      )
    ) {
      throw new HttpError(422, 'Each point needs 2 coordinates as numbers');
    }
    // A fixed text: 1 pair of placeholders for each point.
    const pointsSql = points.map(() => 'ST_MakePoint(?, ?)').join(', ');
    if (totalCount) {
      const totalSql = `
        SELECT
      COUNT(*)
      FROM trees t
      WHERE
      ST_CONTAINS(
      ST_SETSRID(ST_CONVEXHULL(ST_MAKELINE(ARRAY[${pointsSql}])), 4326),
      ST_SETSRID(ST_POINT(t.lon, t.lat), 4326)
      )
      `;
      const total = await this.session.getDB().raw(totalSql, coordinates);
      return parseInt(total.rows[0].count.toString());
    }

    const sql = `
      SELECT
      *
      FROM trees t
      WHERE
      ST_CONTAINS(
      ST_SETSRID(ST_CONVEXHULL(ST_MAKELINE(ARRAY[${pointsSql}])), 4326),
      ST_SETSRID(ST_POINT(t.lon, t.lat), 4326)
      )
      LIMIT ?
      `;

    const object = await this.session.getDB().raw(sql, [...coordinates, limit]);
    return object.rows;
  }
}
