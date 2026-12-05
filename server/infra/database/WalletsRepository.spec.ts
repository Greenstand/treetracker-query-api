import mockDb from 'mock-knex';
import HttpError from 'utils/HttpError';
import { forgetContinentIds } from './continentIds';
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

  const continentIds = [6632636, 6632637];
  const africa = { continent: 'Africa', about: null, token_count: '3' };

  type Kind = 'wallet ids' | 'continent ids' | 'count';
  type Answers = {
    walletIds?: string[];
    continentIds?: number[];
    // The rows of each count in order; the last one answers each later count.
    counts?: Record<string, unknown>[][];
    // The number of the first reads of the continent ids that fail.
    failedContinentReads?: number;
  };

  // Answers each query by its kind, and records the kind, the SQL (with its
  // whitespace made single spaces) and the bindings of each query.
  function answerQueries(answers: Answers) {
    const queries: { kind: Kind; sql: string; bindings: unknown[] }[] = [];
    const counts = answers.counts ?? [
      [{ ...africa, continent_rows: String(continentIds.length) }],
    ];
    tracker.on('query', (query) => {
      const sql = query.sql.replace(/\s+/g, ' ').trim();
      let kind: Kind;
      let rows: unknown[];
      if (/^SELECT wallet\.wallet\.id FROM wallet\.wallet WHERE/.test(sql)) {
        kind = 'wallet ids';
        rows = (answers.walletIds ?? [walletId]).map((id) => ({ id }));
      } else if (/^SELECT region\.id FROM region WHERE/.test(sql)) {
        const done = queries.filter((q) => q.kind === 'continent ids').length;
        if (done < (answers.failedContinentReads ?? 0)) {
          queries.push({
            kind: 'continent ids',
            sql,
            bindings: query.bindings,
          });
          query.reject(new Error('the read of the continent ids failed'));
          return;
        }
        kind = 'continent ids';
        rows = (answers.continentIds ?? continentIds).map((id) => ({ id }));
      } else {
        const done = queries.filter((q) => q.kind === 'count').length;
        kind = 'count';
        rows = counts[Math.min(done, counts.length - 1)];
      }
      queries.push({ kind, sql, bindings: query.bindings });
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

  describe('getWalletTokenContinentCount tests each tree only against the continents', () => {
    beforeEach(() => {
      forgetContinentIds();
    });

    it('reads the wallet ids and the continent ids, then counts with both as bound arrays', async () => {
      const queries = answerQueries({});

      const result = await repo.getWalletTokenContinentCount(walletId);

      expect(queries.map((q) => q.kind)).toEqual([
        'wallet ids',
        'continent ids',
        'count',
      ]);
      expect(queries[2].bindings).toEqual([
        continentIds,
        continentIds,
        [walletId],
        [walletId],
      ]);
      expect(queries[2].sql).toMatch(
        /wallet\.token\.wallet_id = ANY\(CAST\(\$\d+ AS uuid\[\]\)\)/,
      );
      expect(queries[2].sql).toMatch(
        /region\.id = ANY\(CAST\(\$\d+ AS integer\[\]\)\)/,
      );
      expect(result).toEqual([africa]);
    });

    it('reads the continent ids only once in an hour', async () => {
      const queries = answerQueries({});

      await repo.getWalletTokenContinentCount(walletId);
      await repo.getWalletTokenContinentCount(walletId);

      expect(queries.map((q) => q.kind)).toEqual([
        'wallet ids',
        'continent ids',
        'count',
        'wallet ids',
        'count',
      ]);
      expect(queries[4].bindings).toEqual(queries[2].bindings);
    });

    it('reads the continent ids again and counts again when a cached id has no continent row', async () => {
      const queries = answerQueries({
        counts: [
          [{ ...africa, continent_rows: '1' }],
          [{ ...africa, token_count: '4', continent_rows: '2' }],
        ],
      });

      const result = await repo.getWalletTokenContinentCount(walletId);

      expect(queries.map((q) => q.kind)).toEqual([
        'wallet ids',
        'continent ids',
        'count',
        'continent ids',
        'count',
      ]);
      expect(result).toEqual([{ ...africa, token_count: '4' }]);
    });

    it('counts at most 2 times in one call', async () => {
      const queries = answerQueries({
        counts: [[{ ...africa, continent_rows: '1' }]],
      });

      const result = await repo.getWalletTokenContinentCount(walletId);

      expect(queries.map((q) => q.kind)).toEqual([
        'wallet ids',
        'continent ids',
        'count',
        'continent ids',
        'count',
      ]);
      expect(result).toEqual([africa]);
    });

    it('sends one read of the continent ids for 2 calls at the same time', async () => {
      const queries = answerQueries({});

      const results = await Promise.all([
        repo.getWalletTokenContinentCount(walletId),
        repo.getWalletTokenContinentCount(walletId),
      ]);

      const kinds = queries.map((q) => q.kind);
      expect(kinds.filter((k) => k === 'continent ids')).toHaveLength(1);
      expect(kinds.filter((k) => k === 'count')).toHaveLength(2);
      expect(results).toEqual([[africa], [africa]]);
    });

    it('reads the continent ids again in the next call after a failed read', async () => {
      const queries = answerQueries({ failedContinentReads: 1 });

      await expect(repo.getWalletTokenContinentCount(walletId)).rejects.toThrow(
        'the read of the continent ids failed',
      );
      const result = await repo.getWalletTokenContinentCount(walletId);

      expect(queries.map((q) => q.kind)).toEqual([
        'wallet ids',
        'continent ids',
        'wallet ids',
        'continent ids',
        'count',
      ]);
      expect(result).toEqual([africa]);
    });

    it('sends no count for a value that finds no wallet', async () => {
      const queries = answerQueries({ walletIds: [] });

      const result = await repo.getWalletTokenContinentCount('no-wallet');

      expect(queries.map((q) => q.kind)).toEqual(['wallet ids']);
      expect(result).toEqual([]);
    });

    it('keeps the type check of main, and tests the box of a continent before ST_Within', async () => {
      const typeCheck =
        "region.type_id IN (SELECT region_type.id FROM region_type WHERE region_type.type = 'continents')";
      const queries = answerQueries({});

      await repo.getWalletTokenContinentCount(walletId);

      expect(queries[1].sql).toBe(
        `SELECT region.id FROM region WHERE ${typeCheck} ORDER BY region.id`,
      );
      const count = queries[2].sql;
      // In the check of the cache and in the read of the continent rows.
      expect(count.split(typeCheck)).toHaveLength(3);
      expect(count).toContain(
        'WHERE r.geom ~ public.trees.estimated_geometric_location AND ST_Within(public.trees.estimated_geometric_location, r.geom)',
      );
    });

    it('gives the columns of main without an id, sorted by continent', async () => {
      const queries = answerQueries({});

      await repo.getWalletTokenContinentCount(walletId);

      const count = queries[2].sql;
      // patch() would merge the extra-wallet config into each row with an id.
      expect(count).toMatch(
        /^SELECT counts\.continent, wallet\.wallet\.about, coalesce\(sum\(counts\.token_count\), 0\)::bigint AS token_count, \( SELECT count\(\*\) FROM region WHERE .*\) AS continent_rows FROM wallet\.wallet LEFT JOIN/,
      );
      expect(count).toMatch(/ORDER BY counts\.continent$/);
    });

    it('sends a name with a question mark unchanged, because Knex changes each ? in the SQL text', async () => {
      const name = 'wallet?name';
      const queries = answerQueries({});

      await repo.getWalletTokenContinentCount(name);

      expect(queries[0].sql).toContain('WHERE wallet.wallet.name = $1');
      expect(queries[0].bindings).toEqual([name]);
      expect(queries[2].bindings).toEqual([
        continentIds,
        continentIds,
        [walletId],
        [walletId],
      ]);
    });

    describe('with a clock', () => {
      const noon = Date.UTC(2026, 11, 5, 12, 0, 0);
      let clock: jest.SpyInstance<number, []>;

      beforeEach(() => {
        clock = jest.spyOn(Date, 'now').mockReturnValue(noon);
      });

      afterEach(() => {
        clock.mockRestore();
      });

      it('reads the continent ids again after one hour', async () => {
        const queries = answerQueries({});

        await repo.getWalletTokenContinentCount(walletId);
        clock.mockReturnValue(noon + 60 * 60 * 1000 - 1);
        await repo.getWalletTokenContinentCount(walletId);
        clock.mockReturnValue(noon + 60 * 60 * 1000);
        await repo.getWalletTokenContinentCount(walletId);

        expect(queries.map((q) => q.kind)).toEqual([
          'wallet ids',
          'continent ids',
          'count',
          'wallet ids',
          'count',
          'wallet ids',
          'continent ids',
          'count',
        ]);
      });
    });
  });

  describe('getWalletTokenContinentCount finds the wallet with the indexes of wallet.wallet', () => {
    it('compares the id without a cast for a value in the form of an id', async () => {
      const queries = answerQueries({});

      await repo.getWalletTokenContinentCount(walletId);

      expect(queries[0].kind).toBe('wallet ids');
      expect(queries[0].sql).toContain(
        'WHERE (wallet.wallet.id = CAST($1 AS uuid) OR wallet.wallet.name = $2)',
      );
      expect(queries[0].sql).not.toContain('wallet.wallet.id::text');
      expect(queries[0].bindings).toEqual([walletId, walletId]);
    });

    it('compares only the name for another value', async () => {
      const queries = answerQueries({});

      await repo.getWalletTokenContinentCount('test-wallet-03');

      expect(queries[0].kind).toBe('wallet ids');
      expect(queries[0].sql).toContain('WHERE wallet.wallet.name = $1');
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
