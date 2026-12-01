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

  describe('getByOrganization', () => {
    it('lists the planters of the organization in one query, with the values as bindings', async () => {
      const queries: { sql: string; bindings: unknown[] }[] = [];
      tracker.on('query', (query) => {
        queries.push({ sql: query.sql, bindings: query.bindings });
        query.response({
          rows: [{ id: 7, created_at: '2021-03-04T05:06:07.000Z' }],
        });
      });

      const result = await repo.getByOrganization(1994, {
        limit: 20,
        offset: 40,
      });

      expect(result).toEqual([
        { id: 7, created_at: '2021-03-04T05:06:07.000Z' },
      ]);
      expect(queries).toHaveLength(1);
      expect(queries[0].bindings).toEqual([1994, 20, 40]);
      expect(queries[0].sql).not.toMatch(/1994/);
      expect(queries[0].sql).toMatch(
        /WHERE planter\.organization_id in \(select children\.entity_id from getEntityRelationshipChildren\(\$1\) AS children\)/,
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

      expect(bindings).toEqual([1994, 20, 0]);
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

      expect(sql).toMatch(/order by created_at desc\s+LIMIT \$2\s+OFFSET \$3/);
      expect(sql).not.toMatch(/ORDER BY planter\.id/);
    });
  });
});
