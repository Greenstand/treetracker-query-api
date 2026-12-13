import Joi, { ValidationError } from 'joi';
import { checked, intId } from './utils';

// A route checks the values of a request and passes them on. A number goes
// on in its usual text form (a bound value reaches PostgreSQL as text, and
// PostgreSQL reads it as the type of its column). The other values go on as
// the request sent them.
describe('checked', () => {
  const schema = Joi.object().keys({
    limit: Joi.number().integer().min(1).max(1000),
    offset: Joi.number().integer().min(0),
    lat: Joi.number(),
    ids: Joi.array().items(Joi.number().integer()),
    // Joi converts ' Ad ' to 'Ad' here: the route gets the text it was sent.
    name: Joi.string().trim(),
    withPlanter: Joi.boolean().sensitive(true),
  });

  it('returns each number in its usual text form', () => {
    expect(
      checked({ limit: '10.0', offset: '0.0', lat: '1.50' }, schema),
    ).toEqual({ limit: '10', offset: '0', lat: '1.5' });
    expect(checked({ limit: '1e1' }, schema)).toEqual({ limit: '10' });
  });

  it('keeps a number that the request sent as a number', () => {
    expect(checked({ ids: ['1.0', 2] }, schema)).toEqual({ ids: ['1', 2] });
  });

  it('returns a single value', () => {
    expect(checked('940.0', Joi.number().required())).toBe('940');
    expect(checked('5f60', Joi.string().required())).toBe('5f60');
  });

  // The routes test a filter with `if (value)`: the number 0 would drop it.
  it('keeps 0 as text', () => {
    expect(checked('0.0', intId())).toBe('0');
    expect(checked('-0', Joi.number())).toBe('0');
  });

  it('keeps the text of the other values', () => {
    expect(checked({ name: ' Ad ', withPlanter: 'true' }, schema)).toEqual({
      name: ' Ad ',
      withPlanter: 'true',
    });
  });

  it('adds no default of the schema', () => {
    const withDefault = Joi.object().keys({
      limit: Joi.number().default(20),
    });
    expect(checked({}, withDefault)).toEqual({});
  });

  it('throws the error of Joi.assert for a value of another form', () => {
    expect(() => checked({ limit: 'ten' }, schema)).toThrow(ValidationError);
    expect(() => checked({ other: '1' }, schema)).toThrow(ValidationError);
  });
});

describe('intId', () => {
  it('takes the ids of an integer column', () => {
    expect(checked('0', intId())).toBe('0');
    expect(checked('2147483647', intId())).toBe('2147483647');
  });

  it.each(['2147483648', '-1', '1.5'])('refuses %s', (value) => {
    expect(() => checked(value, intId())).toThrow(ValidationError);
  });
});
