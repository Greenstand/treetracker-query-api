import log from 'loglevel';
import mockDb from 'mock-knex';
import GisRepository from './GisRepository';
import Session from './Session';

const tracker = mockDb.getTracker();

type Answer = Record<string, unknown>[];

// Records the SQL (with its whitespace made single spaces) and the bindings
// of each query. `answer` gives the rows for each SQL, or an error for the
// query.
function recordQueries(answer: (sql: string) => Answer | Error) {
  const queries: { sql: string; bindings: unknown[] }[] = [];
  tracker.on('query', (query) => {
    const sql = query.sql.replace(/\s+/g, ' ').trim();
    queries.push({ sql, bindings: query.bindings });
    const rows = answer(sql);
    if (rows instanceof Error) {
      query.reject(rows);
    } else {
      query.response({ rows });
    }
  });
  return queries;
}

// The error of PostgreSQL for a statement that it stopped at its
// statement_timeout.
function stoppedAtTheLimit() {
  return Object.assign(
    new Error('canceling statement due to statement timeout'),
    { code: '57014' },
  );
}

// A repository on a session whose database is mocked for each test.
function mockedRepository() {
  const session = new Session();
  beforeEach(() => {
    mockDb.mock(session.getDB());
    tracker.install();
  });
  afterEach(() => {
    tracker.uninstall();
    mockDb.unmock(session.getDB());
    jest.restoreAllMocks();
  });
  return new GisRepository(session);
}

