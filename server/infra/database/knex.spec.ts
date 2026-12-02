import mockDb from 'mock-knex';
import { Client } from 'pg';

describe('knex config', () => {
  const originalEnv = process.env;
  const instances: { destroy: () => Promise<void> }[] = [];

  afterEach(async () => {
    process.env = originalEnv;
    await Promise.all(instances.splice(0).map((knex) => knex.destroy()));
  });

  // knex.ts reads DATABASE_URL when the module loads
  function loadKnex(databaseUrl: string, env: Record<string, string> = {}) {
    process.env = { ...originalEnv, DATABASE_URL: databaseUrl, ...env };
    let knex;
    jest.isolateModules(() => {
      // eslint-disable-next-line global-require, @typescript-eslint/no-var-requires
      knex = require('./knex').default;
    });
    instances.push(knex);
    return knex;
  }

  it('turns on TCP keepalive for the database connections', () => {
    const knex = loadKnex('postgresql://user:secret@db.example:5432/app');

    const settings = knex.client.connectionSettings;
    expect(settings.keepAlive).toBe(true);
    expect(settings.keepAliveInitialDelayMillis).toBe(10000);
  });

  it('still connects to the database of DATABASE_URL', () => {
    const knex = loadKnex(
      'postgresql://user:secret@db.example:25060/app?ssl=true',
    );

    // what the pg driver makes of the settings (no connection is opened)
    const client = new Client(knex.client.connectionSettings);
    expect(client.host).toBe('db.example');
    expect(client.port).toBe(25060);
    expect(client.database).toBe('app');
    expect(client.user).toBe('user');
    expect(client.ssl).toBe(true);
  });

  // what the pg driver sends to the database when a connection opens
  function startupSettings(knex: {
    client: { connectionSettings: object };
  }): Record<string, string> {
    const client = new Client(knex.client.connectionSettings);
    return (
      client as unknown as { getStartupConf(): Record<string, string> }
    ).getStartupConf();
  }

  it('asks the database to stop each statement after 30 s', () => {
    const knex = loadKnex('postgresql://user:secret@db.example:5432/app');

    expect(startupSettings(knex).statement_timeout).toBe('30000');
  });

  it('takes another statement time limit from DATABASE_STATEMENT_TIMEOUT_MS', () => {
    const knex = loadKnex('postgresql://user:secret@db.example:5432/app', {
      DATABASE_STATEMENT_TIMEOUT_MS: '1500',
    });

    expect(startupSettings(knex).statement_timeout).toBe('1500');
  });

  it('sets no statement time limit when DATABASE_STATEMENT_TIMEOUT_MS is 0', () => {
    const knex = loadKnex('postgresql://user:secret@db.example:5432/app', {
      DATABASE_STATEMENT_TIMEOUT_MS: '0',
    });

    expect(startupSettings(knex)).not.toHaveProperty('statement_timeout');
  });

  it.each(['30s', '-1', '1.5', ' '])(
    'does not start with the DATABASE_STATEMENT_TIMEOUT_MS value "%s"',
    (value) => {
      expect(() =>
        loadKnex('postgresql://user:secret@db.example:5432/app', {
          DATABASE_STATEMENT_TIMEOUT_MS: value,
        }),
      ).toThrow(/DATABASE_STATEMENT_TIMEOUT_MS/);
    },
  );

  // The time limit that each query carries when Knex sends it (the `query`
  // event of Knex). mock-knex answers in place of a database.
  async function sentLimits(
    knex: any, // eslint-disable-line @typescript-eslint/no-explicit-any
    run: (db: any) => Promise<unknown>, // eslint-disable-line @typescript-eslint/no-explicit-any
  ) {
    const sent: { timeout?: number; cancelOnTimeout?: boolean }[] = [];
    knex.on('query', (query: { timeout?: number; cancelOnTimeout?: boolean }) =>
      sent.push({
        timeout: query.timeout,
        cancelOnTimeout: query.cancelOnTimeout,
      }),
    );
    const tracker = mockDb.getTracker();
    mockDb.mock(knex);
    tracker.install();
    // Builder queries read the array, raw queries read `.rows`, so answer both.
    tracker.on('query', (query) =>
      query.response(Object.assign([], { rows: [] })),
    );
    try {
      await run(knex);
    } finally {
      tracker.uninstall();
      mockDb.unmock(knex);
    }
    return sent;
  }

  it('cancels a builder query itself 5 s after the limit of the database, as a second guard', async () => {
    const knex = loadKnex('postgresql://user:secret@db.example:5432/app');

    const sent = await sentLimits(knex, (db) => db('trees').select('id'));

    expect(sent).toEqual([{ timeout: 35000, cancelOnTimeout: true }]);
  });

  it('cancels a raw query itself in the same way', async () => {
    const knex = loadKnex('postgresql://user:secret@db.example:5432/app');

    const sent = await sentLimits(knex, (db) => db.raw('select 1'));

    expect(sent).toEqual([{ timeout: 35000, cancelOnTimeout: true }]);
  });

  it('keeps its own limit 5 s above the limit of DATABASE_STATEMENT_TIMEOUT_MS', async () => {
    const knex = loadKnex('postgresql://user:secret@db.example:5432/app', {
      DATABASE_STATEMENT_TIMEOUT_MS: '1500',
    });

    const sent = await sentLimits(knex, (db) => db('trees').select('id'));

    expect(sent).toEqual([{ timeout: 6500, cancelOnTimeout: true }]);
  });

  it('cancels no query itself when DATABASE_STATEMENT_TIMEOUT_MS is 0', async () => {
    const knex = loadKnex('postgresql://user:secret@db.example:5432/app', {
      DATABASE_STATEMENT_TIMEOUT_MS: '0',
    });

    const sent = await sentLimits(knex, (db) => db('trees').select('id'));

    expect(sent).toHaveLength(1);
    expect(sent[0].timeout).toBeFalsy();
    expect(sent[0].cancelOnTimeout).toBeFalsy();
  });

  it('gives its name to the database, so that its statements can be told from those of other services', () => {
    const knex = loadKnex('postgresql://user:secret@db.example:5432/app');

    expect(startupSettings(knex).application_name).toBe(
      'treetracker-query-api',
    );
  });
});
