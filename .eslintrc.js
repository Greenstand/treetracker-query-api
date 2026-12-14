// The entries of airbnb-base: an override of the rule keeps them.
const airbnbRestrictedSyntax = require('eslint-config-airbnb-base/rules/style')
  .rules['no-restricted-syntax'];

// A template literal with SQL words or comparison signs in its text, or with
// a value right after a quote, an open bracket or a comma (an argument of a
// SQL function such as `ST_MakePoint(${x}, ${y})`, or a quoted value such as
// `'${v}'`). Not the text of a log line, or of a new Error or HttpError. The
// rule reads the syntax only: it trusts the names that end in "Sql" or
// "Columns" and the helpers of the list below, it does not read string
// concatenation, and it does not read operators such as `+` or `&&` or
// single words such as ON or NOT alone.
const SQL_TEMPLATE =
  'TemplateLiteral:not(CallExpression[callee.object.name=/^(log|console)$/] > TemplateLiteral):not(NewExpression[callee.name=/^(Http)?Error$/] > TemplateLiteral):has(TemplateElement[value.raw=/\\b(select|from|where|limit|offset|order\\s+by|group\\s+by|partition\\s+by|insert\\s+into|similar\\s+to|fetch\\s+(first|next)|join|like|ilike|and|or|in|any|union|having|values|set|case|when|then|as|asc|desc|between|is|returning|nulls)\\b|[=<>~]|::|\\|\\||[\'"(\\[,]\\s*$/i])';

// The parts of SQL text that are fixed: the table name, a constant, a column
// list or a piece of SQL (a name that ends in "Columns" or "Sql"), a helper
// that returns fixed SQL text, or a choice between 2 fixed texts (a template
// in a choice is fixed only when it has no value in it).
const FIXED_SQL_PARTS = [
  'TemplateElement',
  "MemberExpression[object.type='ThisExpression'][property.name='tableName']",
  'MemberExpression[property.name=/^sql$|Sql$/]',
  'Identifier[name=/^[A-Z][A-Z0-9_]*$/]',
  'Identifier[name=/(Columns|Sql)$/]',
  'CallExpression[callee.name=/^(columnsOf|jsonObjectOf|walletIdOrNameCondition|orderByClause|asUuid|pageOfTreesSql)$/]',
  'ConditionalExpression[consequent.type=/^(Literal|TemplateLiteral)$/][alternate.type=/^(Literal|TemplateLiteral)$/]:not(:has(TemplateLiteral[expressions.length>0]))',
  "ConditionalExpression[consequent.name=/Sql$/][alternate.type='Literal']",
];

module.exports = {
  extends: [
    'plugin:import/recommended',
    'plugin:import/typescript',
    'plugin:@typescript-eslint/recommended',
    'airbnb-base',
    'airbnb-typescript/base',
    'prettier',
  ],

  plugins: [],

  rules: {
    // disabled or modified because too strict
    'no-nested-ternary': 'off',
    'no-restricted-globals': 'warn',
    'no-console': ['warn', { allow: ['info', 'error'] }],
    'import/prefer-default-export': 'off',
    'no-plusplus': ['error', { allowForLoopAfterthoughts: true }],
    'no-promise-executor-return': 'off',
    'consistent-return': 'off',
    radix: 'off',
    '@typescript-eslint/no-unused-expressions': [
      'error',
      { allowShortCircuit: true },
    ],

    // non-default errors
    '@typescript-eslint/require-await': 'error',
    '@typescript-eslint/await-thenable': 'error',

    '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],

    // naming conventions
    camelcase: 'off',
    '@typescript-eslint/naming-convention': [
      'error',
      {
        selector: 'variable',
        format: ['camelCase', 'UPPER_CASE', 'snake_case'],
      },
    ],

    // allow test files to use dev deps
    'import/no-extraneous-dependencies': [
      'error',
      {
        devDependencies: ['**/*.{test,spec}.ts', 'test/**/*'],
      },
    ],

    // import sorting
    'import/order': [
      'error',
      {
        groups: [
          'builtin', // node built in
          'external', // installed dependencies
          'internal', // baseUrl
          'index', // ./
          'sibling', // ./*
          'parent', // ../*
          'object', // ts only
          'type', // ts only
        ],
        pathGroups: [
          {
            pattern: '@test/**',
            group: 'internal',
            position: 'after',
          },
        ],
        pathGroupsExcludedImportTypes: ['builtin'],
        alphabetize: {
          order: 'asc',
          caseInsensitive: true,
        },
        'newlines-between': 'never',
      },
    ],
  },

  env: {
    es2021: true,
    node: true,
    jest: true,
  },

  parser: '@typescript-eslint/parser',

  parserOptions: {
    ecmaVersion: 13,
    sourceType: 'module',
    project: ['./tsconfig.json'],
  },

  // report unused eslint-disable comments
  reportUnusedDisableDirectives: true,

  overrides: [
    {
      // A value in the SQL text of a statement can change the statement. Each
      // value goes to the database as a binding (`?` or `:name`).
      files: ['server/infra/database/**/*.ts'],
      excludedFiles: ['**/*.spec.ts'],
      rules: {
        'no-restricted-syntax': [
          ...airbnbRestrictedSyntax,
          {
            selector: `${SQL_TEMPLATE} > :not(${FIXED_SQL_PARTS.join(', ')})`,
            message:
              'Use a binding (? or :name) for a value in SQL text. Only fixed SQL text can go into the template (a name that ends in "Sql" or "Columns", a constant in UPPER_CASE, or this.tableName).',
          },
        ],
      },
    },
  ],

  settings: {
    'import/resolver': {
      node: {
        extensions: ['.ts'],
        moduleDirectory: ['server/'],
      },
    },
  },
};
