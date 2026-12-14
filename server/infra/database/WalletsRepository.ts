import { Knex } from 'knex';
import FilterOptions from 'interfaces/FilterOptions';
import Wallets from 'interfaces/Wallets';
import BaseRepository from './BaseRepository';
import {
  CONTINENT_TYPE_CHECK,
  forgetContinentIds,
  getContinentIds,
} from './continentIds';
import escapeLike from './likePattern';
import patch, { PATCH_TYPE } from './patch';
import Session from './Session';
import walletIdOrNameCondition from './walletIdOrName';
import HttpError from '../../utils/HttpError';

type Filter = Partial<{ name: string }>;

type ContinentCountRow = Record<string, unknown> & {
  continent_rows: string;
};

// The count of the tokens of the wallets in each continent.
// - Each tree is tested only against the continent rows. They come by their
//   ids (the binding :continent_ids, from the cache of continentIds.ts) as
//   one array, so the statement does not search the index of all regions
//   (6.6 million rows on prod) for each tree. The type check of the
//   continents stays, so an old id in the cache cannot add a wrong row.
// - The box check (~) runs before ST_Within: most continents fail on it.
// - The tokens of the wallets drive the statement, so PostgreSQL can share
//   them between its parallel processes. The wallet ids are a binding, so
//   the planner sees the real wallet.
// - The count by continent comes first and the wallet row (about) joins
//   after, so the long about text is not sorted with each token.
// - continent_rows is the number of the cached ids that are still continent
//   rows (the check of the cache); the method removes it from the answer.
// - No id column: patch() would merge the extra-wallet config into each row.
const TOKEN_CONTINENT_COUNT_SQL = `
  SELECT
    counts.continent,
    wallet.wallet.about,
    coalesce(sum(counts.token_count), 0)::bigint AS token_count,
    (
      SELECT count(*) FROM region
      WHERE region.id = ANY(CAST(:continent_ids AS integer[]))
        AND ${CONTINENT_TYPE_CHECK}
    ) AS continent_rows
  FROM wallet.wallet
  LEFT JOIN (
    SELECT
      wallet.token.wallet_id,
      continent.name AS continent,
      count(continent.name) AS token_count
    FROM wallet.token
    LEFT JOIN public.trees
      ON wallet.token.capture_id::text = public.trees.uuid::text
    LEFT JOIN LATERAL (
      SELECT r.name
      FROM unnest((
        SELECT array_agg(region) FROM region
        WHERE region.id = ANY(CAST(:continent_ids AS integer[]))
          AND ${CONTINENT_TYPE_CHECK}
      )) AS r
      WHERE r.geom ~ public.trees.estimated_geometric_location
        AND ST_Within(public.trees.estimated_geometric_location, r.geom)
    ) AS continent ON true
    WHERE wallet.token.wallet_id = ANY(CAST(:wallet_ids AS uuid[]))
    GROUP BY wallet.token.wallet_id, continent.name
  ) AS counts ON counts.wallet_id = wallet.wallet.id
  WHERE wallet.wallet.id = ANY(CAST(:wallet_ids AS uuid[]))
  GROUP BY counts.continent, wallet.wallet.about
  ORDER BY counts.continent
`;

async function countTokensByContinent(
  db: Knex | Knex.Transaction,
  continentIds: number[],
  walletIds: string[],
): Promise<ContinentCountRow[]> {
  const result = await db.raw(TOKEN_CONTINENT_COUNT_SQL, {
    continent_ids: continentIds,
    wallet_ids: walletIds,
  });
  return result.rows;
}

export default class WalletsRepository extends BaseRepository<Wallets> {
  constructor(session: Session) {
    super('wallet.wallet', session);
    this.tableName = 'wallet.wallet';
  }

  async getWalletByIdOrName(walletIdOrName: string) {
    const sql = `
    SELECT 
      wallet.wallet.id,
      wallet.wallet.name,
      wallet.wallet.logo_url,
      wallet.wallet.created_at,
      wallet.wallet.about
    FROM
     wallet.wallet
    WHERE ${walletIdOrNameCondition('wallet.wallet', walletIdOrName)}`;

    const object = await this.session
      .getDB()
      .raw(sql, { wallet_id_or_name: walletIdOrName });

    if (!object?.rows || object.rows.length !== 1) {
      throw new HttpError(
        404,
        `Can not find ${this.tableName} by id:${walletIdOrName} name:${walletIdOrName}`,
      );
    }
    const objectPatched = await patch(
      object.rows[0],
      PATCH_TYPE.EXTRA_WALLET,
      this.session,
    );
    return objectPatched;
  }

