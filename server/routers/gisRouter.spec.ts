import log from 'loglevel';
import mockDb from 'mock-knex';
import request from 'supertest';
import server from 'app';
import knex from 'infra/database/knex';

describe('/gis/location/nearest at zoom 15 and more', () => {
  let tracker: ReturnType<typeof mockDb.getTracker>;
  const path =
    '/gis/location/nearest?zoom_level=16&lat=-4.79&lng=38.3&planter_id=1858';

  beforeEach(() => {
    mockDb.mock(knex);
    tracker = mockDb.getTracker();
    tracker.install();
  });

  afterEach(() => {
    tracker.uninstall();
    mockDb.unmock(knex);
    jest.restoreAllMocks();
  });

  it('answers 200 with the nearest tree', async () => {
    tracker.on('query', (query) =>
      query.response({
        rows: [
          {
            tree_count: '150',
            st_asgeojson: '{"type":"Point","coordinates":[38.57,-4.79]}',
          },
        ],
      }),
    );

    const res = await request(server).get(path);

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({
      nearest: { type: 'Point', coordinates: [38.57, -4.79] },
    });
  });

  it('answers 200 with "nearest": null when the database stops the statement at the time limit', async () => {
    jest.spyOn(log, 'warn').mockImplementation(() => undefined);
    tracker.on('query', (query) => {
      if (query.sql.trim().startsWith('WITH')) {
        query.reject(
          Object.assign(
            new Error('canceling statement due to statement timeout'),
            { code: '57014' },
          ),
        );
      } else {
        query.response({ rows: [] });
      }
    });

    const res = await request(server).get(path);

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ nearest: null });
  });
});
