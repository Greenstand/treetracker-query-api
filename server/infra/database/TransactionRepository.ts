import FilterOptions from 'interfaces/FilterOptions';
import Transaction from 'interfaces/Transaction';
import BaseRepository from './BaseRepository';
import Session from './Session';

export default class TransactionRepository extends BaseRepository<Transaction> {
  constructor(session: Session) {
    super('wallet.transaction', session);
  }

  async getByFilter(
    filter: Partial<{ token_id: string; wallet_id: string }>,
    options: FilterOptions,
  ) {
    const { token_id, wallet_id } = filter;
    // the defaults of the router
    const { limit = 20, offset = 0 } = options;
    let sql = `
        SELECT
            t.id,
            t.token_id,
            t.source_wallet_id,
            t.destination_wallet_id,
            srcWallet.name AS source_wallet_name,
            destWallet.name AS destination_wallet_name,
            t.processed_at,
            srcWallet.logo_url AS source_wallet_logo_url
        FROM
            wallet.transaction t
            LEFT JOIN wallet.wallet srcWallet ON srcWallet.id = t.source_wallet_id
            LEFT JOIN wallet.wallet destWallet ON destWallet.id = t.destination_wallet_id
        `;
    if (token_id) {
      sql += `
                WHERE
                    t.token_id = :token_id
            `;
    } else if (wallet_id) {
      sql += `
                WHERE
                    t.source_wallet_id = :wallet_id
                    OR t.destination_wallet_id = :wallet_id
            `;
    }

    sql += `
            LIMIT :limit
            OFFSET :offset;
        `;
    const object = await this.session.getDB().raw(sql, {
      // a binding that the text does not name is not sent
      token_id: token_id ?? null,
      wallet_id: wallet_id ?? null,
      limit,
      offset,
    });
    return object.rows;
  }
}
