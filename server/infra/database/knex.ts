import { Knex, knex } from 'knex';
import log from 'loglevel';

const connection = process.env.DATABASE_URL;

!connection && log.warn('env var DATABASE_URL not set');

const max =
  (process.env.DATABASE_POOL_MAX && parseInt(process.env.DATABASE_POOL_MAX)) ||
  10;
log.warn('knex pool max:', max);

// The longest time that one statement can run, in milliseconds.
// 0 turns the limit off. Without a limit, a statement runs to its end after
// its client left, and it holds one connection of the pool for that time.
function readStatementTimeoutMs(): number {
  const text = process.env.DATABASE_STATEMENT_TIMEOUT_MS || '30000';
  if (!/^\d+$/.test(text)) {
    throw new Error(
      `env var DATABASE_STATEMENT_TIMEOUT_MS must be a whole number of milliseconds (0 turns the limit off), but it is "${text}"`,
    );
  }
  return Number(text);
}

const statementTimeoutMs = readStatementTimeoutMs();
log.warn('knex statement timeout (ms):', statementTimeoutMs);

const knexConfig: Knex.Config = {
  client: 'pg',
  // debug: process.env.NODE_LOG_LEVEL === 'debug',
  debug: true,
  connection: {
    connectionString: connection,
    // TCP keepalive: without it, a connection whose database side is gone
    // stays in the pool forever, and the pool fills with dead connections.
    keepAlive: true,
    keepAliveInitialDelayMillis: 10000,
    // The database stops a statement at this limit (error code 57014).
    statement_timeout: statementTimeoutMs,
    // The name of this service in pg_stat_activity: other services use the
    // same database user.
    application_name: 'treetracker-query-api',
  },
  pool: { min: 0, max },
};

log.debug(process.env.DATABASE_SCHEMA);
if (process.env.DATABASE_SCHEMA) {
  log.info('setting a schema');
  knexConfig.searchPath = [process.env.DATABASE_SCHEMA, 'public'];
}
log.debug(knexConfig.searchPath);

const db = knex(knexConfig);

// A second guard, for the case that the limit above does not reach the
// database (for example, a connection pooler that drops it). Knex fires
// `start` before it sends each builder query and each raw query. 5 s after
// the limit of the database, Knex cancels the query with pg_cancel_backend
// on a new connection. It replaces a `.timeout()` of a single query.
if (statementTimeoutMs > 0) {
  db.on('start', (builder: Knex.QueryBuilder | Knex.Raw) => {
    builder.timeout(statementTimeoutMs + 5000, { cancel: true });
  });
}

export default db;
