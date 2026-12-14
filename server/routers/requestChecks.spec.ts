import mockDb from 'mock-knex';
import request from 'supertest';
import server from 'app';
import knex from 'infra/database/knex';

// The routes check the form of a value before a statement runs: an id must
// be a uuid, and the points of a geometry must be numbers.
describe('the routes check the values of a request', () => {
  let tracker: ReturnType<typeof mockDb.getTracker>;
  let queries: { sql: string; bindings: unknown[] }[];

  beforeEach(() => {
    mockDb.mock(knex);
    tracker = mockDb.getTracker();
    tracker.install();
    queries = [];
    tracker.on('query', (query) => {
      queries.push({ sql: query.sql, bindings: query.bindings || [] });
      let rows: Record<string, unknown>[] = [{ id: 951836 }];
      if (/count\(/i.test(query.sql)) {
        rows = [{ count: '1' }];
      } else if (/ST_EXTENT/i.test(query.sql)) {
        rows = [{ bounds: 'BOX(1 2,3 4)' }];
      }
      // A raw statement answers { rows }, a query of the builder the rows.
      query.response(Object.assign([...rows], { rows }));
    });
  });

  afterEach(() => {
    tracker.uninstall();
    mockDb.unmock(knex);
  });

  const UUID = '5f607182-93a4-4c5b-86d7-e8f90a1b2c34';

  // A geoJsonStr value: a list of points of the form of the web map.
  const geoJson = (points: unknown[][]) =>
    encodeURIComponent(
      JSON.stringify(points.map((p) => ({ geometry: { coordinates: p } }))),
    );

  describe.each(['/tokens', '/v2/tokens'])('%s/:tokenId', (base) => {
    it.each([
      ["x'y"],
      [`${UUID}'`],
      [`[${UUID}]`],
      [`${UUID.replace(/-/g, ':')}`],
    ])('answers 422 for %s, with no statement', async (value) => {
      const res = await request(server).get(
        `${base}/${encodeURIComponent(value)}`,
      );
      expect(res.statusCode).toBe(422);
      expect(queries).toHaveLength(0);
    });

    it('reads a token by its uuid, in upper or lower case', async () => {
      const lower = await request(server).get(`${base}/${UUID}`);
      const upper = await request(server).get(`${base}/${UUID.toUpperCase()}`);
      expect(lower.statusCode).toBe(200);
      expect(upper.statusCode).toBe(200);
    });
  });

  describe('/species?wallet_id=', () => {
    it('answers 422 for a value that is not a uuid, with no statement', async () => {
      const res = await request(server).get(
        `/species?wallet_id=${encodeURIComponent("x'y")}`,
      );
      expect(res.statusCode).toBe(422);
      expect(queries).toHaveLength(0);
    });

    it('reads the species of a wallet by its uuid', async () => {
      const res = await request(server).get(`/species?wallet_id=${UUID}`);
      expect(res.statusCode).toBe(200);
      expect(queries).toHaveLength(1);
      expect(queries[0].bindings).toContain(UUID);
    });
  });

  describe('/trees?geoJsonStr=', () => {
    it.each([
      ['text that is not JSON', encodeURIComponent('not json')],
      ['an empty list', encodeURIComponent('[]')],
      ['an object', encodeURIComponent('{"geometry":{}}')],
      [
        'a coordinate that is text',
        geoJson([
          ['(SELECT 36)', 1],
          [37, 1],
          [36.5, 2.5],
        ]),
      ],
      ['a point with 1 coordinate', geoJson([[36], [37, 1], [36.5, 2.5]])],
      ['a point with no geometry', encodeURIComponent('[{}]')],
    ])('answers 422 for %s, with no statement', async (_, value) => {
      const res = await request(server).get(`/trees?geoJsonStr=${value}`);
      expect(res.statusCode).toBe(422);
      expect(queries).toHaveLength(0);
    });

    it('reads the trees in the hull of the points, with the coordinates bound', async () => {
      const res = await request(server).get(
        `/trees?geoJsonStr=${geoJson([
          [36, 1],
          [37, 1],
          [36.5, 2.5],
        ])}`,
      );
      expect(res.statusCode).toBe(200);
      expect(res.body.trees).toEqual([{ id: 951836 }]);
      expect(queries).toHaveLength(2);
      queries.forEach((query) => {
        expect(query.sql).not.toMatch(/ST_MakePoint\(\d/i);
        expect(query.bindings.slice(0, 8)).toEqual([
          36, 1, 37, 1, 36.5, 2.5, 36, 1,
        ]);
      });
    });
  });

  describe('/organizations?ids=', () => {
    it('answers 422 for an id that is not an integer, with no statement', async () => {
      const res = await request(server).get('/organizations?ids=[1.5]');
      expect(res.statusCode).toBe(422);
      expect(queries).toHaveLength(0);
    });
  });

  const boundValues = () =>
    queries.flatMap((query) => query.bindings.flat() as unknown[]);

  // PostgreSQL reads a bound text as the type of its column, and an integer
  // column refuses the text "10.0". So a number goes on in its usual form.
  describe('a number in another form of text', () => {
    it.each([
      ['/planters?limit=10.0', '10', '10.0'],
      ['/planters?keyword=Ad&limit=1e1', '10', '1e1'],
      ['/wallets?limit=10.0', '10', '10.0'],
      [`/tokens?wallet=${UUID}&offset=0.0`, '0', '0.0'],
      ['/trees?tag=example&limit=10.0', '10', '10.0'],
      [`/trees?wallet_id=${UUID}&limit=1e1`, '10', '1e1'],
      ['/v2/growers?keyword=Ad&limit=1e1', '10', '1e1'],
      ['/organizations?planter_id=940.0', '940', '940.0'],
      [`/organizations?ids=${encodeURIComponent('["1.0"]')}`, '1', '1.0'],
      ['/species?planter_id=940.0', '940', '940.0'],
      ['/bounds?planter_id=940.0', '940', '940.0'],
      ['/bounds?organisation_id=1.0', '1', '1.0'],
    ])('%s binds %s', async (path, usual, text) => {
      const res = await request(server).get(path);
      expect(res.statusCode).toBe(200);
      expect(boundValues()).toContain(usual);
      expect(boundValues()).not.toContain(text);
    });

    it('sends the limit and the offset back in their usual form', async () => {
      const res = await request(server).get('/wallets?limit=10.0&offset=2');
      expect(res.body).toMatchObject({ limit: '10', offset: '2' });
    });

    it('keeps the text of a boolean (the route compares the text "true")', async () => {
      const res = await request(server).get(
        `/tokens?wallet=${UUID}&withPlanter=true`,
      );
      expect(res.statusCode).toBe(200);
      expect(queries[0].sql).toMatch(/join public\.planter/i);
    });
  });

  describe('an id above the range of an integer column', () => {
    it.each([
      '/organizations?planter_id=2147483648',
      '/v2/organizations?planter_id=2147483648',
      '/species?planter_id=2147483648',
      '/species?organization_id=2147483648',
      '/planters?organization_id=2147483648',
      '/trees?planter_id=2147483648',
      '/trees?organization_id=2147483648',
      '/v2/trees?organization_id=2147483648',
      '/bounds?planter_id=2147483648',
      '/bounds?organisation_id=2147483648',
    ])('%s answers 422, with no statement', async (path) => {
      const res = await request(server).get(path);
      expect(res.statusCode).toBe(422);
      expect(queries).toHaveLength(0);
    });

    it('takes the largest id of an integer column', async () => {
      const res = await request(server).get(
        '/organizations?planter_id=2147483647',
      );
      expect(res.statusCode).toBe(200);
    });
  });

  // The routes test a filter with `if (value)`: an id of 0 keeps its filter,
  // so the id of the request is bound (the text "0"; nearest parses it). A
  // default offset of 0 is the number 0, so it does not count here.
  describe('an id of 0', () => {
    it.each([
      ['/trees?planter_id=0', '0'],
      ['/trees?organization_id=0.0', '0'],
      ['/v2/trees?organization_id=0', '0'],
      ['/species?planter_id=0', '0'],
      ['/species?organization_id=0', '0'],
      ['/planters?organization_id=0', '0'],
      ['/organizations?planter_id=0', '0'],
      ['/v2/organizations?planter_id=0', '0'],
      ['/bounds?planter_id=0', '0'],
      ['/bounds?organisation_id=0', '0'],
      ['/gis/location/nearest?zoom_level=15&lat=1&lng=2&planter_id=0', 0],
    ])('%s keeps its filter', async (path, id) => {
      const res = await request(server).get(path);
      expect(res.statusCode).toBeLessThan(500);
      expect(boundValues()).toContain(id);
    });
  });

  // `Joi.string().uuid()` also takes forms that PostgreSQL refuses (brackets).
  // The routes take one form: PostgreSQL also takes braces, but the clients
  // send the usual form.
  describe('a uuid in another form', () => {
    it.each([
      ['/trees?wallet_id=', `[${UUID}]`],
      ['/v2/trees?wallet_id=', `[${UUID}]`],
      ['/v2/trees?planter_id=', `[${UUID}]`],
      ['/transactions?token_id=', `{${UUID}}`],
      ['/transactions?wallet_id=', `{${UUID}}`],
      ['/v2/organizations?grower_id=', `{${UUID}}`],
      ['/v2/organizations?ids=', JSON.stringify([`[${UUID}]`])],
      ['/trees/', `[${UUID}]`],
    ])('%s%s answers 422, with no statement', async (path, value) => {
      const res = await request(server).get(
        `${path}${encodeURIComponent(value)}`,
      );
      expect(res.statusCode).toBe(422);
      expect(queries).toHaveLength(0);
    });

    it.each([
      '/trees?wallet_id=',
      '/v2/trees?wallet_id=',
      '/transactions?token_id=',
      '/transactions?wallet_id=',
      '/v2/organizations?grower_id=',
    ])('%s takes a uuid in upper or lower case', async (path) => {
      const lower = await request(server).get(`${path}${UUID}`);
      const upper = await request(server).get(`${path}${UUID.toUpperCase()}`);
      expect(lower.statusCode).toBe(200);
      expect(upper.statusCode).toBe(200);
    });

    it.each([
      ['/trees/', (uuid: string) => uuid],
      [
        '/v2/organizations?ids=',
        (uuid: string) => encodeURIComponent(JSON.stringify([uuid])),
      ],
    ])('%s takes a uuid in upper or lower case', async (path, form) => {
      const lower = await request(server).get(`${path}${form(UUID)}`);
      const upper = await request(server).get(
        `${path}${form(UUID.toUpperCase())}`,
      );
      expect(lower.statusCode).toBe(200);
      expect(upper.statusCode).toBe(200);
    });
  });
});
