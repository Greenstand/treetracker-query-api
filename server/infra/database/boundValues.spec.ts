import mockDb from 'mock-knex';
import BoundsRepository from './BoundsRepository';
import CountryRepository from './CountryRepository';
import CountryRepositoryV2 from './CountryRepositoryV2';
import GrowerAccountRepository from './GrowerAccountRepository';
import OrganizationRepository from './OrganizationRepository';
import OrganizationRepositoryV2 from './OrganizationRepositoryV2';
import PlanterRepository from './PlanterRepository';
import Session from './Session';
import SpeciesRepository from './SpeciesRepository';
import TokensRepository from './TokensRepository';
import TransactionRepository from './TransactionRepository';
import TreeRepository from './TreeRepository';
import TreeRepositoryV2 from './TreeRepositoryV2';
import WalletsRepository from './WalletsRepository';

// Each value of a request goes to the database as a binding. The SQL text
// holds only placeholders, so no value can change the statement.
describe('the repositories bind each value of a request', () => {
  const session = new Session();
  const tracker = mockDb.getTracker();
  let queries: { sql: string; bindings: unknown[] }[];

  // A row id that the next statement (the extra data of `patch`) reads.
  const ROW_ID = "row'id";

  beforeEach(() => {
    mockDb.mock(session.getDB());
    tracker.install();
    queries = [];
    tracker.on('query', (query) => {
      queries.push({ sql: query.sql, bindings: query.bindings || [] });
      if (/count\(/i.test(query.sql)) {
        query.response({ rows: [{ count: '1' }] });
      } else if (/ST_EXTENT/i.test(query.sql)) {
        query.response({ rows: [{ bounds: 'BOX(1 2,3 4)' }] });
      } else {
        query.response({ rows: [{ id: ROW_ID }] });
      }
    });
  });

  afterEach(() => {
    tracker.uninstall();
    mockDb.unmock(session.getDB());
  });

  // The values of the bindings as text, with the items of an array binding.
  function boundTexts(): string[] {
    return queries.flatMap((query) =>
      query.bindings.flatMap((value) =>
        Array.isArray(value) ? value.map(String) : [String(value)],
      ),
    );
  }

  // No statement has the value in its SQL text, and a binding holds it.
  function expectBound(...values: string[]) {
    expect(queries.length).toBeGreaterThan(0);
    values.forEach((value) => {
      queries.forEach((query) => expect(query.sql).not.toContain(value));
      expect(boundTexts().some((text) => text.includes(value))).toBe(true);
    });
  }

  const QUOTED = "x'y";
  const PAGE = { limit: 777, offset: 333 };

  describe('the values that a route takes as any text', () => {
    it('TokensRepository.getById binds the token id', async () => {
      await new TokensRepository(session).getById(QUOTED);
      expectBound(QUOTED);
    });

    it('WalletsRepository.getByName and getCount bind the name', async () => {
      const repo = new WalletsRepository(session);
      await repo.getByName(QUOTED, PAGE);
      await repo.getCount({ name: QUOTED });
      expectBound(QUOTED, '777', '333');
    });

    it('SpeciesRepository.getByWallet binds the wallet id', async () => {
      await new SpeciesRepository(session).getByWallet(QUOTED, PAGE);
      expectBound(QUOTED, '777', '333');
    });

    it('PlanterRepository.getByName and countByName bind the keyword', async () => {
      const repo = new PlanterRepository(session);
      await repo.getByName(QUOTED, PAGE);
      await repo.countByName(QUOTED);
      expectBound(QUOTED, '777', '333');
    });

    it('TreeRepository.getByTag binds the tag in the list and the count', async () => {
      const repo = new TreeRepository(session);
      await repo.getByTag(QUOTED, PAGE);
      await repo.getByTag(QUOTED, PAGE, true);
      expectBound(QUOTED, '777', '333');
    });

    it('TreeRepositoryV2.getByTag binds the tag in the list and the count', async () => {
      const repo = new TreeRepositoryV2(session);
      await repo.getByTag(QUOTED, PAGE);
      await repo.getByTag(QUOTED, PAGE, true);
      expectBound(QUOTED, '777', '333');
    });

    it('GrowerAccountRepository.getByName binds the keyword', async () => {
      await new GrowerAccountRepository(session).getByName(QUOTED, PAGE);
      expectBound(QUOTED, '777', '333');
    });

    it('TreeRepository.getByGeometry binds each coordinate as a number', async () => {
      const repo = new TreeRepository(session);
      const points = [
        { geometry: { coordinates: [36.111, 1.222] } },
        { geometry: { coordinates: [37.333, 1.444] } },
        { geometry: { coordinates: [36.555, 2.666] } },
      ];
      await repo.getByGeometry(points, { limit: 777 });
      await repo.getByGeometry(points, { limit: 777 }, true);
      expectBound('36.111', '1.222', '37.333', '2.666', '777');
      queries.forEach((query) =>
        expect(
          query.bindings.slice(0, 8).every((v) => typeof v === 'number'),
        ).toBe(true),
      );
    });

    it('TreeRepository.getByGeometry refuses a coordinate that is not a number', async () => {
      const repo = new TreeRepository(session);
      const points = [
        { geometry: { coordinates: ['(SELECT 36)', 1] } },
        { geometry: { coordinates: [37, 1] } },
        { geometry: { coordinates: [36.5, 2.5] } },
      ] as unknown as { geometry: { coordinates: number[] } }[];
      await expect(repo.getByGeometry(points, { limit: 20 })).rejects.toThrow(
        /coordinate/,
      );
      expect(queries).toHaveLength(0);
    });
  });

  describe('the values that a route checks', () => {
    it('TokensRepository.getByFilter binds the page', async () => {
      await new TokensRepository(session).getByFilter({ wallet: 'w' }, PAGE);
      expectBound('777', '333');
    });

    it('WalletsRepository.getByFilter binds the page and the ids of the patch', async () => {
      await new WalletsRepository(session).getByFilter({}, PAGE);
      expectBound('777', '333', ROW_ID);
    });

    it('SpeciesRepository.getByPlanter binds the planter id', async () => {
      await new SpeciesRepository(session).getByPlanter(94017, PAGE);
      expectBound('94017', '777', '333');
    });

    it('PlanterRepository.getByFilter binds the page', async () => {
      await new PlanterRepository(session).getByFilter({}, PAGE);
      expectBound('777', '333');
    });

    it('TreeRepository.getByWallet and getByDateRange bind their values', async () => {
      const repo = new TreeRepository(session);
      const wallet = '7a1d0000-0000-4000-8000-000000000777';
      const dates = { startDate: '2020-01-02', endDate: '2020-03-04' };
      await repo.getByWallet(wallet, PAGE);
      await repo.getByWallet(wallet, PAGE, true);
      await repo.getByDateRange(dates, PAGE);
      await repo.getByDateRange(dates, PAGE, true);
      expectBound(wallet, '2020-01-02', '2020-03-05', '777', '333');
    });

    it('TreeRepositoryV2.getByWallet and getByDateRange bind their values', async () => {
      const repo = new TreeRepositoryV2(session);
      const wallet = '7a1d0000-0000-4000-8000-000000000777';
      const dates = { startDate: '2020-01-02', endDate: '2020-03-04' };
      await repo.getByWallet(wallet, PAGE);
      await repo.getByWallet(wallet, PAGE, true);
      await repo.getByDateRange(dates, PAGE);
      await repo.getByDateRange(dates, PAGE, true);
      expectBound(wallet, '2020-01-02', '2020-03-05', '777', '333');
    });

    it('GrowerAccountRepository.getFeaturedGrowerAccounts binds the limit', async () => {
      await new GrowerAccountRepository(session).getFeaturedGrowerAccounts({
        limit: 777,
      });
      expectBound('777');
    });

    it('BoundsRepository binds the planter, wallet and organization ids', async () => {
      const repo = new BoundsRepository(session);
      await repo.filterByPlanter('94017');
      await repo.filterByWallet('94018');
      await repo.filterByOrganisation('94019');
      expectBound('94017', '94018', '94019');
    });

    it('CountryRepository.getByFilter binds the point', async () => {
      await new CountryRepository(session).getByFilter({
        lat: 1.23456,
        lon: 36.65432,
      });
      expectBound('1.23456', '36.65432');
    });

    it('CountryRepositoryV2 binds the point and the size of the leaderboard', async () => {
      const repo = new CountryRepositoryV2(session);
      await repo.getByFilter({ lat: 1.23456, lon: 36.65432 });
      await repo.getLeaderBoard(777);
      expectBound('1.23456', '36.65432', '777');
    });

    it('OrganizationRepository binds the planter id and the ids', async () => {
      const repo = new OrganizationRepository(session);
      await repo.getByPlanter(94017, PAGE);
      await repo.getByIds([94018, 94019], PAGE);
      expectBound('94017', '94018', '94019', '777', '333');
    });

    it('OrganizationRepositoryV2 binds the planter id and the grower id', async () => {
      const repo = new OrganizationRepositoryV2(session);
      const grower = '9a0e0000-0000-4000-8000-000000000777';
      await repo.getByPlanter(94017, PAGE);
      await repo.getByGrower(grower, PAGE);
      expectBound('94017', grower, '777', '333');
    });

    it('TransactionRepository.getByFilter binds the token id, the wallet id and the page', async () => {
      const repo = new TransactionRepository(session);
      const token = '70c0e000-0000-4000-8000-000000000777';
      const wallet = '7a1d0000-0000-4000-8000-000000000777';
      await repo.getByFilter({ token_id: token }, PAGE);
      await repo.getByFilter({ wallet_id: wallet }, PAGE);
      expectBound(token, wallet, '777', '333');
    });
  });

  describe('a search matches the text as written', () => {
    const WILD = '50%_\\';
    const ESCAPED = '50\\%\\_\\\\';

    it('the wallet name search escapes %, _ and \\', async () => {
      const repo = new WalletsRepository(session);
      await repo.getByName(WILD, PAGE);
      await repo.getCount({ name: WILD });
      expect(boundTexts().filter((t) => t.includes('50'))).toEqual([
        `%${ESCAPED}%`,
        `%${ESCAPED}%`,
      ]);
    });

    it('the planter keyword search escapes %, _ and \\', async () => {
      const repo = new PlanterRepository(session);
      await repo.getByName(WILD, PAGE);
      await repo.countByName(WILD);
      expect(boundTexts().filter((t) => t.includes('50'))).toEqual([
        `${ESCAPED}%`,
        `${ESCAPED}%`,
      ]);
    });

    it('the grower keyword search escapes %, _ and \\', async () => {
      await new GrowerAccountRepository(session).getByName(WILD, PAGE);
      expect(boundTexts().filter((t) => t.includes('50'))).toEqual([
        `${ESCAPED}%`,
      ]);
    });

    it('a question mark in a value stays in the value', async () => {
      await new WalletsRepository(session).getByName('what?', PAGE);
      expect(boundTexts()).toContain('%what?%');
    });
  });

  describe('the order of the planters comes from a fixed list', () => {
    it('keeps a listed column and its direction', async () => {
      await new PlanterRepository(session).getByFilter(
        {},
        { ...PAGE, orderBy: { column: 'first_name', direction: 'desc' } },
      );
      expect(queries[0].sql).toMatch(/order by first_name desc, planter\.id/i);
    });

    it('drops a column that is not in the list', async () => {
      const column = 'not_a_column';
      await new PlanterRepository(session).getByFilter(
        {},
        {
          ...PAGE,
          orderBy: { column, direction: 'asc' },
        },
      );
      expect(queries[0].sql).not.toContain(column);
      expect(queries[0].sql).not.toMatch(/order by/i);
    });

    it('uses asc for a direction that is not desc', async () => {
      await new PlanterRepository(session).getByFilter(
        {},
        {
          ...PAGE,
          orderBy: {
            column: 'id',
            direction: 'sideways' as unknown as 'asc',
          },
        },
      );
      expect(queries[0].sql).toMatch(/order by id asc, planter\.id/i);
      expect(queries[0].sql).not.toContain('sideways');
    });

    it('does not take a name of the object prototype as a column', async () => {
      await new PlanterRepository(session).getByFilter(
        {},
        { ...PAGE, orderBy: { column: 'constructor', direction: 'asc' } },
      );
      expect(queries[0].sql).not.toMatch(/order by/i);
    });
  });
});
