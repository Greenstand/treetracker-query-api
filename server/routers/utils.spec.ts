import express from 'express';
import { KnexTimeoutError } from 'knex';
import request from 'supertest';
import { errorHandler, handlerWrapper } from './utils';

// the answer of the API when a route handler fails with this error
function answerFor(error: Error) {
  const app = express();
  app.get(
    '/',
    handlerWrapper(() => Promise.reject(error)),
  );
  app.use(errorHandler);
  return request(app).get('/');
}

describe('the answer for a statement that ran into the time limit', () => {
  it('is 504 with a plain message when the database stopped the statement', async () => {
    // the error of the pg driver for statement_timeout, as Knex passes it on
    const error = Object.assign(
      new Error(
        'select * from "trees" - canceling statement due to statement timeout',
      ),
      { code: '57014' },
    );

    const res = await answerFor(error);

    expect(res.statusCode).toBe(504);
    expect(res.body).toEqual({
      code: 504,
      message: 'The database query took too long and was stopped',
    });
  });

  it('is the same when Knex cancelled the query at its own limit', async () => {
    // the error of Knex for `.timeout(ms, { cancel: true })`
    const error = Object.assign(
      new KnexTimeoutError(
        'Defined query timeout of 35000ms exceeded when running query.',
      ),
      { sql: 'select * from "trees"', bindings: [], timeout: 35000 },
    );

    const res = await answerFor(error);

    expect(res.statusCode).toBe(504);
    expect(res.body).toEqual({
      code: 504,
      message: 'The database query took too long and was stopped',
    });
  });

  it('stays 500 for a full connection pool', async () => {
    // the error of Knex when no connection gets free in time
    const error = new KnexTimeoutError(
      'Knex: Timeout acquiring a connection. The pool is probably full. Are you missing a .transacting(trx) call?',
    );

    const res = await answerFor(error);

    expect(res.statusCode).toBe(500);
  });
});
