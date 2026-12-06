import mockDb from 'mock-knex';
import request from 'supertest';
import server from 'app';
import knex from 'infra/database/knex';
import { forgetOrganizationTotals } from 'infra/database/organizationTotals';

describe('trees list route', () => {
  let tracker: ReturnType<typeof mockDb.getTracker>;
  let queries: string[];

  beforeEach(() => {
    mockDb.mock(knex);
    tracker = mockDb.getTracker();
    tracker.install();
    queries = [];
    tracker.on('query', (query) => {
      queries.push(query.sql);
      if (/getEntityRelationshipChildren/.test(query.sql)) {
        query.response({ rows: [{ entity_id: 178 }] });
      } else if (/COUNT\(\*\)/i.test(query.sql)) {
        query.response({ rows: [{ count: '3285671' }] });
      } else {
        query.response({ rows: [{ id: 294378 }, { id: 312934 }] });
      }
    });
  });

  afterEach(() => {
    tracker.uninstall();
    mockDb.unmock(knex);
    forgetOrganizationTotals();
  });

  it('answers the page and the total of an organization in the same shape as before', async () => {
    const res = await request(server).get(
      '/trees?organization_id=178&limit=2&offset=0',
    );

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({
      total: 3285671,
      // the route answers the page values as text, as before
      offset: '0',
      limit: '2',
      trees: [{ id: 294378 }, { id: 312934 }],
    });
    // the ids of the organization 1 time, the count, then the walk
    expect(queries).toHaveLength(3);
    expect(queries[2]).toMatch(/t\.id < \$1/);
  });
});
