import mockDb from 'mock-knex';
import Session from './Session';
import TokensRepository from './TokensRepository';

describe('TokensRepository', () => {
  const session = new Session();
  const repo = new TokensRepository(session);
  const tracker = mockDb.getTracker();

  beforeEach(() => {
    mockDb.mock(session.getDB());
    tracker.install();
  });

  afterEach(() => {
    tracker.uninstall();
    mockDb.unmock(session.getDB());
  });

  const walletId = '0faf4970-ac66-4bbc-a68a-c1e1881211fc';

  // Records the SQL (with its whitespace made single spaces) and the bindings
  // of each query, and answers each query with the given rows.
  function recordQueries(rows: unknown[]) {
    const queries: { sql: string; bindings: unknown[] }[] = [];
    tracker.on('query', (query) => {
      queries.push({
        sql: query.sql.replace(/\s+/g, ' '),
        bindings: query.bindings,
      });
      query.response({ rows });
    });
    return queries;
  }

  describe('getByFilter finds the tokens of a wallet with the indexes of wallet.wallet', () => {
    it('compares the id without a cast for a value in the form of an id', async () => {
      const queries = recordQueries([{ id: 'token-1' }]);

      const result = await repo.getByFilter(
        { wallet: walletId },
        { limit: 20, offset: 0 },
      );

      expect(result).toEqual([{ id: 'token-1' }]);
      expect(queries).toHaveLength(1);
      expect(queries[0].sql).toContain(
        'where (wlt_wallet.id = CAST($1 AS uuid) OR wlt_wallet.name = $2)',
      );
      expect(queries[0].sql).not.toContain('wlt_wallet.id::text');
      // the wallet 2 times, then the page
      expect(queries[0].bindings).toEqual([walletId, walletId, 20, 0]);
    });

    it('compares only the name for another value', async () => {
      const queries = recordQueries([]);

      await repo.getByFilter(
        { wallet: 'test-wallet-03', withCapture: true, withPlanter: true },
        { limit: 20, offset: 0 },
      );

      expect(queries[0].sql).toContain('where wlt_wallet.name = $1');
      expect(queries[0].sql).not.toContain('wlt_wallet.id = CAST');
      // the wallet, then the page
      expect(queries[0].bindings).toEqual(['test-wallet-03', 20, 0]);
    });
  });

  describe('getCountByFilter counts the tokens of a wallet with the indexes of wallet.wallet', () => {
    it('compares the id without a cast for a value in the form of an id', async () => {
      const queries = recordQueries([{ count: '5' }]);

      const total = await repo.getCountByFilter({ wallet: walletId });

      expect(total).toBe(5);
      expect(queries).toHaveLength(1);
      expect(queries[0].sql).toContain(
        'where (wlt_wallet.id = CAST($1 AS uuid) OR wlt_wallet.name = $2)',
      );
      expect(queries[0].sql).not.toContain('wlt_wallet.id::text');
      expect(queries[0].bindings).toEqual([walletId, walletId]);
    });

    it('compares only the name for another value', async () => {
      const queries = recordQueries([{ count: '0' }]);

      const total = await repo.getCountByFilter({ wallet: 'test-wallet-03' });

      expect(total).toBe(0);
      expect(queries[0].sql).toContain('where wlt_wallet.name = $1');
      expect(queries[0].sql).not.toContain('wlt_wallet.id = CAST');
      expect(queries[0].bindings).toEqual(['test-wallet-03']);
    });
  });
});
