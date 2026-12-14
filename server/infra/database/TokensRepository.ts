import FilterOptions from 'interfaces/FilterOptions';
import Tokens from 'interfaces/Tokens';
import HttpError from 'utils/HttpError';
import BaseRepository from './BaseRepository';
import Session from './Session';
import walletIdOrNameCondition from './walletIdOrName';

type Filter = {
  wallet: string;
  withPlanter?: boolean;
  withCapture?: boolean;
};
export default class TokensRepository extends BaseRepository<Tokens> {
  constructor(session: Session) {
    super('wallet.token', session);
  }

  async getById(tokenId: string) {
    const sql = `
    select wallet.token.*,public.trees.id as tree_id,public.trees.image_url as tree_image_url,
    public.tree_species.name as tree_species_name
    from wallet.token
      left join public.trees on 
        wallet.token.capture_id::text = public.trees.uuid::text
      left join public.tree_species 
        on public.trees.species_id = public.tree_species.id 
      where  wallet.token.id = ?
`;

    const object = await this.session.getDB().raw(sql, [tokenId]);

    if (object && object.rows.length > 0) {
      return object.rows[0];
    }
    throw new HttpError(
      404,
      `Can not found ${this.tableName} by id:${tokenId}`,
    );
  }

  async getByFilter(filter: Filter, options: FilterOptions) {
    // the defaults of the routers
    const { limit = 20, offset = 0 } = options;
    const { withCapture, withPlanter } = filter;

    const planterColumnsSql = `planter.id as planter_id,
      planter.first_name as planter_first_name,
      LEFT(planter.last_name, 1) as planter_last_name,
      planter.image_url as planter_photo_url
    `;

    const planterJoinSql = `left join public.planter as planter on
      capture.planter_id = planter.id
    `;
    let captureColumnsSql = `capture.image_url as capture_photo_url`;

    const captureJoinSql = `left join public.trees as capture on
    capture.uuid::text = wlt_tkn.capture_id::text
  `;

    let sql = '';

    if (withCapture || withPlanter) {
      sql += `select wlt_tkn.*,`;
    } else {
      sql += `select wlt_tkn.*`;
    }

    if (withCapture && withPlanter) {
      captureColumnsSql += ',';
    }

    sql += `${withCapture ? captureColumnsSql : ''} 
      ${withPlanter ? planterColumnsSql : ''}
      from wallet.token as wlt_tkn
      left join wallet.wallet as wlt_wallet on
      wlt_wallet.id = wlt_tkn.wallet_id
      ${withCapture || withPlanter ? captureJoinSql : ''}
      ${withPlanter ? planterJoinSql : ''}
      where ${walletIdOrNameCondition('wlt_wallet', filter.wallet)}
      LIMIT :limit
      OFFSET :offset
    `;
    const object = await this.session
      .getDB()
      .raw(sql, { wallet_id_or_name: filter.wallet, limit, offset });
    return object.rows;
  }

  async getCountByFilter(filter: Filter) {
    const sql = `SELECT
        COUNT(*)
      from wallet.token as wlt_tkn
      left join wallet.wallet as wlt_wallet on
      wlt_wallet.id = wlt_tkn.wallet_id
      where ${walletIdOrNameCondition('wlt_wallet', filter.wallet)}
    `;
    const total = await this.session
      .getDB()
      .raw(sql, { wallet_id_or_name: filter.wallet });
    return parseInt(total.rows[0].count.toString());
  }
}
