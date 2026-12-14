import log from 'loglevel';
import FilterOptions from 'interfaces/FilterOptions';
import Planter from 'interfaces/Planter';
import HttpError from 'utils/HttpError';
import BaseRepository from './BaseRepository';
import escapeLike from './likePattern';
import { getOrganizationIds } from './organizationIds';
import patch, { PATCH_TYPE } from './patch';
import { columnsOf, PLANTER_COLUMNS } from './publicColumns';
import Session from './Session';

type Filter = Partial<{ organization_id: number }>;

const planterColumns = columnsOf('planter', PLANTER_COLUMNS);

// The names that a request can sort the planters by (the columns of the
// answer), each with its SQL text. Only a text of this list reaches the SQL.
const ORDER_COLUMNS: ReadonlyMap<string, string> = new Map([
  ['id', 'id'],
  ['first_name', 'first_name'],
  ['last_name', 'last_name'],
  ['organization_id', 'organization_id'],
  ['created_at', 'created_at'],
]);

/**
 * The ORDER BY of a list of planters: a column of ORDER_COLUMNS and its
 * direction, then the id, so that each page is stable.
 *
 * @param orderBy the order of the request
 * @param fallback the SQL text for a request without a listed column
 */
function orderByClause(
  orderBy: FilterOptions['orderBy'],
  fallback: string,
): string {
  const columnSql = orderBy && ORDER_COLUMNS.get(orderBy.column);
  if (!columnSql) {
    return fallback;
  }
  const directionSql =
    String(orderBy.direction).toLowerCase() === 'desc' ? 'desc' : 'asc';
  return `order by ${columnSql} ${directionSql}, planter.id`;
}

export default class PlanterRepository extends BaseRepository<Planter> {
  constructor(session: Session) {
    super('planter', session);
  }

  async getById(id: string | number) {
    const object = await this.session
      .getDB()
      .select(
        this.session.getDB().raw(`
        ${planterColumns},
      l.country_id, l.country_name, l.continent_id, l.continent_name,
        planter_registrations.created_at as created_at
        from planter
        left join planter_registrations on planter.id = planter_registrations.planter_id
        AND planter_registrations.created_at = (Select Min(created_at) from planter_registrations as planter_reg where planter_reg.planter_id=planter.id)
        LEFT JOIN webmap.planter_location l ON l.id = planter.id
      `),
      )
      .where('planter.id', id)
      .first();

    if (!object) {
      throw new HttpError(404, `Can not find ${this.tableName} by id:${id}`);
    }

    const objectPatched = await patch(
      object,
      PATCH_TYPE.EXTRA_PLANTER,
      this.session,
    );

    return objectPatched;
  }

  async getByOrganization(organization_id: number, options: FilterOptions) {
    // the defaults of the routers
    const { limit = 20, offset = 0 } = options;
    // The ids of the organization and of its child organizations.
    const organization_ids = await getOrganizationIds(
      this.session.getDB(),
      organization_id,
    );
    // The first registration of each planter of the organization. The lateral
    // join runs only for the planters that pass the organization filter. A
    // sub-query in the join condition ran for each planter of the database.
    // The alias keeps the name of the table that the old join used.
    // Without an order of the request, the planters are sorted by id, so each
    // page is stable.
    const sql = `
      SELECT
        ${planterColumns},
        planter_registrations.created_at,
      l.country_id, l.country_name, l.continent_id, l.continent_name
      FROM planter
      LEFT JOIN LATERAL (
        SELECT Min(planter_reg.created_at) AS created_at
        FROM planter_registrations AS planter_reg
        WHERE planter_reg.planter_id = planter.id
      ) planter_registrations ON true
      LEFT JOIN webmap.planter_location l ON l.id = planter.id
      WHERE planter.organization_id = ANY(CAST(:organization_ids AS integer[]))
      ${orderByClause(options.orderBy, 'ORDER BY planter.id')}
      LIMIT :limit
      OFFSET :offset
    `;
    const object = await this.session
      .getDB()
      .raw(sql, { organization_ids, limit, offset });

    if (!object) {
      throw new HttpError(
        404,
        `Can not find ${this.tableName} by organization_id: ${organization_id}`,
      );
    }

    const objectPatched = await patch(
      object.rows,
      PATCH_TYPE.EXTRA_PLANTER,
      this.session,
    );

    return objectPatched;
  }

