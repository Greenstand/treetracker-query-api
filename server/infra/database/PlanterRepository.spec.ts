import mockDb from 'mock-knex';
import PlanterRepository from './PlanterRepository';
import Session from './Session';

jest.mock('./patch', () => ({
  __esModule: true,
  default: jest.fn((value) => Promise.resolve(value)),
  PATCH_TYPE: {
    EXTRA_PLANTER: 'extra_planter',
  },
}));

describe('PlanterRepository', () => {
  const session = new Session();
  const repo = new PlanterRepository(session);
  const tracker = mockDb.getTracker();

  beforeEach(() => {
    mockDb.mock(session.getDB());
    tracker.install();
  });

  afterEach(() => {
    tracker.uninstall();
    mockDb.unmock(session.getDB());
  });

  // Answers the read of the organization ids with `ids`, and each other
  // query with `rows`. Returns the list of the queries.
  function answer(ids: number[], rows: unknown[]) {
    const queries: { sql: string; bindings: unknown[] }[] = [];
    tracker.on('query', (query) => {
      queries.push({ sql: query.sql, bindings: query.bindings });
      query.response({
        rows: /getEntityRelationshipChildren/.test(query.sql)
          ? ids.map((id) => ({ entity_id: id }))
          : rows,
      });
    });
    return queries;
  }

  describe('getByOrganization', () => {
    it('lists the planters of the organization with the ids as one array binding, not with the function', async () => {
      const queries = answer(
        [1994, 1404],
        [{ id: 7, created_at: '2021-03-04T05:06:07.000Z' }],
      );

      const result = await repo.getByOrganization(1994, {
        limit: 20,
        offset: 40,
      });

      expect(result).toEqual([
        { id: 7, created_at: '2021-03-04T05:06:07.000Z' },
      ]);
      expect(queries).toHaveLength(2);
      expect(queries[0].sql).toMatch(
        /^SELECT DISTINCT children\.entity_id FROM getEntityRelationshipChildren\(\$1\) AS children$/,
      );
      expect(queries[0].bindings).toEqual([1994]);
      expect(queries[1].bindings).toEqual([[1994, 1404], 20, 40]);
      expect(queries[1].sql).not.toMatch(/1994/);
      expect(queries[1].sql).not.toMatch(/getEntityRelationshipChildren/i);
      expect(queries[1].sql).toMatch(
        /WHERE planter\.organization_id = ANY\(CAST\(\$1 AS integer\[\]\)\)/,
      );
    });

    it('reads the first registration only for the planters of the organization', async () => {
      let sql = '';
      tracker.on('query', (query) => {
        sql = query.sql;
        query.response({ rows: [] });
      });

      await repo.getByOrganization(1994, { limit: 20, offset: 0 });

      // a sub-query in the join condition runs for each planter of the
      // database, before the organization filter
      expect(sql).not.toMatch(/=\s*\(\s*Select Min\(created_at\)/i);
      expect(sql).toMatch(/LEFT JOIN LATERAL \(/);
      expect(sql).toMatch(/WHERE planter_reg\.planter_id = planter\.id/);
      expect(sql).toMatch(/planter_registrations\.created_at/);
    });

    it('uses the page of the routers when the options have no page', async () => {
      let bindings: unknown[] = [];
      tracker.on('query', (query) => {
        bindings = query.bindings;
        query.response({ rows: [] });
      });

      await repo.getByOrganization(1994, {});

      expect(bindings).toEqual([[], 20, 0]);
    });

    it('sorts the planters by id when the request has no order, so each page is stable', async () => {
      let sql = '';
      tracker.on('query', (query) => {
        sql = query.sql;
        query.response({ rows: [] });
      });

      await repo.getByOrganization(1994, { limit: 20, offset: 0 });

      expect(sql).toMatch(/ORDER BY planter\.id\s+LIMIT \$2\s+OFFSET \$3/);
    });

    it('keeps the order of the request before the page', async () => {
      let sql = '';
      tracker.on('query', (query) => {
        sql = query.sql;
        query.response({ rows: [] });
      });

      await repo.getByOrganization(1994, {
        limit: 20,
        offset: 0,
        orderBy: { column: 'created_at', direction: 'desc' },
      });

      expect(sql).toMatch(
        /order by created_at desc, planter\.id\s+LIMIT \$2\s+OFFSET \$3/,
      );
    });
  });

  describe('countByOrganization', () => {
    it('counts the planters of the organization with the ids as one array binding, not with the function', async () => {
      const queries = answer([1994, 1404], [{ count: '11' }]);

      const total = await repo.countByOrganization(1994);

      expect(total).toBe(11);
      expect(queries).toHaveLength(2);
      expect(queries[0].bindings).toEqual([1994]);
      expect(queries[1].bindings).toEqual([[1994, 1404]]);
      expect(queries[1].sql).not.toMatch(/1994/);
      expect(queries[1].sql).not.toMatch(/getEntityRelationshipChildren/i);
      expect(queries[1].sql).toMatch(
        /WHERE planter\.organization_id = ANY\(CAST\(\$1 AS integer\[\]\)\)/,
      );
    });
  });

  describe('getByFilter', () => {
    it('keeps the order of the request, with the id last, so each page is stable', async () => {
      let sql = '';
      tracker.on('query', (query) => {
        sql = query.sql;
        query.response({ rows: [] });
      });

      await repo.getByFilter(
        {},
        {
          limit: 20,
          offset: 0,
          orderBy: { column: 'last_name', direction: 'asc' },
        },
      );

      expect(sql).toMatch(/order by last_name asc, planter\.id\s+LIMIT/);
    });
  });

  describe('getByName and countByName', () => {
    it('match the keyword with the start of the first name only', async () => {
      const queries: { sql: string; bindings: unknown[] }[] = [];
      tracker.on('query', (query) => {
        queries.push({ sql: query.sql, bindings: query.bindings });
        query.response({ rows: [{ count: '0' }] });
      });

      await repo.getByName('Ad', { limit: 20, offset: 0 });
      await repo.countByName('Ad');

      expect(queries).toHaveLength(2);
      queries.forEach(({ sql, bindings }) => {
        expect(sql).toMatch(/WHERE planter\.first_name LIKE \$1\s/);
        expect(sql).not.toMatch(/last_name LIKE/i);
        expect(bindings[0]).toBe('Ad%');
      });
    });

    it('sorts by the first name, the first letter of the family name and the id, so each page is stable', async () => {
      let sql = '';
      tracker.on('query', (query) => {
        sql = query.sql;
        query.response({ rows: [] });
      });

      await repo.getByName('Ad', { limit: 20, offset: 0 });

      expect(sql).toMatch(
        /ORDER BY planter\.first_name, LEFT\(planter\.last_name, 1\), planter\.id\s/,
      );
    });
  });
});