  async getWalletTokenContinentCount(walletIdOrName: string) {
    const db = this.session.getDB();
    // A value can find 2 wallets: the id of one and the name of another.
    const wallets = await db.raw(
      `SELECT wallet.wallet.id FROM wallet.wallet
      WHERE ${walletIdOrNameCondition('wallet.wallet', walletIdOrName)}`,
      { wallet_id_or_name: walletIdOrName },
    );
    const walletIds = wallets.rows.map((row: { id: string }) => row.id);
    if (walletIds.length === 0) {
      return [];
    }

    let continentIds = await getContinentIds(db);
    let rows = await countTokensByContinent(db, continentIds, walletIds);
    if (
      rows.length > 0 &&
      Number(rows[0].continent_rows) < continentIds.length
    ) {
      // A cached id has no continent row now: read the ids again, count again.
      forgetContinentIds();
      continentIds = await getContinentIds(db);
      rows = await countTokensByContinent(db, continentIds, walletIds);
    }
    const answer = rows.map(({ continent_rows: _, ...row }) => row);

    const objectPatched = await patch(
      answer,
      PATCH_TYPE.EXTRA_WALLET,
      this.session,
    );
    return objectPatched;
  }

  async getByFilter(filter: Filter, options: FilterOptions) {
    // the defaults of the routers
    const { limit = 20, offset = 0 } = options;
    const sql = `
      SELECT
        wallet.wallet.id,
        wallet.wallet.name,
        wallet.wallet.logo_url,
        wallet.wallet.created_at,
        wallet.wallet.about
      FROM wallet.wallet
      LIMIT :limit
      OFFSET :offset
    `;
    const object = await this.session.getDB().raw(sql, { limit, offset });
    const objectPatched = await patch(
      object.rows,
      PATCH_TYPE.EXTRA_WALLET,
      this.session,
    );
    return objectPatched;
  }

  async getByName(keyword: string, options: FilterOptions) {
    // the defaults of the routers
    const { limit = 20, offset = 0 } = options;
    const sql = `
      SELECT
        wallet.wallet.id,
        wallet.wallet.name,
        wallet.wallet.logo_url,
        wallet.wallet.created_at,
        wallet.wallet.about
      FROM wallet.wallet
      WHERE name LIKE :name_pattern
      ORDER BY name
      LIMIT :limit
      OFFSET :offset
    `;
    const object = await this.session.getDB().raw(sql, {
      name_pattern: `%${escapeLike(keyword)}%`,
      limit,
      offset,
    });
    const objectPatched = await patch(
      object.rows,
      PATCH_TYPE.EXTRA_WALLET,
      this.session,
    );
    return objectPatched;
  }

  async getFeaturedWallet() {
    const sql = `
      SELECT
        wallet.wallet.id as id,
        wallet.wallet.name,
        wallet.wallet.logo_url,
        wallet.wallet.created_at,
        wallet.wallet.about
      FROM wallet.wallet
      join (
      --- convert json array to row
        SELECT json_array_elements(data -> 'wallets') AS wallet_id FROM
        webmap.config WHERE name = 'featured-wallet'
      ) AS t ON
      t.wallet_id::text = concat('"', wallet.id::text, '"')
    `;
    const object = await this.session.getDB().raw(sql);
    const objectPatched = await patch(
      object.rows,
      PATCH_TYPE.EXTRA_WALLET,
      this.session,
    );
    return objectPatched;
  }

  async getCount(filter: Filter) {
    const knex = this.session.getDB();

    const result = await knex
      .select(
        knex.raw(
          `
        COUNT(DISTINCT(${this.tableName}.id)) AS count
        FROM ${this.tableName}
        ${filter.name ? 'WHERE name LIKE ?' : ''}
    `,
          filter.name ? [`%${escapeLike(filter.name)}%`] : [],
        ),
      )
      .first();

    return result.count;
  }
}