  async countByOrganization(organization_id: number) {
    const organization_ids = await getOrganizationIds(
      this.session.getDB(),
      organization_id,
    );
    const totalSql = `
      SELECT
        COUNT(*)
      FROM planter
      WHERE planter.organization_id = ANY(CAST(? AS integer[]))
    `;
    const total = await this.session.getDB().raw(totalSql, [organization_ids]);
    return parseInt(total.rows[0].count.toString());
  }

  async getByFilter(filter: Filter, options: FilterOptions) {
    // the defaults of the routers
    const { limit = 20, offset = 0 } = options;
    const sql = `
      SELECT
        ${planterColumns},
        planter_registrations.created_at,
      l.country_id, l.country_name, l.continent_id, l.continent_name
      FROM planter
      LEFT JOIN planter_registrations
           ON planter.id = planter_registrations.planter_id
           AND planter_registrations.created_at = (Select Min(created_at) from planter_registrations as planter_reg where planter_reg.planter_id=planter.id)
      LEFT JOIN webmap.planter_location l ON l.id = planter.id
      ${orderByClause(options.orderBy, '')}
      LIMIT :limit
      OFFSET :offset
    `;
    const object = await this.session.getDB().raw(sql, { limit, offset });
    return object.rows;
  }

  async getByName(keyword: string, options: FilterOptions) {
    // the defaults of the routers
    const { limit = 20, offset = 0 } = options;
    const sql = `
      SELECT
        ${planterColumns},
        planter_registrations.created_at,
      l.country_id, l.country_name, l.continent_id, l.continent_name
      FROM planter
      LEFT JOIN planter_registrations
           ON planter.id = planter_registrations.planter_id
           AND planter_registrations.created_at = (Select Min(created_at) from planter_registrations as planter_reg where planter_reg.planter_id=planter.id)      LEFT JOIN webmap.planter_location l ON l.id = planter.id
      WHERE planter.first_name LIKE :keyword_pattern
      ORDER BY planter.first_name, LEFT(planter.last_name, 1), planter.id
      LIMIT :limit
      OFFSET :offset
    `;
    const object = await this.session.getDB().raw(sql, {
      keyword_pattern: `${escapeLike(keyword)}%`,
      limit,
      offset,
    });

    if (!object) {
      throw new HttpError(
        404,
        `Can not find ${this.tableName} by name: ${keyword}`,
      );
    }

    const objectPatched = await patch(
      object.rows,
      PATCH_TYPE.EXTRA_PLANTER,
      this.session,
    );
    return objectPatched;
  }

  async countByName(keyword: string) {
    const totalSql = `
      SELECT
      COUNT(*)
      FROM planter
      WHERE planter.first_name LIKE ?
    `;
    const total = await this.session
      .getDB()
      .raw(totalSql, [`${escapeLike(keyword)}%`]);
    return parseInt(total.rows[0].count.toString());
  }

  async getFeaturedPlanters(options: FilterOptions) {
    const { limit } = options;
    const sql = `
      select 
        ${planterColumns},
      l.country_id, l.country_name, l.continent_id, l.continent_name
      from planter 
      LEFT JOIN webmap.planter_location l ON l.id = planter.id
      join (
      SELECT json_array_elements(data -> 'planters') AS planter_id FROM webmap.config WHERE name = 'featured-planter'
      ) AS t ON 
      t.planter_id::text::integer = planter.id;
    `;
    const object = await this.session.getDB().raw(sql);

    const objectPatched = await patch(
      object.rows,
      PATCH_TYPE.EXTRA_PLANTER,
      this.session,
    );
    return objectPatched;
  }
}