describe('GisRepository.getNearest at zoom 15 and more', () => {
  const repo = mockedRepository();

  const point = { zoom_level: '16', lat: '-4.79', lng: '38.3' };
  // Step 1 reads the planters of the filter as one step, then the trees of
  // each planter through the index of trees.planter_id.
  const firstRead = (planters: string) =>
    `WITH filter_planters AS MATERIALIZED ( ${planters} ), filter_trees AS MATERIALIZED ( SELECT planter_trees.estimated_geometric_location FROM filter_planters CROSS JOIN LATERAL ( SELECT trees.estimated_geometric_location FROM trees WHERE trees.planter_id = filter_planters.id AND trees.active = true LIMIT $2 ) AS planter_trees LIMIT $3 )`;
  const treeNearE = '{"type":"Point","coordinates":[38.57,-4.79]}';

  // The answer of the read of the trees of a filter, up to the cap.
  function filterTrees(treeCount: number, nearest: string | null) {
    return (sql: string): Answer =>
      sql.includes('tree_count')
        ? [{ tree_count: String(treeCount), st_asgeojson: nearest }]
        : [];
  }

  describe('one planter filter', () => {
    it('sets the time limit in a transaction, then reads the trees of the planter through its index up to the cap, with each value as a binding', async () => {
      const queries = recordQueries(filterTrees(150, treeNearE));

      const nearest = await repo.getNearest({ ...point, planter_id: '1858' });

      expect(nearest).toEqual({ type: 'Point', coordinates: [38.57, -4.79] });
      expect(queries.map((q) => q.sql.split(' ')[0])).toEqual([
        'BEGIN;',
        'SELECT',
        'WITH',
        'COMMIT;',
      ]);
      expect(queries[1].sql).toBe(
        "SELECT set_config('statement_timeout', $1, true)",
      );
      expect(queries[1].bindings).toEqual(['5000']);
      const read = queries[2];
      expect(read.sql).toContain(firstRead('SELECT CAST($1 AS integer) AS id'));
      expect(read.bindings).toEqual([1858, 50001, 50001, 38.3, -4.79]);
      expect(read.sql).not.toMatch(/1858|38\.3|4\.79/);
      expect(read.sql).not.toContain('ST_Project');
    });

    it('reads the trees in the order of their distance, with no box, when the planter has more trees than the cap', async () => {
      const queries = recordQueries((sql) =>
        sql.includes('tree_count')
          ? [{ tree_count: '50001', st_asgeojson: treeNearE }]
          : [{ st_asgeojson: '{"type":"Point","coordinates":[38.31,-4.79]}' }],
      );

      const nearest = await repo.getNearest({ ...point, planter_id: '3706' });

      expect(nearest).toEqual({ type: 'Point', coordinates: [38.31, -4.79] });
      expect(queries.map((q) => q.sql.split(' ')[0])).toEqual([
        'BEGIN;',
        'SELECT',
        'WITH',
        'SELECT',
        'COMMIT;',
      ]);
      const ordered = queries[3];
      expect(ordered.sql).toContain('trees.planter_id = $1');
      expect(ordered.sql).toContain(
        'ORDER BY trees.estimated_geometric_location <-> ST_SetSRID(ST_MakePoint($2, $3), 4326) LIMIT 1',
      );
      expect(ordered.bindings).toEqual([3706, 38.3, -4.79]);
      expect(ordered.sql).not.toContain('ST_Project');
      expect(ordered.sql).not.toContain('&&');
    });

    it('answers null at once when the planter has no active tree', async () => {
      const queries = recordQueries(filterTrees(0, null));

      const nearest = await repo.getNearest({ ...point, planter_id: '99' });

      expect(nearest).toBeNull();
      expect(queries.map((q) => q.sql.split(' ')[0])).toEqual([
        'BEGIN;',
        'SELECT',
        'WITH',
        'COMMIT;',
      ]);
    });
  });

  describe('one map name or organization filter', () => {
    // The condition on the planters with the ids of the organization and of
    // its child organizations as one array binding.
    const organizationIds =
      'planter.organization_id = ANY(CAST($1 AS integer[]))';
    // Answers the read of the organization ids with `ids`, and each other
    // query with `answer`.
    const withIds =
      (ids: number[], answer: (sql: string) => Answer) =>
      (sql: string): Answer =>
        sql.includes('getEntityRelationshipChildren')
          ? ids.map((id) => ({ entity_id: id }))
          : answer(sql);
    it('reads the ids of the organization of a map name in the transaction with the time limit, with the map name as a binding, then the trees of each planter through the planter index up to the cap', async () => {
      const queries = recordQueries(
        withIds([178, 179], filterTrees(4000, treeNearE)),
      );

      const nearest = await repo.getNearest({ ...point, map_name: 'freetown' });

      expect(nearest).toEqual({ type: 'Point', coordinates: [38.57, -4.79] });
      expect(queries.map((q) => q.sql.split(' ')[0])).toEqual([
        'BEGIN;',
        'SELECT',
        'SELECT',
        'WITH',
        'COMMIT;',
      ]);
      expect(queries[2].sql).toBe(
        'SELECT DISTINCT children.entity_id FROM getEntityRelationshipChildren((SELECT id FROM entity WHERE map_name = $1)) AS children',
      );
      expect(queries[2].bindings).toEqual(['freetown']);
      const read = queries[3];
      expect(read.sql).toContain(
        firstRead(`SELECT planter.id FROM planter WHERE ${organizationIds}`),
      );
      expect(read.sql).not.toContain('JOIN planter');
      expect(read.sql).not.toMatch(/getEntityRelationshipChildren/i);
      expect(read.bindings).toEqual([[178, 179], 50001, 50001, 38.3, -4.79]);
      expect(read.sql).not.toContain('freetown');
    });

    it('reads the ids of an organization id in the transaction with the time limit, then the trees of its planters up to the cap, with the ids as one array binding', async () => {
      const queries = recordQueries(
        withIds([178, 179], filterTrees(4000, treeNearE)),
      );

      await repo.getNearest({ ...point, organization_id: '178' });

      expect(queries.map((q) => q.sql.split(' ')[0])).toEqual([
        'BEGIN;',
        'SELECT',
        'SELECT',
        'WITH',
        'COMMIT;',
      ]);
      expect(queries[2].sql).toBe(
        'SELECT DISTINCT children.entity_id FROM getEntityRelationshipChildren($1) AS children',
      );
      expect(queries[2].bindings).toEqual([178]);
      const read = queries[3];
      expect(read.sql).toContain(
        firstRead(`SELECT planter.id FROM planter WHERE ${organizationIds}`),
      );
      expect(read.sql).not.toMatch(/getEntityRelationshipChildren/i);
      expect(read.bindings).toEqual([[178, 179], 50001, 50001, 38.3, -4.79]);
    });

    it('reads the trees in the order of their distance with the ids as one array binding when the organization has more trees than the cap', async () => {
      const queries = recordQueries(
        withIds([178, 179], (sql) =>
          sql.includes('tree_count')
            ? [{ tree_count: '50001', st_asgeojson: treeNearE }]
            : [
                {
                  st_asgeojson: '{"type":"Point","coordinates":[38.31,-4.79]}',
                },
              ],
        ),
      );

      const nearest = await repo.getNearest({
        ...point,
        organization_id: '178',
      });

      expect(nearest).toEqual({ type: 'Point', coordinates: [38.31, -4.79] });
      const ordered = queries[4];
      expect(ordered.sql).toContain(
        'JOIN planter ON trees.planter_id = planter.id',
      );
      expect(ordered.sql).toContain(`AND ${organizationIds}`);
      expect(ordered.sql).not.toMatch(/getEntityRelationshipChildren/i);
      expect(ordered.bindings).toEqual([[178, 179], 38.3, -4.79]);
    });

    it('reads the trees in the order of their distance with the ids as one array binding when the map name has more trees than the cap', async () => {
      const queries = recordQueries(
        withIds([178, 179], (sql) =>
          sql.includes('tree_count')
            ? [{ tree_count: '50001', st_asgeojson: treeNearE }]
            : [
                {
                  st_asgeojson: '{"type":"Point","coordinates":[38.31,-4.79]}',
                },
              ],
        ),
      );

      const nearest = await repo.getNearest({ ...point, map_name: 'freetown' });

      expect(nearest).toEqual({ type: 'Point', coordinates: [38.31, -4.79] });
      const ordered = queries[4];
      expect(ordered.sql).toContain(
        'JOIN planter ON trees.planter_id = planter.id',
      );
      expect(ordered.sql).toContain(`AND ${organizationIds}`);
      expect(ordered.sql).not.toMatch(/getEntityRelationshipChildren/i);
      expect(ordered.sql).toContain('ST_MakePoint($2, $3)');
      expect(ordered.bindings).toEqual([[178, 179], 38.3, -4.79]);
    });
  });

  describe('no filter, a wallet filter, or more than one filter', () => {
    const walletId = '0faf4970-ac66-4bbc-a68a-c1e1881211fc';
    const orderedOnly = () => (sql: string) =>
      sql.startsWith('SELECT ST_AsGeoJSON')
        ? [{ st_asgeojson: treeNearE }]
        : [];

    it('reads all trees in the order of their distance when there is no filter', async () => {
      const queries = recordQueries(orderedOnly());

      const nearest = await repo.getNearest(point);

      expect(nearest).toEqual({ type: 'Point', coordinates: [38.57, -4.79] });
      expect(queries.map((q) => q.sql.split(' ')[0])).toEqual([
        'BEGIN;',
        'SELECT',
        'SELECT',
        'COMMIT;',
      ]);
      expect(queries[2].sql).toContain('WHERE trees.active = true ORDER BY');
      expect(queries[2].bindings).toEqual([38.3, -4.79]);
      expect(queries[2].sql).not.toContain('ST_Project');
    });

    it('reads the trees of a wallet id in the order of their distance, with the id as a binding', async () => {
      const queries = recordQueries(orderedOnly());

      await repo.getNearest({ ...point, wallet_id: walletId });

      expect(queries).toHaveLength(4);
      const ordered = queries[2];
      expect(ordered.sql).toContain(
        'JOIN wallet.token ON trees.uuid = wallet.token.capture_id::text JOIN wallet.wallet ON wallet.token.wallet_id = wallet.wallet.id',
      );
      expect(ordered.sql).toContain('AND wallet.token.wallet_id = $1');
      expect(ordered.bindings).toEqual([walletId, 38.3, -4.79]);
      expect(ordered.sql).not.toContain(walletId);
    });

    it('reads the trees of a wallet name in the order of their distance, with the name as a binding', async () => {
      const queries = recordQueries(orderedOnly());

      await repo.getNearest({ ...point, wallet_id: 'wallet-one' });

      const ordered = queries[2];
      expect(ordered.sql).toContain('AND wallet.wallet.name = $1');
      expect(ordered.bindings).toEqual(['wallet-one', 38.3, -4.79]);
      expect(ordered.sql).not.toContain('wallet-one');
    });

    it('reads the trees of all filters in the order of their distance when there is more than one filter', async () => {
      const queries = recordQueries((sql) =>
        sql.includes('getEntityRelationshipChildren')
          ? [{ entity_id: 178 }]
          : orderedOnly()(sql),
      );

      await repo.getNearest({
        ...point,
        planter_id: '1858',
        map_name: 'freetown',
      });

      expect(queries).toHaveLength(5);
      expect(queries[2].bindings).toEqual(['freetown']);
      const ordered = queries[3];
      expect(ordered.sql).toContain('AND trees.planter_id = $1');
      expect(ordered.sql).toContain(
        'AND planter.organization_id = ANY(CAST($2 AS integer[]))',
      );
      expect(ordered.bindings).toEqual([1858, [178], 38.3, -4.79]);
    });
  });

  describe('the time limit', () => {
    it('answers null and writes one log line without the filter values when the database stops a statement at the limit', async () => {
      const warn = jest.spyOn(log, 'warn').mockImplementation(() => undefined);
      const queries = recordQueries((sql) =>
        sql.startsWith('WITH') ? stoppedAtTheLimit() : [],
      );

      const nearest = await repo.getNearest({ ...point, planter_id: '1858' });

      expect(nearest).toBeNull();
      expect(queries.map((q) => q.sql.split(' ')[0])).toEqual([
        'BEGIN;',
        'SELECT',
        'WITH',
        'ROLLBACK',
      ]);
      const lines = warn.mock.calls.map((call) => call.join(' '));
      const stops = lines.filter((line) =>
        line.startsWith('nearest: stopped at the time limit'),
      );
      expect(stops).toHaveLength(1);
      expect(stops[0]).not.toMatch(/1858|38\.3|4\.79/);
    });

    it('fails the request for any other database error', async () => {
      recordQueries((sql) =>
        sql.startsWith('WITH')
          ? Object.assign(new Error('relation does not exist'), {
              code: '42P01',
            })
          : [],
      );

      await expect(
        repo.getNearest({ ...point, planter_id: '1858' }),
      ).rejects.toMatchObject({ code: '42P01' });
    });
  });

  describe('the settings', () => {
    const saved = {
      cap: process.env.NEAREST_FILTER_TREE_CAP,
      limit: process.env.NEAREST_TIME_LIMIT_MS,
    };

    afterEach(() => {
      process.env.NEAREST_FILTER_TREE_CAP = saved.cap;
      process.env.NEAREST_TIME_LIMIT_MS = saved.limit;
      if (saved.cap === undefined) delete process.env.NEAREST_FILTER_TREE_CAP;
      if (saved.limit === undefined) delete process.env.NEAREST_TIME_LIMIT_MS;
    });

    it('takes the cap from NEAREST_FILTER_TREE_CAP', async () => {
      process.env.NEAREST_FILTER_TREE_CAP = '100';
      const atTheCap = recordQueries(filterTrees(100, treeNearE));

      await repo.getNearest({ ...point, planter_id: '1858' });

      expect(atTheCap[2].bindings).toEqual([1858, 101, 101, 38.3, -4.79]);
      expect(atTheCap).toHaveLength(4);

      tracker.uninstall();
      tracker.install();
      const aboveTheCap = recordQueries(filterTrees(101, treeNearE));

      await repo.getNearest({ ...point, planter_id: '1858' });

      expect(aboveTheCap.map((q) => q.sql.split(' ')[0])).toEqual([
        'BEGIN;',
        'SELECT',
        'WITH',
        'SELECT',
        'COMMIT;',
      ]);
    });

    it('takes the time limit from NEAREST_TIME_LIMIT_MS, and names it in the log line', async () => {
      process.env.NEAREST_TIME_LIMIT_MS = '750';
      const warn = jest.spyOn(log, 'warn').mockImplementation(() => undefined);
      const queries = recordQueries((sql) =>
        sql.startsWith('WITH') ? stoppedAtTheLimit() : [],
      );

      await repo.getNearest({ ...point, planter_id: '1858' });

      expect(queries[1].bindings).toEqual(['750']);
      const lines = warn.mock.calls.map((call) => call.join(' '));
      expect(lines).toContain('nearest: stopped at the time limit of 750 ms');
    });

    it.each(['', 'abc', '-1', '2.5'])(
      'uses the defaults for the value "%s"',
      async (value) => {
        process.env.NEAREST_FILTER_TREE_CAP = value;
        process.env.NEAREST_TIME_LIMIT_MS = value;
        const queries = recordQueries(filterTrees(150, treeNearE));

        await repo.getNearest({ ...point, planter_id: '1858' });

        expect(queries[1].bindings).toEqual(['5000']);
        expect(queries[2].bindings).toEqual([1858, 50001, 50001, 38.3, -4.79]);
      },
    );

    it('sends the limit 0, which turns the limit of PostgreSQL off', async () => {
      process.env.NEAREST_TIME_LIMIT_MS = '0';
      const queries = recordQueries(filterTrees(150, treeNearE));

      await repo.getNearest({ ...point, planter_id: '1858' });

      expect(queries[1].bindings).toEqual(['0']);
    });
  });
});

