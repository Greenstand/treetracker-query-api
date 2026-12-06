import mockDb from 'mock-knex';
import { forgetOrganizationTotals } from './organizationTotals';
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
    forgetOrganizationTotals();
  });

  describe('getPageByOrganization', () => {
    const isIdsRead = (sql: string) =>
      /getEntityRelationshipChildren/.test(sql);
    const isCount = (sql: string) => /COUNT\(\*\)/i.test(sql);

    // Answers the read of the organization ids with `ids`, the count with
    // `total`, and each other query with `rows`. Returns the list of the
    // queries.
    function answer(ids: number[], rows: unknown[], total = 0) {
      const queries: { sql: string; bindings: unknown[] }[] = [];
      tracker.on('query', (query) => {
        queries.push({ sql: query.sql, bindings: query.bindings });
        if (isIdsRead(query.sql)) {
          query.response({ rows: ids.map((id) => ({ entity_id: id })) });
        } else if (isCount(query.sql)) {
          query.response({ rows: [{ count: String(total) }] });
        } else {
          query.response({ rows });
        }
      });
      return queries;
    }

    it('reads the ids of the organization and its children first, with the id as a binding', async () => {
      const queries = answer([1994], []);

      await repo.getPageByOrganization(1994, { limit: 20, offset: 0 });

      expect(queries[0].sql).toMatch(
        /^SELECT DISTINCT children\.entity_id FROM getEntityRelationshipChildren\(\$1\) AS children$/,
      );
      expect(queries[0].bindings).toEqual([1994]);
    });

    it('counts first, then lists, and reads the ids of the organization only one time', async () => {
      const queries = answer([1994], [{ id: 1 }, { id: 2 }], 20);

      const page = await repo.getPageByOrganization(1994, {
        limit: 20,
        offset: 0,
      });

      expect(page).toEqual({ trees: [{ id: 1 }, { id: 2 }], total: 20 });
      expect(queries).toHaveLength(3);
      expect(isIdsRead(queries[0].sql)).toBe(true);
      expect(isCount(queries[1].sql)).toBe(true);
      expect(queries[2].sql).toMatch(/WITH tree_ids AS MATERIALIZED/);
    });

    it('lists the trees of the organization with the ids as one array binding, not with the function', async () => {
      const queries = answer([1994, 1404], [{ id: 1 }, { id: 2 }]);

      const page = await repo.getPageByOrganization(1994, {
        limit: 20,
        offset: 40,
      });

      expect(page.trees).toEqual([{ id: 1 }, { id: 2 }]);
      const list = queries[2];
      expect(list.bindings).toEqual([1994, [1994, 1404], 1994, 20, 40]);
      expect(list.sql).not.toMatch(/1994/);
      // the planner estimates 1,000 rows for the function in a statement
      expect(list.sql).not.toMatch(/getEntityRelationshipChildren/i);
      expect(list.sql).toMatch(
        /WHERE p\.organization_id = ANY\(CAST\(\$2 AS integer\[\]\)\)/,
      );
    });

    it('finds the trees with two indexed lookups, not with an OR across trees and planter', async () => {
      const queries = answer([1994], []);

      await repo.getPageByOrganization(1994, { limit: 20, offset: 0 });

      const { sql } = queries[2];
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
      const queries = answer([1994], []);

      await repo.getPageByOrganization(1994, { limit: 20, offset: 0 });

      const { sql } = queries[2];
      const page = sql.search(/LIMIT \$4\s+OFFSET \$5/);
      const join = sql.search(/JOIN trees ON trees\.id = picked\.id/);
      expect(page).toBeGreaterThan(-1);
      expect(join).toBeGreaterThan(page);
      expect(sql).toMatch(/LEFT JOIN region/);
    });

    it('sorts the tree ids before the page, so each page is stable', async () => {
      const queries = answer([1994], []);

      await repo.getPageByOrganization(1994, { limit: 20, offset: 0 });

      const { sql } = queries[2];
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

      await repo.getPageByOrganization(1994, {});

      expect(queries[2].bindings).toEqual([1994, [1994], 1994, 20, 0]);
    });

    it('binds an empty array for an unknown organization', async () => {
      const queries = answer([], []);

      const page = await repo.getPageByOrganization(424242, {
        limit: 20,
        offset: 0,
      });

      expect(page).toEqual({ trees: [], total: 0 });
      expect(queries[1].bindings).toEqual([424242, [], 424242]);
      expect(queries[2].bindings).toEqual([424242, [], 424242, 20, 0]);
    });

    it('counts the trees of the organization with the same two lookups and the ids as one array binding', async () => {
      const queries = answer([194], [], 51280);

      const page = await repo.getPageByOrganization(194, {
        limit: 20,
        offset: 0,
      });

      expect(page.total).toBe(51280);
      const count = queries[1];
      expect(count.bindings).toEqual([194, [194], 194]);
      expect(count.sql).toMatch(/UNION ALL/);
      expect(count.sql).not.toMatch(/\bOR\b/i);
      expect(count.sql).not.toMatch(/LIMIT|OFFSET|ORDER BY/i);
      expect(count.sql).not.toMatch(/getEntityRelationshipChildren/i);
      expect(count.sql).toMatch(
        /p\.organization_id = ANY\(CAST\(\$2 AS integer\[\]\)\)/,
      );
    });

    describe('a large organization (a total of 300,000 or more)', () => {
      const isWalk = (sql: string) => /t\.id < \$1/.test(sql);

      it('walks the trees in id order below 1.5 times the total, stops at the page, and keeps the total', async () => {
        const queries = answer(
          [178, 179],
          [{ id: 294378 }, { id: 312934 }],
          3285671,
        );

        const first = await repo.getPageByOrganization(178, {
          limit: 2,
          offset: 0,
        });
        const second = await repo.getPageByOrganization(178, {
          limit: 2,
          offset: 0,
        });

        expect(first).toEqual({
          trees: [{ id: 294378 }, { id: 312934 }],
          total: 3285671,
        });
        expect(second).toEqual(first);
        // the first request: the ids, the count, the walk; the second: the
        // ids and the walk, with the kept total
        expect(queries.map((q) => q.sql).filter(isCount)).toHaveLength(1);
        expect(queries).toHaveLength(5);
        const walk = queries[2];
        expect(isWalk(walk.sql)).toBe(true);
        expect(walk.bindings).toEqual([4928506, 178, [178, 179], 2, 0]);
        // one scan of trees in id order, with the test of the organization
        // as a filter: no collect of all ids, no sort of them
        expect(walk.sql).not.toMatch(/MATERIALIZED|UNION/);
        expect(walk.sql).toMatch(
          /t\.planting_organization_id = \$2\s+OR t\.planter_id IN \(\s*SELECT p\.id\s+FROM planter p\s+WHERE p\.organization_id = ANY\(CAST\(\$3 AS integer\[\]\)\)/,
        );
        expect(walk.sql).toMatch(
          /ORDER BY t\.id\s+LIMIT \$4\s+OFFSET \$5\s+\) picked/,
        );
        // the other tables join only the trees of the page, in its order
        expect(walk.sql).toMatch(/JOIN trees ON trees\.id = picked\.id/);
        expect(walk.sql).toMatch(/ORDER BY trees\.id\s*$/);
        expect(isWalk(queries[4].sql)).toBe(true);
      });

      // Answers like `answer`, but the walk gets `walkRows` and the form of
      // today gets `listRows`.
      function answerWalk(
        total: number,
        walkRows: unknown[],
        listRows: unknown[],
      ) {
        const queries: { sql: string; bindings: unknown[] }[] = [];
        tracker.on('query', (query) => {
          queries.push({ sql: query.sql, bindings: query.bindings });
          if (isIdsRead(query.sql)) {
            query.response({ rows: [{ entity_id: 2005 }] });
          } else if (isCount(query.sql)) {
            query.response({ rows: [{ count: String(total) }] });
          } else {
            query.response({ rows: isWalk(query.sql) ? walkRows : listRows });
          }
        });
        return queries;
      }

      it('uses the form of today when the walk finds less than the page, and skips the walk in the next requests', async () => {
        const listRows = [{ id: 4285601 }, { id: 4285624 }];
        const queries = answerWalk(425670, [], listRows);

        const first = await repo.getPageByOrganization(2005, {
          limit: 2,
          offset: 0,
        });
        const second = await repo.getPageByOrganization(2005, {
          limit: 2,
          offset: 0,
        });

        expect(first).toEqual({ trees: listRows, total: 425670 });
        expect(second).toEqual(first);
        const kinds = queries.map((q) => {
          if (isIdsRead(q.sql)) return 'ids';
          if (isCount(q.sql)) return 'count';
          return isWalk(q.sql) ? 'walk' : 'list';
        });
        expect(kinds).toEqual(['ids', 'count', 'walk', 'list', 'ids', 'list']);
      });

      it('still walks the first page after a short walk of a later page', async () => {
        const queries = answerWalk(425670, [], [{ id: 1 }]);

        await repo.getPageByOrganization(2005, { limit: 20, offset: 400000 });
        await repo.getPageByOrganization(2005, { limit: 20, offset: 0 });

        expect(queries.filter((q) => isWalk(q.sql))).toHaveLength(2);
      });

      it('reads the page values of the route as numbers (the route gives text)', async () => {
        const queries = answer(
          [178],
          [{ id: 294378 }, { id: 312934 }],
          3285671,
        );
        // the router passes the query values as they come, so as text
        const options = { limit: '2', offset: '20' } as unknown as {
          limit: number;
          offset: number;
        };

        const page = await repo.getPageByOrganization(178, options);

        expect(page.trees).toEqual([{ id: 294378 }, { id: 312934 }]);
        // the full page of the walk is the answer: no form of today after it
        expect(queries).toHaveLength(3);
        expect(queries[2].bindings).toEqual([4928506, 178, [178], 2, 20]);
      });

      it('does not walk for a page past the kept total', async () => {
        const queries = answerWalk(425670, [], [{ id: 1 }]);

        await repo.getPageByOrganization(2005, { limit: 20, offset: 425660 });

        expect(queries.filter((q) => isWalk(q.sql))).toHaveLength(0);
      });
    });

    it('gives an old total at once, and counts again in the background with a time limit of 30 s', async () => {
      const start = Date.UTC(2026, 11, 6, 3, 0, 0);
      const now = jest.spyOn(Date, 'now').mockReturnValue(start);
      let total = 3285671;
      const queries: { sql: string; bindings: unknown[] }[] = [];
      tracker.on('query', (query) => {
        queries.push({ sql: query.sql, bindings: query.bindings });
        if (isIdsRead(query.sql)) {
          query.response({ rows: [{ entity_id: 178 }] });
        } else if (isCount(query.sql)) {
          query.response({ rows: [{ count: String(total) }] });
        } else {
          query.response({ rows: [{ id: 1 }] });
        }
      });
      await repo.getPageByOrganization(178, { limit: 1, offset: 0 });
      now.mockReturnValue(start + 24 * 60 * 60 * 1000);
      total = 3290000;
      queries.length = 0;

      const old = await repo.getPageByOrganization(178, {
        limit: 1,
        offset: 0,
      });
      await new Promise((resolve) => setImmediate(resolve));
      const fresh = await repo.getPageByOrganization(178, {
        limit: 1,
        offset: 0,
      });

      expect(old.total).toBe(3285671);
      expect(fresh.total).toBe(3290000);
      const background = queries.filter(
        (q) => /^(BEGIN|COMMIT)|set_config/.test(q.sql) || isCount(q.sql),
      );
      expect(background.map((q) => q.sql.split(' ')[0])).toEqual([
        'BEGIN;',
        'SELECT',
        'SELECT',
        'COMMIT;',
      ]);
      expect(background[1].sql).toBe(
        "SELECT set_config('statement_timeout', $1, true)",
      );
      expect(background[1].bindings).toEqual(['30000']);
      expect(isCount(background[2].sql)).toBe(true);
      now.mockRestore();
    });

    it('keeps a total from 100,000 to 300,000 but lists with the form of today', async () => {
      const queries = answer([1333], [{ id: 38 }], 150000);

      await repo.getPageByOrganization(1333, { limit: 20, offset: 0 });
      const second = await repo.getPageByOrganization(1333, {
        limit: 20,
        offset: 0,
      });

      expect(second).toEqual({ trees: [{ id: 38 }], total: 150000 });
      expect(queries.filter((q) => isCount(q.sql))).toHaveLength(1);
      expect(queries.filter((q) => /t\.id < /.test(q.sql))).toHaveLength(0);
      expect(queries[queries.length - 1].sql).toMatch(
        /WITH tree_ids AS MATERIALIZED/,
      );
    });
  });
});
