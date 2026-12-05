import mockDb from 'mock-knex';
import Session from './Session';
import TreeRepositoryV2 from './TreeRepositoryV2';

describe('TreeRepositoryV2', () => {
  const session = new Session();
  const repo = new TreeRepositoryV2(session);
  const tracker = mockDb.getTracker();

  beforeEach(() => {
    mockDb.mock(session.getDB());
    tracker.install();
  });

  afterEach(() => {
    tracker.uninstall();
    mockDb.unmock(session.getDB());
  });

  it('getById', async () => {
    tracker.on('query', (query) => {
      expect(query.sql).toBe(
        'select * from "treetracker"."tree" where "id" = $1 limit $2',
      );
      query.response([{ id: 'uuid' }]);
    });

    const result = await repo.getById('uuid');
    expect(result).toMatchObject({
      id: 'uuid',
    });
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

    it('lists the trees of the organization with the ids as one array binding and the page as bindings', async () => {
      const queries = answer([1994, 1404], [{ id: 1 }]);

      const result = await repo.getByOrganization(1994, {
        limit: 20,
        offset: 40,
      });

      expect(result).toEqual([{ id: 1 }]);
      expect(queries).toHaveLength(2);
      expect(queries[0].sql).toMatch(
        /^SELECT DISTINCT children\.entity_id FROM getEntityRelationshipChildren\(\$1\) AS children$/,
      );
      expect(queries[0].bindings).toEqual([1994]);
      expect(queries[1].bindings).toEqual([[1994, 1404], 20, 40]);
      expect(queries[1].sql).not.toMatch(/1994/);
      expect(queries[1].sql).not.toMatch(/getEntityRelationshipChildren/i);
      expect(queries[1].sql).toMatch(
        /planter\.organization_id = ANY\(CAST\(\$1 AS integer\[\]\)\)/,
      );
      expect(queries[1].sql).toMatch(/LIMIT \$2\s+OFFSET \$3/);
    });

    it('counts the trees of the organization with the ids as one array binding', async () => {
      const queries = answer([1994], [{ count: '22' }]);

      const total = await repo.getByOrganization(
        1994,
        { limit: 20, offset: 0 },
        true,
      );

      expect(total).toBe(22);
      expect(queries).toHaveLength(2);
      expect(queries[0].bindings).toEqual([1994]);
      expect(queries[1].bindings).toEqual([[1994]]);
      expect(queries[1].sql).not.toMatch(/1994/);
      expect(queries[1].sql).not.toMatch(/getEntityRelationshipChildren/i);
      expect(queries[1].sql).toMatch(
        /planter\.organization_id = ANY\(CAST\(\$1 AS integer\[\]\)\)/,
      );
    });
  });
});
