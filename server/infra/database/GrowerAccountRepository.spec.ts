import mockDb from 'mock-knex';
import GrowerAccountRepository from './GrowerAccountRepository';
import Session from './Session';

describe('GrowerAccountRepository', () => {
  const session = new Session();
  const repo = new GrowerAccountRepository(session);
  const tracker = mockDb.getTracker();

  beforeEach(() => {
    mockDb.mock(session.getDB());
    tracker.install();
  });

  afterEach(() => {
    tracker.uninstall();
    mockDb.unmock(session.getDB());
  });

  // Answers each query with no row. Returns the SQL text of the queries.
  function answerNoRows() {
    const sqls: string[] = [];
    tracker.on('query', (query) => {
      sqls.push(query.sql);
      query.response(Object.assign([], { rows: [] }));
    });
    return sqls;
  }

  describe('getByName', () => {
    it('matches the keyword with the start of the first name only', async () => {
      const bindings: unknown[][] = [];
      tracker.on('query', (query) => bindings.push(query.bindings));
      const sqls = answerNoRows();

      await repo.getByName('Ad', { limit: 20, offset: 0 });

      expect(sqls).toHaveLength(1);
      expect(sqls[0]).toMatch(/WHERE first_name LIKE \$1\s/);
      expect(sqls[0]).not.toMatch(/last_name LIKE/i);
      expect(bindings[0][0]).toBe('Ad%');
    });

    it('sorts by the first name, the first letter of the family name and the id, so each page is stable', async () => {
      const sqls = answerNoRows();

      await repo.getByName('Ad', { limit: 20, offset: 0 });

      // A bare `last_name` would sort by the 1-letter output column only.
      expect(sqls[0]).toMatch(
        /ORDER BY treetracker\.grower_account\.first_name, LEFT\(treetracker\.grower_account\.last_name, 1\), treetracker\.grower_account\.id\s/,
      );
    });
  });
});
