import mockDb from 'mock-knex';
import ContractRepository from './ContractRepository';
import GrowerAccountRepository from './GrowerAccountRepository';
import OrganizationRepository from './OrganizationRepository';
import OrganizationRepositoryV2 from './OrganizationRepositoryV2';
import PlanterRepository from './PlanterRepository';
import Session from './Session';
import StakeholderRepositoryV2 from './StakeholderRepositoryV2';
import TokensRepository from './TokensRepository';

const UUID = '6c9b5c1c-2a51-4c56-9a5f-1f3a3f4f2b10';
const PAGE = { limit: 2, offset: 0 };

// The reads of people and organizations select a list of columns, not all
// columns of a table.
describe('the reads of people and organizations', () => {
  const session = new Session();
  const tracker = mockDb.getTracker();
  let sqls: string[];

  beforeEach(() => {
    mockDb.mock(session.getDB());
    tracker.install();
    sqls = [];
    tracker.on('query', (query) => {
      sqls.push(query.sql);
      const rows = /^\s*select\s+count\s*\(/i.test(query.sql)
        ? [{ count: '1' }]
        : /getEntityRelationshipChildren/.test(query.sql)
        ? [{ entity_id: 1 }]
        : [{ id: 1 }];
      query.response(Object.assign([...rows], { rows }));
    });
  });

  afterEach(() => {
    tracker.uninstall();
    mockDb.unmock(session.getDB());
  });

  // The SQL texts without the counts, which have a `*` too.
  function selects() {
    return sqls.map((sql) => sql.replace(/count\s*\(\s*\*\s*\)/gi, 'count'));
  }

  const planters = new PlanterRepository(session);
  const organizations = new OrganizationRepository(session);
  const organizationsV2 = new OrganizationRepositoryV2(session);
  const stakeholders = new StakeholderRepositoryV2(session);
  const growers = new GrowerAccountRepository(session);
  const contracts = new ContractRepository(session);

  it.each([
    ['PlanterRepository.getById', () => planters.getById(940)],
    [
      'PlanterRepository.getByOrganization',
      () => planters.getByOrganization(1, PAGE),
    ],
    ['PlanterRepository.getByFilter', () => planters.getByFilter({}, PAGE)],
    ['PlanterRepository.getByName', () => planters.getByName('Ad', PAGE)],
    [
      'PlanterRepository.getFeaturedPlanters',
      () => planters.getFeaturedPlanters({ limit: 10 }),
    ],
    [
      'OrganizationRepository.getByPlanter',
      () => organizations.getByPlanter(940, PAGE),
    ],
    ['OrganizationRepository.getById', () => organizations.getById(1)],
    [
      'OrganizationRepository.getByMapName',
      () => organizations.getByMapName('example'),
    ],
    [
      'OrganizationRepository.getFeaturedOrganizations',
      () => organizations.getFeaturedOrganizations(),
    ],
    [
      'OrganizationRepository.getByIds',
      () => organizations.getByIds([1], PAGE),
    ],
    [
      'OrganizationRepository.getByFilter',
      () => organizations.getByFilter({ stakeholder_uuid: UUID }, PAGE),
    ],
    [
      'OrganizationRepositoryV2.getByPlanter',
      () => organizationsV2.getByPlanter(940, PAGE),
    ],
    [
      'OrganizationRepositoryV2.getByGrower',
      () => organizationsV2.getByGrower(UUID, PAGE),
    ],
    ['OrganizationRepositoryV2.getById', () => organizationsV2.getById(UUID)],
    [
      'OrganizationRepositoryV2.getByIds',
      () => organizationsV2.getByIds([UUID], PAGE),
    ],
    [
      'OrganizationRepositoryV2.getByMapName',
      () => organizationsV2.getByMapName('example'),
    ],
    [
      'OrganizationRepositoryV2.getFeaturedOrganizations',
      () => organizationsV2.getFeaturedOrganizations(),
    ],
    [
      'OrganizationRepositoryV2.getByFilter',
      () => organizationsV2.getByFilter({}, PAGE),
    ],
    ['StakeholderRepositoryV2.getById', () => stakeholders.getById(UUID)],
    ['GrowerAccountRepository.getById', () => growers.getById(UUID)],
    [
      'GrowerAccountRepository.getByFilter',
      () => growers.getByFilter({}, PAGE),
    ],
    ['GrowerAccountRepository.getByName', () => growers.getByName('Ad', PAGE)],
    [
      'GrowerAccountRepository.getFeaturedGrowerAccounts',
      () => growers.getFeaturedGrowerAccounts({ limit: 10 }),
    ],
    [
      'GrowerAccountRepository.getByOrganization',
      () => growers.getByOrganization(UUID, PAGE),
    ],
    ['ContractRepository.getById', () => contracts.getById(UUID)],
    ['ContractRepository.getByFilter', () => contracts.getByFilter({}, PAGE)],
  ])('%s selects a list of columns', async (_name, read) => {
    await read();

    expect(sqls.length).toBeGreaterThan(0);
    selects().forEach((sql) => {
      expect(sql).not.toMatch(/\*/);
    });
  });

  it.each([
    ['PlanterRepository.getById', () => planters.getById(940)],
    [
      'PlanterRepository.getByOrganization',
      () => planters.getByOrganization(1, PAGE),
    ],
    ['PlanterRepository.getByFilter', () => planters.getByFilter({}, PAGE)],
    ['PlanterRepository.getByName', () => planters.getByName('Ad', PAGE)],
    [
      'PlanterRepository.getFeaturedPlanters',
      () => planters.getFeaturedPlanters({ limit: 10 }),
    ],
    ['GrowerAccountRepository.getById', () => growers.getById(UUID)],
    [
      'GrowerAccountRepository.getByFilter',
      () => growers.getByFilter({}, PAGE),
    ],
    ['GrowerAccountRepository.getByName', () => growers.getByName('Ad', PAGE)],
    [
      'GrowerAccountRepository.getFeaturedGrowerAccounts',
      () => growers.getFeaturedGrowerAccounts({ limit: 10 }),
    ],
    [
      'GrowerAccountRepository.getByOrganization',
      () => growers.getByOrganization(UUID, PAGE),
    ],
    ['ContractRepository.getById', () => contracts.getById(UUID)],
    [
      'TokensRepository.getByFilter',
      () =>
        new TokensRepository(session).getByFilter(
          { wallet: UUID, withPlanter: true },
          PAGE,
        ),
    ],
  ])(
    '%s selects only the first letter of the family name',
    async (_name, read) => {
      await read();

      const withLastName = sqls.filter((sql) => /last_name/.test(sql));
      expect(withLastName.length).toBeGreaterThan(0);
      withLastName.forEach((sql) => {
        expect(sql).toMatch(/LEFT\([a-z_.]*last_name, 1\)/);
      });
    },
  );
});
