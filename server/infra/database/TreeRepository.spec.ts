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

    it('reads the ids of the organization and its children first, with the id as a binding', async () => {
      const queries = answer([1994], []);

      await repo.getByOrganization(1994, { limit: 20, offset: 0 });

      expect(queries[0].sql).toMatch(
        /^SELECT DISTINCT children\.entity_id FROM getEntityRelationshipChildren\(\$1\) AS children$/,
      );
      expect(queries[0].bindings).toEqual([1994]);
    });

    it('lists the trees of the organization with the ids as one array binding, not with the function', async () => {
      const queries = answer([1994, 1404], [{ id: 1 }, { id: 2 }]);

      const result = await repo.getByOrganization(1994, {
        limit: 20,
        offset: 40,
      });

      expect(result).toEqual([{ id: 1 }, { id: 2 }]);
      expect(queries).toHaveLength(2);
      expect(queries[1].bindings).toEqual([1994, [1994, 1404], 1994, 20, 40]);
      expect(queries[1].sql).not.toMatch(/1994/);
      // the planner estimates 1,000 rows for the function in a statement
      expect(queries[1].sql).not.toMatch(/getEntityRelationshipChildren/i);
      expect(queries[1].sql).toMatch(
        /WHERE p\.organization_id = ANY\(CAST\(\$2 AS integer\[\]\)\)/,
      );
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
        /p\.organization_id = ANY\(CAST\(\$2 AS integer\[\]\)\)/,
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
      const queries = answer([1994], []);

      await repo.getByOrganization(1994, {});

      expect(queries[1].bindings).toEqual([1994, [1994], 1994, 20, 0]);
    });

    it('binds an empty array for an unknown organization', async () => {
      const queries = answer([], []);

      const result = await repo.getByOrganization(424242, {
        limit: 20,
        offset: 0,
      });

      expect(result).toEqual([]);
      expect(queries[1].bindings).toEqual([424242, [], 424242, 20, 0]);
    });

    it('counts the trees of the organization with the same two lookups and the ids as one array binding', async () => {
      const queries = answer([194], [{ count: '51280' }]);

      const total = await repo.getByOrganization(
        194,
        { limit: 20, offset: 0 },
        true,
      );

      expect(total).toBe(51280);
      expect(queries).toHaveLength(2);
      expect(queries[0].bindings).toEqual([194]);
      expect(queries[1].bindings).toEqual([194, [194], 194]);
      expect(queries[1].sql).toMatch(/COUNT\(\*\)/i);
      expect(queries[1].sql).toMatch(/UNION ALL/);
      expect(queries[1].sql).not.toMatch(/\bOR\b/i);
      expect(queries[1].sql).not.toMatch(/LIMIT|OFFSET|ORDER BY/i);
      expect(queries[1].sql).not.toMatch(/getEntityRelationshipChildren/i);
      expect(queries[1].sql).toMatch(
        /p\.organization_id = ANY\(CAST\(\$2 AS integer\[\]\)\)/,
      );
    });
  });
});
