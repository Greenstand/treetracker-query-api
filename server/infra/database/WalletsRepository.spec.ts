import mockDb from 'mock-knex';
import HttpError from 'utils/HttpError';
import Session from './Session';
import WalletsRepository from './WalletsRepository';

jest.mock('./patch', () => ({
  __esModule: true,
  default: jest.fn((value) => Promise.resolve(value)),
  PATCH_TYPE: {
    EXTRA_WALLET: 'EXTRA_WALLET',
  },
}));

describe('WalletsRepository', () => {
  const session = new Session();
  const repo = new WalletsRepository(session);
  // eslint-disable-next-line
  var tracker = require('mock-knex').getTracker();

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

  describe('getWalletByIdOrName finds the wallet with the indexes of wallet.wallet', () => {
    it('compares the id without a cast, so that the primary key index serves it', async () => {
      const queries = recordQueries([{ id: walletId, name: 'test-wallet-03' }]);

      await repo.getWalletByIdOrName(walletId);

      expect(queries).toHaveLength(1);
      expect(queries[0].sql).toContain(
        'WHERE (wallet.wallet.id = CAST($1 AS uuid) OR wallet.wallet.name = $2)',
      );
      expect(queries[0].sql).not.toMatch(/::text/);
      expect(queries[0].bindings).toEqual([walletId, walletId]);
    });

    it('compares only the name when the value is not in the form of an id', async () => {
      const queries = recordQueries([{ id: walletId, name: 'test-wallet-03' }]);

      await repo.getWalletByIdOrName('test-wallet-03');

      expect(queries).toHaveLength(1);
      expect(queries[0].sql).toContain('WHERE wallet.wallet.name = $1');
      expect(queries[0].sql).not.toContain('wallet.wallet.id =');
      expect(queries[0].bindings).toEqual(['test-wallet-03']);
    });

    it('compares only the name for an id in capital letters, because the text of an id has none', async () => {
      const upperCaseId = walletId.toUpperCase();
      const queries = recordQueries([]);

      await expect(repo.getWalletByIdOrName(upperCaseId)).rejects.toMatchObject(
        { code: 404 } as Partial<HttpError>,
      );

      expect(queries[0].sql).toContain('WHERE wallet.wallet.name = $1');
      expect(queries[0].sql).not.toContain('wallet.wallet.id =');
      expect(queries[0].bindings).toEqual([upperCaseId]);
    });

    it('sends a name with a question mark unchanged, because Knex changes each ? in the SQL text', async () => {
      const name = 'wallet?name';
      const queries = recordQueries([{ id: walletId, name }]);

      await repo.getWalletByIdOrName(name);

      expect(queries).toHaveLength(1);
      expect(queries[0].sql).toContain('WHERE wallet.wallet.name = $1');
      expect(queries[0].bindings).toEqual([name]);
    });
  });

  describe('getWalletTokenContinentCount finds the wallet with the indexes of wallet.wallet', () => {
    it('compares the id without a cast for a value in the form of an id', async () => {
      const queries = recordQueries([
        { continent: 'Africa', about: null, token_count: '3' },
      ]);

      await repo.getWalletTokenContinentCount(walletId);

      expect(queries).toHaveLength(1);
      expect(queries[0].sql).toContain(
        'where (wallet.wallet.id = CAST($1 AS uuid) OR wallet.wallet.name = $2)',
      );
      expect(queries[0].sql).not.toContain('wallet.wallet.id::text');
      expect(queries[0].bindings).toEqual([walletId, walletId]);
    });

    it('compares only the name for another value', async () => {
      const queries = recordQueries([]);

      await repo.getWalletTokenContinentCount('test-wallet-03');

      expect(queries[0].sql).toContain('where wallet.wallet.name = $1');
      expect(queries[0].sql).not.toContain('wallet.wallet.id =');
      expect(queries[0].bindings).toEqual(['test-wallet-03']);
    });
  });

  it('getWalletByIdOrName', async () => {
    tracker.on('query', (query) => {
      expect(query.sql).toMatch(/FROM\s+wallet\.wallet/i);
      expect(query.bindings).toEqual(['test-wallet-03']);
      query.response({
        rows: [
          {
            id: '0faf4970-ac66-4bbc-a68a-c1e1881211fc',
            name: 'test-wallet-03',
            logo_url: null,
            created_at: '2024-12-06T04:35:55.165Z',
            about: null,
          },
        ],
      });
    });

    const result = await repo.getWalletByIdOrName('test-wallet-03');
    expect(result).toMatchObject({
      id: '0faf4970-ac66-4bbc-a68a-c1e1881211fc',
      name: 'test-wallet-03',
    });
  });

  it('getWalletByIdOrName should throw 404 when wallet is missing', async () => {
    tracker.on('query', (query) => {
      expect(query.sql).toMatch(/FROM\s+wallet\.wallet/i);
      expect(query.bindings).toEqual(['dadiorchen']);
      query.response({
        rows: [],
      });
    });

    await expect(repo.getWalletByIdOrName('dadiorchen')).rejects.toMatchObject({
      code: 404,
    } as Partial<HttpError>);
  });
});
