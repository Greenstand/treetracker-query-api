import mockDb from 'mock-knex';
import Session from './Session';
import TreeRepository from './TreeRepository';

describe('TreeRepository', () => {
  const session = new Session();
  const repo = new TreeRepository(session);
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
    it('lists the trees of the organization in one query, with the values as bindings', async () => {
      const queries: { sql: string; bindings: unknown[] }[] = [];
      tracker.on('query', (query) => {
        queries.push({ sql: query.sql, bindings: query.bindings });
        query.response({ rows: [{ id: 1 }, { id: 2 }] });
      });

      const result = await repo.getByOrganization(1994, {
        limit: 20,
        offset: 40,
      });

      expect(result).toEqual([{ id: 1 }, { id: 2 }]);
      expect(queries).toHaveLength(1);
      expect(queries[0].bindings).toEqual([1994, 1994, 1994, 20, 40]);
      expect(queries[0].sql).not.toMatch(/1994/);
    });

    it('finds the trees with two indexed lookups, not with an OR across trees and planter', async () => {
      let sql = '';
      tracker.on('query', (query) => {
        sql = query.sql;
        query.response({ rows: [] });
      });

      await repo.getByOrganization(1994, { limit: 20, offset: 0 });

      // an OR across the two tables makes PostgreSQL read the whole trees table
      expect(sql).not.toMatch(/\bOR\b/i);
      // the trees that the organization planted
      expect(sql).toMatch(/WHERE t\.planting_organization_id = \$1/);
      // the trees of the planters of the organization and its children,
      // without the trees of the first lookup (no tree shows two times)
      expect(sql).toMatch(/UNION ALL/);
      expect(sql).toMatch(
        /SELECT children\.entity_id FROM getEntityRelationshipChildren\(\$2\) AS children/,
      );
      expect(sql).toMatch(/t\.planting_organization_id IS DISTINCT FROM \$3/);
    });

    it('picks the page of tree ids before it joins the other tables', async () => {
      let sql = '';
      tracker.on('query', (query) => {
        sql = query.sql;
        query.response({ rows: [] });
      });

      await repo.getByOrganization(1994, { limit: 20, offset: 0 });

      const page = sql.search(/LIMIT \$4\s+OFFSET \$5/);
      const join = sql.search(/JOIN trees ON trees\.id = picked\.id/);
      expect(page).toBeGreaterThan(-1);
      expect(join).toBeGreaterThan(page);
      expect(sql).toMatch(/LEFT JOIN region/);
    });

    it('sorts the tree ids before the page, so each page is stable', async () => {
      let sql = '';
      tracker.on('query', (query) => {
        sql = query.sql;
        query.response({ rows: [] });
      });

      await repo.getByOrganization(1994, { limit: 20, offset: 0 });

      // the ids of the two lookups stay one step: the sort comes after it
      expect(sql).toMatch(/WITH tree_ids AS MATERIALIZED \(/);
      expect(sql).toMatch(
        /FROM tree_ids\s+ORDER BY tree_ids\.id\s+LIMIT \$4\s+OFFSET \$5/,
      );
      // the rows of the page have the same order
      expect(sql).toMatch(/ORDER BY trees\.id\s*$/);
    });

    it('uses the page of the routers when the options have no page', async () => {
      let bindings: unknown[] = [];
      tracker.on('query', (query) => {
        bindings = query.bindings;
        query.response({ rows: [] });
      });

      await repo.getByOrganization(1994, {});

      expect(bindings).toEqual([1994, 1994, 1994, 20, 0]);
    });

    it('counts the trees of the organization with the same two lookups', async () => {
      const queries: { sql: string; bindings: unknown[] }[] = [];
      tracker.on('query', (query) => {
        queries.push({ sql: query.sql, bindings: query.bindings });
        query.response({ rows: [{ count: '51280' }] });
      });

      const total = await repo.getByOrganization(
        194,
        { limit: 20, offset: 0 },
        true,
      );

      expect(total).toBe(51280);
      expect(queries).toHaveLength(1);
      expect(queries[0].bindings).toEqual([194, 194, 194]);
      expect(queries[0].sql).toMatch(/COUNT\(\*\)/i);
      expect(queries[0].sql).toMatch(/UNION ALL/);
      expect(queries[0].sql).not.toMatch(/\bOR\b/i);
      expect(queries[0].sql).not.toMatch(/LIMIT|OFFSET|ORDER BY/i);
      expect(queries[0].sql).toMatch(
        /SELECT children\.entity_id FROM getEntityRelationshipChildren\(\$2\) AS children/,
      );
    });
  });
});