describe('GisRepository.getNearest at zoom 14 and less', () => {
  const repo = mockedRepository();

  // The default world view of the web map sends zoom 2.
  const worldView = { zoom_level: '2', lat: '20', lng: '17.5' };
  const regionCenter = '{"type":"Point","coordinates":[8.1,7.2]}';
  const nearestOnly = (sql: string): Answer =>
    sql.startsWith('SELECT ST_AsGeoJSON')
      ? [{ st_asgeojson: regionCenter }]
      : [];

  it('sets the time limit in a transaction at zoom 11 and less, then reads the nearest region center of that zoom level, with the zoom and the point as bindings', async () => {
    const queries = recordQueries(nearestOnly);

    const nearest = await repo.getNearest(worldView);

    expect(nearest).toEqual({ type: 'Point', coordinates: [8.1, 7.2] });
    expect(queries.map((q) => q.sql.split(' ')[0])).toEqual([
      'BEGIN;',
      'SELECT',
      'SELECT',
      'COMMIT;',
    ]);
    expect(queries[1].sql).toBe(
      "SELECT set_config('statement_timeout', $1, true)",
    );
    expect(queries[1].bindings).toEqual(['5000']);
    expect(queries[2].sql).toBe(
      'SELECT ST_AsGeoJSON(centroid) AS st_asgeojson FROM active_tree_region WHERE zoom_level = $1 ORDER BY active_tree_region.centroid <-> ST_SetSRID(ST_MakePoint($2, $3), 4326) LIMIT 1',
    );
    expect(queries[2].bindings).toEqual([2, 17.5, 20]);
  });

  it('sets the time limit in a transaction at zoom 12 to 14, then reads the nearest cluster, with the point as bindings', async () => {
    const queries = recordQueries(nearestOnly);

    const nearest = await repo.getNearest({ ...worldView, zoom_level: '13' });

    expect(nearest).toEqual({ type: 'Point', coordinates: [8.1, 7.2] });
    expect(queries.map((q) => q.sql.split(' ')[0])).toEqual([
      'BEGIN;',
      'SELECT',
      'SELECT',
      'COMMIT;',
    ]);
    expect(queries[1].sql).toBe(
      "SELECT set_config('statement_timeout', $1, true)",
    );
    expect(queries[1].bindings).toEqual(['5000']);
    expect(queries[2].sql).toBe(
      'SELECT ST_AsGeoJSON(location) AS st_asgeojson FROM clusters ORDER BY location <-> ST_SetSRID(ST_MakePoint($1, $2), 4326) LIMIT 1',
    );
    expect(queries[2].bindings).toEqual([17.5, 20]);
  });

  it.each([
    ['0', 'FROM active_tree_region'],
    ['11', 'FROM active_tree_region'],
    ['12', 'FROM clusters'],
    ['14', 'FROM clusters'],
    ['15', 'FROM trees'],
  ])('at zoom %s, reads %s with the time limit', async (zoom, from) => {
    const queries = recordQueries(() => []);

    await repo.getNearest({ ...worldView, zoom_level: zoom });

    expect(queries[1].bindings).toEqual(['5000']);
    expect(queries[2].sql).toContain(from);
  });

  it('answers null and writes one log line without the point when the database stops the statement at the limit', async () => {
    const warn = jest.spyOn(log, 'warn').mockImplementation(() => undefined);
    const queries = recordQueries((sql) =>
      sql.startsWith('SELECT ST_AsGeoJSON') ? stoppedAtTheLimit() : [],
    );

    const nearest = await repo.getNearest(worldView);

    expect(nearest).toBeNull();
    expect(queries.map((q) => q.sql.split(' ')[0])).toEqual([
      'BEGIN;',
      'SELECT',
      'SELECT',
      'ROLLBACK',
    ]);
    const lines = warn.mock.calls.map((call) => call.join(' '));
    expect(lines).toEqual(['nearest: stopped at the time limit of 5000 ms']);
  });

  it('fails the request for any other database error', async () => {
    recordQueries((sql) =>
      sql.startsWith('SELECT ST_AsGeoJSON')
        ? Object.assign(new Error('relation does not exist'), {
            code: '42P01',
          })
        : [],
    );

    await expect(
      repo.getNearest({ ...worldView, zoom_level: '13' }),
    ).rejects.toMatchObject({ code: '42P01' });
  });
});
