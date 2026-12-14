/* eslint-disable no-template-curly-in-string -- the samples are source code with template literals */
import path from 'path';
// The ESLint rule of .eslintrc.js for the SQL text of the repositories: a
// value of a request in a template literal of SQL fails the lint.
// eslint (8) ships no types, and the config is a CommonJS file.
// eslint-disable-next-line @typescript-eslint/no-var-requires
const eslintModule = require('eslint');
// eslint-disable-next-line @typescript-eslint/no-var-requires, import/no-dynamic-require
const config = require(path.join(__dirname, '../../../.eslintrc.js'));

describe('the lint rule for SQL text', () => {
  const override = config.overrides.find((o: { files: string[] }) =>
    o.files.includes('server/infra/database/**/*.ts'),
  );
  const eslint = new eslintModule.ESLint({
    useEslintrc: false,
    overrideConfig: {
      parser: '@typescript-eslint/parser',
      parserOptions: { ecmaVersion: 13, sourceType: 'module' },
      rules: { 'no-restricted-syntax': override.rules['no-restricted-syntax'] },
    },
  });

  // The texts of the expressions that the rule reports.
  async function reports(code: string): Promise<string[]> {
    const [result] = await eslint.lintText(code, {
      filePath: path.join(__dirname, 'Sample.ts'),
    });
    const lines = code.split('\n');
    return result.messages
      .filter((m: { ruleId: string }) => m.ruleId === 'no-restricted-syntax')
      .map((m: { line: number; column: number; endColumn: number }) =>
        lines[m.line - 1].slice(m.column - 1, m.endColumn - 1),
      );
  }

  it.each([
    [
      'a value in a WHERE',
      'const f = (id: string) => `SELECT * FROM t WHERE id = ${id}`;',
      ['id'],
    ],
    [
      'a value in a LIKE pattern',
      "const f = (k: string) => `select 1 from t where name like '%${k}%'`;",
      ['k'],
    ],
    [
      'a page',
      'const f = (o: { limit: number }) => `SELECT 1 FROM t LIMIT ${o.limit}`;',
      ['o.limit'],
    ],
    [
      'a column of a request',
      'const f = (c: string) => `select 1 from t order by ${c}`;',
      ['c'],
    ],
    [
      'a call that is not a SQL helper',
      'const f = (a: number[]) => `select 1 from t where id in (${a.join()})`;',
      ['a.join()'],
    ],
    [
      'a value in a piece of a condition',
      "const f = (v: string) => `AND x = '${v}'`;",
      ['v'],
    ],
    [
      'a value in the arguments of a SQL function',
      'const f = (p: number[]) => `ST_MakePoint(${p[0]}, ${p[1]})`;',
      ['p[0]', 'p[1]'],
    ],
    [
      'a quoted value',
      "const f = (ids: string[]) => ids.map((e) => `'${e}'`);",
      ['e'],
    ],
    [
      'a value in an IN list',
      "const f = (t: string) => `tag in ('${t}')`;",
      ['t'],
    ],
    [
      'a choice with a value in it',
      "const f = (b: boolean, v: string) => `SELECT 1 FROM t ${b ? v : ''}`;",
      ["b ? v : ''"],
    ],
    [
      'a choice with a value in a template',
      "const f = (b: boolean, v: string) => `SELECT 1 FROM t ${b ? `${v}` : ''}`;",
      ["b ? `${v}` : ''"],
    ],
    ['a value before DESC', 'const f = (c: string) => `${c} DESC`;', ['c']],
    ['a value before AS', 'const f = (a: string) => `${a} AS b`;', ['a']],
    [
      'a value in BETWEEN',
      'const f = (a: string) => `x BETWEEN ${a} `;',
      ['a'],
    ],
    ['a value after IS', 'const f = (a: string) => `x IS ${a}`;', ['a']],
    [
      'a value after a regular expression match',
      'const f = (a: string) => `x ~ ${a}`;',
      ['a'],
    ],
    [
      'a value after a text join',
      'const f = (a: string) => `x || ${a}`;',
      ['a'],
    ],
    [
      'an order with 2 spaces',
      'const f = (c: string) => `x ORDER  BY ${c}`;',
      ['c'],
    ],
    [
      'an order on 2 lines',
      'const f = (c: string) => `x ORDER\n  BY ${c}`;',
      ['c'],
    ],
    ['a value in double quotes', 'const f = (c: string) => `"${c}"`;', ['c']],
    ['a value in an array', 'const f = (a: string) => `ARRAY[${a}]`;', ['a']],
    [
      'a value after RETURNING',
      'const f = (c: string) => `x RETURNING ${c}`;',
      ['c'],
    ],
    [
      'a value before NULLS LAST',
      'const f = (c: string) => `${c} NULLS LAST`;',
      ['c'],
    ],
    [
      'a value in a window',
      'const f = (c: string) => `OVER (PARTITION BY ${c})`;',
      ['c'],
    ],
    [
      'a value after INSERT INTO',
      'const f = (t: string) => `INSERT INTO ${t}`;',
      ['t'],
    ],
    [
      'a value after SIMILAR TO',
      'const f = (c: string) => `x SIMILAR TO ${c}`;',
      ['c'],
    ],
    [
      'a value in FETCH FIRST',
      'const f = (n: string) => `FETCH FIRST ${n} ROWS ONLY`;',
      ['n'],
    ],
    [
      'SQL text in an error of another class',
      'const f = (id: string) => new RunSqlError(`SELECT * FROM t WHERE id = ${id}`);',
      ['id'],
    ],
  ])('reports %s', async (_, code, expected) => {
    expect(await reports(code)).toEqual(expected);
  });

  it.each([
    ['a binding', 'const sql = `SELECT * FROM t WHERE id = ? LIMIT :limit`;'],
    [
      'the table name',
      'class R { tableName = "t"; f() { return `SELECT * FROM ${this.tableName}`; } }',
    ],
    [
      'a constant',
      'const COLUMNS = "a"; const sql = `SELECT ${COLUMNS} FROM t`;',
    ],
    [
      'a piece of SQL',
      'const joinSql = "JOIN u ON true"; const sql = `SELECT 1 FROM t ${joinSql}`;',
    ],
    [
      'a column list helper',
      'const sql = `SELECT ${columnsOf("t", [])} FROM t`;',
    ],
    [
      'a choice between fixed texts',
      "const f = (b: boolean) => `SELECT 1 FROM t ${b ? 'WHERE a = ?' : ''}`;",
    ],
    [
      'a choice between fixed templates',
      'const f = (b: boolean) => `SELECT 1 FROM t ${b ? `WHERE a = ?` : ``}`;',
    ],
    [
      'a log line',
      'const f = (ms: number) => log.warn(`stopped at the time limit of ${ms} ms`);',
    ],
    [
      'a text that is not SQL',
      'const f = (id: string) => `Can not find the tree by id ${id}`;',
    ],
    [
      'the text of an error',
      'const f = (id: string) => { throw new HttpError(404, `the tree ${id} is gone`); };',
    ],
  ])('accepts %s', async (_, code) => {
    expect(await reports(code)).toEqual([]);
  });
});
