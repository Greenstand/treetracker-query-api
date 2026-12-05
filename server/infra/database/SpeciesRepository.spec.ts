import mockDb from 'mock-knex';
import Session from './Session';
import SpeciesRepository from './SpeciesRepository';

describe('SpeciesRepository', () => {
  const session = new Session();
  const repo = new SpeciesRepository(session);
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
    it('lists the species of the organization with the ids as one array binding and the values as bindings', async () => {
      const queries = answer([1994, 1404], [{ id: 3, total: '12' }]);

      const result = await repo.getByOrganization(1994, {
        limit: 20,
        offset: 40,
      });

      expect(result).toEqual([{ id: 3, total: '12' }]);
      expect(queries).toHaveLength(2);
      expect(queries[0].sql).toMatch(
        /^SELECT DISTINCT children\.entity_id FROM getEntityRelationshipChildren\(\$1\) AS children$/,
      );
      expect(queries[0].bindings).toEqual([1994]);
      expect(queries[1].bindings).toEqual([[1994, 1404], 1994, 20, 40]);
      expect(queries[1].sql).not.toMatch(/1994/);
      expect(queries[1].sql).not.toMatch(/getEntityRelationshipChildren/i);
      expect(queries[1].sql).toMatch(
        /p\.organization_id = ANY\(CAST\(\$1 AS integer\[\]\)\)/,
      );
      expect(queries[1].sql).toMatch(/ss\.planting_organization_id = \$2/);
      expect(queries[1].sql).toMatch(/LIMIT \$3\s+OFFSET \$4/);
    });
  });

  describe('countByOrganization', () => {
    it('counts the species of the organization with the ids as one array binding and the id as a binding', async () => {
      const queries = answer([1994], [{ id: 3 }, { id: 5 }]);

      const total = await repo.countByOrganization(1994);

      expect(total).toBe(2);
      expect(queries).toHaveLength(2);
      expect(queries[0].bindings).toEqual([1994]);
      expect(queries[1].bindings).toEqual([[1994], 1994]);
      expect(queries[1].sql).not.toMatch(/1994/);
      expect(queries[1].sql).not.toMatch(/getEntityRelationshipChildren/i);
      expect(queries[1].sql).toMatch(
        /p\.organization_id = ANY\(CAST\(\$1 AS integer\[\]\)\)/,
      );
      expect(queries[1].sql).toMatch(/ss\.planting_organization_id = \$2/);
    });
  });
});
