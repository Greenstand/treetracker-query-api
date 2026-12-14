import mockDb from 'mock-knex';
import FilterOptions from 'interfaces/FilterOptions';
import GrowerAccountFilter from 'interfaces/GrowerAccountFilter';
import GrowerAccountRepository from './GrowerAccountRepository';
import Session from './Session';

describe('GrowerAccountRepository', () => {
  const session = new Session();
  const repo = new GrowerAccountRepository(session);
  const tracker = mockDb.getTracker();

  beforeEach(() => {
    mockDb.mock(session.getDB());
    tracker.install();
  });

  afterEach(() => {
    tracker.uninstall();
    mockDb.unmock(session.getDB());
  });

  // Answers each query with no row. Returns the SQL text of the queries.
  function answerNoRows() {
    const sqls: string[] = [];
    tracker.on('query', (query) => {
      sqls.push(query.sql);
      query.response(Object.assign([], { rows: [] }));
    });
    return sqls;
  }

  describe('getByName', () => {
    it('matches the keyword with the start of the first name only', async () => {
      const bindings: unknown[][] = [];
      tracker.on('query', (query) => bindings.push(query.bindings));
      const sqls = answerNoRows();

      await repo.getByName('Ad', { limit: 20, offset: 0 });

      expect(sqls).toHaveLength(1);
      expect(sqls[0]).toMatch(/WHERE first_name LIKE \$1\s/);
      expect(sqls[0]).not.toMatch(/last_name LIKE/i);
      expect(bindings[0][0]).toBe('Ad%');
    });

    it('sorts by the first name, the first letter of the family name and the id, so each page is stable', async () => {
      const sqls = answerNoRows();

      await repo.getByName('Ad', { limit: 20, offset: 0 });

      // A bare `last_name` would sort by the 1-letter output column only.
      expect(sqls[0]).toMatch(
        /ORDER BY treetracker\.grower_account\.first_name, LEFT\(treetracker\.grower_account\.last_name, 1\), treetracker\.grower_account\.id\s/,
      );
    });
  });
});

function withTracker(
  callback: (
    session: Session,
    tracker: ReturnType<typeof mockDb.getTracker>,
  ) => Promise<void>,
): Promise<void> {
  const session = new Session();
  const db = session.getDB();
  mockDb.mock(db);
  const tracker = mockDb.getTracker();
  tracker.install();

  return callback(session, tracker).finally(() => {
    tracker.uninstall();
    mockDb.unmock(db);
  });
}

describe('GrowerAccountRepository query plans', () => {
  it('counts from the grower table without one-to-many joins or DISTINCT', async () => {
    await withTracker(async (session, tracker) => {
      tracker.on('query', (query) => {
        expect(query.sql).toMatch(/count\(\*\) as count/i);
        expect(query.sql).toMatch(/from treetracker\.grower_account/i);
        expect(query.sql).not.toMatch(/count\(distinct/i);
        expect(query.sql).not.toMatch(/\bjoin\b/i);
        query.response([{ count: '12' }]);
      });

      const repository = new GrowerAccountRepository(session);
      const result = await repository.getCount({
        organization_id: ['org-1'],
        first_name: 'Ada',
      } as GrowerAccountFilter);

      expect(result).toEqual({ count: '12' });
    });
  });

  it('uses pre-aggregated list joins without DISTINCT ON', async () => {
    await withTracker(async (session, tracker) => {
      tracker.on('query', (query) => {
        expect(query.sql).not.toMatch(/distinct on/i);
        expect(query.sql).not.toMatch(
          /left join treetracker\.capture as tc\b/i,
        );
        expect(query.sql).not.toMatch(/field_data|messaging|regions\.region/i);
        expect(query.sql).toContain('s.org_name as organization');
        expect(query.sql).toContain(
          'COALESCE(c.captures_count, 0) AS captures',
        );
        expect(query.sql).toContain(
          'LEFT(treetracker.grower_account.last_name, 1) AS last_name',
        );
        expect(query.sql).not.toContain('grower_account.*');
        expect(query.sql).toContain('captures_count');
        expect(query.sql).toMatch(/limit \$\d+/i);
        expect(query.sql).toMatch(/offset \$\d+/i);
        query.response([]);
      });

      const repository = new GrowerAccountRepository(session);
      const result = await repository.getByFilter(
        {
          captures_amount_min: 2,
        } as GrowerAccountFilter,
        { limit: 20, offset: 40 } as FilterOptions,
      );

      expect(result).toEqual([]);
    });
  });

  it('keeps capture range filters correlated to the grower id', async () => {
    await withTracker(async (session, tracker) => {
      tracker.on('query', (query) => {
        expect(query.sql).toContain('tc_filter.grower_account_id');
        expect(query.sql).toMatch(/count\(\*\) from treetracker\.capture/i);
        expect(query.sql).toMatch(/>= \$\d+/);
        expect(query.sql).toMatch(/<= \$\d+/);
        expect(query.bindings).toContain(5);
        expect(query.bindings).toContain(2);
        query.response([]);
      });

      const repository = new GrowerAccountRepository(session);
      await repository.getByFilter(
        {
          captures_amount_min: 2,
          captures_amount_max: 5,
        } as GrowerAccountFilter,
        { limit: 10 } as FilterOptions,
      );
    });
  });

  it.each([
    [{ captures_amount_max: 0 }, /not exists/i],
    [{ captures_amount_min: 0, captures_amount_max: 0 }, /not exists/i],
    [{ captures_amount_min: 1 }, /\band exists/i],
    [{ captures_amount_min: 0 }, /where/i],
  ])(
    'applies the same capture filter to counts and pages: %j',
    async (filter, predicate) => {
      await withTracker(async (session, tracker) => {
        const predicates: string[] = [];
        tracker.on('query', (query) => {
          expect(query.sql).toMatch(predicate);
          expect(query.bindings).toContain('deleted');
          if (
            filter.captures_amount_max === 0 ||
            filter.captures_amount_min === 1
          ) {
            expect(query.sql).toContain(
              'tc_filter.grower_account_id = "treetracker"."grower_account"."id"',
            );
            expect(query.sql).not.toMatch(
              /SELECT COUNT\(\*\) FROM treetracker\.capture/i,
            );
          } else {
            expect(query.sql).not.toContain('tc_filter');
          }
          predicates.push(query.sql.slice(query.sql.indexOf('where (')));
          query.response([{ count: '1' }]);
        });

        const repository = new GrowerAccountRepository(session);
        await repository.getCount(filter);
        await repository.getByFilter(filter, {});

        expect(predicates[0].replace(/ limit \$\d+$/, '')).toBe(predicates[1]);
        expect(filter).not.toHaveProperty('status');
      });
    },
  );
});
