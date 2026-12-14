/*
 * Some utils for router/express
 */
import Joi, { ValidationError } from 'joi';
import log from 'loglevel';
import HttpError from '../utils/HttpError';

// A uuid in its usual text form (8-4-4-4-12 hexadecimal digits), in upper or
// lower case. `Joi.string().uuid()` also takes forms that PostgreSQL refuses
// (in brackets, or with colons), so a route that compares a value with a uuid
// column checks this one form. (PostgreSQL also takes braces and no hyphens;
// the clients send the usual form.)
const UUID_TEXT =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const uuidText = () => Joi.string().pattern(UUID_TEXT, 'uuid');

// The largest value of an integer (int4) column of PostgreSQL.
const INT4_MAX = 2147483647;

// The id of a row of an integer column. PostgreSQL refuses a larger number
// as a bound value of that column, and no row can have it.
const intId = () => Joi.number().integer().min(0).max(INT4_MAX);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// The value that the request sent, with each number in the usual text form
// of the number that Joi converted ("10.0" and "1e1" become "10"). A number
// stays text, as the request sent it: the routes test a filter with
// `if (value)`, and the text "0" is true where the number 0 is false. Joi
// also converts booleans, but some routes compare the text "true", so each
// other value stays as the request sent it.
function withNumbers(sent: unknown, converted: unknown): unknown {
  if (typeof converted === 'number') {
    return typeof sent === 'string' ? String(converted) : converted;
  }
  if (Array.isArray(sent) && Array.isArray(converted)) {
    return sent.map((item, index) => withNumbers(item, converted[index]));
  }
  if (isRecord(sent) && isRecord(converted)) {
    return Object.fromEntries(
      Object.entries(sent).map(([key, item]) => [
        key,
        withNumbers(item, converted[key]),
      ]),
    );
  }
  return sent;
}

/*
 * Checks a value of a request like `Joi.assert` (a ValidationError gives
 * 422), and returns it with each number in its usual text form: "10.0" and
 * "1e1" become "10". The repositories bind the values, and PostgreSQL reads
 * a bound text as the type of its column, so an integer column refuses
 * "10.0". A default of the schema is not added: the routes set their own.
 */
function checked<T>(value: T, schema: Joi.Schema): T {
  return withNumbers(value, Joi.attempt(value, schema)) as T;
}

/*
 * This is from the library https://github.com/Abazhenov/express-async-handler
 * Made some customization for our project. With this, we can throw Error from
 * the handler function or internal function call stack, and parse the error,
 * send to the client with appropriate response (http error code & json body)
 *
 * USAGE: wrap the express handler with this function:
 *
 *  router.get("/xxx", handlerWrap(async (res, rep) => {
 *    ...
 *  }));
 *
 *  Then, add the errorHandler below to the express global error handler.
 *
 */
const handlerWrapper = (fn) =>
  function wrap(...args) {
    const fnReturn = fn(...args);
    const next = args[args.length - 1];
    return Promise.resolve(fnReturn).catch((e) => {
      next(e);
    });
  };

const errorHandler = (err, _req, res, _next) => {
  if (process.env.NODE_LOG_LEVEL === 'debug') {
    log.error('catch error:', err);
  } else {
    log.error('catch error:', err);
  }
  if (err instanceof HttpError) {
    res.status(err.code).send({
      code: err.code,
      message: err.message,
    });
  } else if (err instanceof ValidationError) {
    res.status(422).send({
      code: 422,
      message: err.details.map((m) => m.message).join(';'),
    });
  } else {
    res.status(500).send({
      code: 500,
      message: `Unknown error (${err.message})`,
    });
  }
};

const queryFormatter = (req) => {
  const { whereNulls, whereNotNulls, whereIns, organization_id, ...others } =
    req.query;

  // parse values before verifying
  const query = {
    whereNulls: whereNulls?.length ? JSON.parse(whereNulls) : [],
    whereNotNulls: whereNotNulls?.length ? JSON.parse(whereNotNulls) : [],
    whereIns: whereIns?.length ? JSON.parse(whereIns) : [],
    ...others,
  };
  if (req.query.organization_id) {
    query.organization_id = JSON.parse(req.query.organization_id);
  }

  if (req.query.captures_amount_min) {
    query.captures_amount_min = parseInt(req.query.captures_amount_min);
  }

  if (req.query.captures_amount_max) {
    query.captures_amount_max = parseInt(req.query.captures_amount_max);
  }

  return query;
};

export {
  handlerWrapper,
  errorHandler,
  queryFormatter,
  uuidText,
  intId,
  checked,
};
