import mockDb from 'mock-knex';
import request from 'supertest';
import server from 'app';
import knex from 'infra/database/knex';

// A column that is not in the public fields of any object. Each answer must
// drop it, as it drops each column that a table gets in the future.
const EXTRA = 'not_public_column';

// The public fields of each object, from the pages of the web map client.
const PLANTER_KEYS = [
  'id',
  'first_name',
  'last_name',
  'image_url',
  'image_rotation',
  'organization_id',
  'created_at',
  'country_id',
  'country_name',
  'continent_id',
  'continent_name',
  'about',
  'links',
];

const planterRow = {
  id: 940,
  first_name: 'Ada',
  last_name: 'Lovelace',
  image_url: 'https://example.org/planter.jpg',
  image_rotation: 0,
  organization_id: 1,
  created_at: '2020-01-01T00:00:00.000Z',
  country_id: 2,
  country_name: 'Kenya',
  continent_id: 3,
  continent_name: 'Africa',
  [EXTRA]: 'x',
};

// The V2 routes read the organization from 2 tables, so the list has the
// public fields of both.
const ORGANIZATION_KEYS = [
  'id',
  'type',
  'name',
  'org_name',
  'map_name',
  'map',
  'logo_url',
  'website',
  'active',
  'created_at',
  'about',
  'mission',
  'cover_url',
  'photo_url',
  'country_id',
  'country_name',
  'continent_id',
  'continent_name',
  'links',
];

const organizationRow = {
  id: 1,
  type: 'O',
  name: 'Example Org',
  map_name: 'example',
  logo_url: 'https://example.org/logo.png',
  website: 'https://example.org',
  country_id: 2,
  country_name: 'Kenya',
  continent_id: 3,
  continent_name: 'Africa',
  [EXTRA]: 'x',
};

const stakeholderRow = {
  id: '6c9b5c1c-2a51-4c56-9a5f-1f3a3f4f2b10',
  type: 'Organization',
  org_name: 'Example Org',
  website: 'https://example.org',
  logo_url: 'https://example.org/logo.png',
  map: 'example',
  active: true,
  created_at: '2021-01-01T00:00:00.000Z',
  [EXTRA]: 'x',
};

const GROWER_KEYS = [
  'id',
  'organization_id',
  'first_name',
  'last_name',
  'image_url',
  'image_rotation',
  'created_at',
  'links',
];

const growerRow = {
  id: '0f1e2d3c-4b5a-4968-8776-a5b4c3d2e1f0',
  organization_id: '6c9b5c1c-2a51-4c56-9a5f-1f3a3f4f2b10',
  first_name: 'Ada',
  last_name: 'Lovelace',
  image_url: 'https://example.org/grower.jpg',
  image_rotation: 0,
  created_at: '2021-01-01T00:00:00.000Z',
  [EXTRA]: 'x',
};

// The trees of V1 and V2 come from 2 tables, so the list has the public
// fields of both.
const TREE_KEYS = [
  'id',
  'uuid',
  'latest_capture_id',
  'time_created',
  'time_updated',
  'created_at',
  'updated_at',
  'image_url',
  'lat',
  'lon',
  'active',
  'approved',
  'verified',
  'status',
  'morphology',
  'age',
  'species_id',
  'species_name',
  'species_desc',
  'country_id',
  'country_name',
  'organization_id',
  'organization_name',
  'planter_id',
  'planting_organization_id',
  'token_id',
  'wallet_id',
  'wallet_name',
];

const treeRow = {
  id: 951836,
  uuid: '1b2c3d4e-5f60-4718-8293-a4b5c6d7e8f9',
  time_created: '2020-01-01T00:00:00.000Z',
  image_url: 'https://example.org/tree.jpg',
  lat: '1.5',
  lon: '36.5',
  active: true,
  approved: true,
  species_name: 'Example species',
  planter_id: 940,
  [EXTRA]: 'x',
};

const CAPTURE_KEYS = [
  'id',
  'tree_id',
  'image_url',
  'lat',
  'lon',
  'morphology',
  'age',
  'species_id',
  'created_at',
  'updated_at',
  'captured_at',
  'status',
  'planting_organization_id',
  'grower_account_id',
  'token_id',
  'tags',
];

const captureRow = {
  id: '2c3d4e5f-6071-4829-93a4-b5c6d7e8f901',
  tree_id: '1b2c3d4e-5f60-4718-8293-a4b5c6d7e8f9',
  image_url: 'https://example.org/capture.jpg',
  lat: '1.5',
  lon: '36.5',
  created_at: '2021-01-01T00:00:00.000Z',
  captured_at: '2021-01-01T00:00:00.000Z',
  status: 'active',
  grower_account_id: '0f1e2d3c-4b5a-4968-8776-a5b4c3d2e1f0',
  tags: ['example'],
  [EXTRA]: 'x',
};

// A raw capture can be rejected, so its place and its grower are not public.
const RAW_CAPTURE_KEYS = [
  'id',
  'image_url',
  'status',
  'rejection_reason',
  'created_at',
  'updated_at',
  'captured_at',
  'session_id',
  'organization_id',
];

const CONTRACT_KEYS = [
  'id',
  'status',
  'created_at',
  'updated_at',
  'signed_at',
  'closed_at',
  'listed',
  'agreement',
  'worker',
  'stakeholder',
];

const AGREEMENT_KEYS = [
  'id',
  'type',
  'owner_id',
  'funder_id',
  'growing_organization_id',
  'coordination_team_id',
  'species_agreement_id',
  'consolidation_rule_id',
  'name',
  'description',
  'capture_payment',
  'capture_payment_currency',
  'max_captures',
  'status',
  'created_at',
  'updated_at',
  'opened_at',
  'closed_at',
  'listed',
];

const contractRow = {
  id: '3d4e5f60-7182-4a39-a4b5-c6d7e8f90a12',
  status: 'active',
  created_at: '2021-01-01T00:00:00.000Z',
  listed: true,
  agreement: { id: '4e5f6071-8293-4b4a-b5c6-d7e8f90a1b23', [EXTRA]: 'x' },
  worker: growerRow,
  stakeholder: stakeholderRow,
  [EXTRA]: 'x',
};

const TOKEN_KEYS = [
  'id',
  'capture_id',
  'wallet_id',
  'transfer_pending',
  'transfer_pending_id',
  'created_at',
  'updated_at',
  'origin',
  'claim',
  'tree_id',
  'tree_image_url',
  'tree_species_name',
  'capture_photo_url',
  'planter_id',
  'planter_first_name',
  'planter_last_name',
  'planter_photo_url',
];

const tokenRow = {
  id: '5f607182-93a4-4c5b-86d7-e8f90a1b2c34',
  capture_id: '1b2c3d4e-5f60-4718-8293-a4b5c6d7e8f9',
  wallet_id: '6c9b5c1c-2a51-4c56-9a5f-1f3a3f4f2b10',
  transfer_pending: false,
  created_at: '2021-01-01T00:00:00.000Z',
  claim: false,
  tree_id: 951836,
  planter_id: 940,
  planter_first_name: 'Ada',
  planter_last_name: 'Lovelace',
  [EXTRA]: 'x',
};

// Answers a count with 1, the read of the organization ids with 1 id, the
// read of the extra fields with `extra`, and each other query with `rows`.
// A builder query reads the array, a raw query reads `.rows`, so the answer
// has both.
function answerEachQuery(tracker, rows: unknown[], extra: unknown[] = []) {
  tracker.on('query', (query) => {
    let result = rows;
    if (/^\s*select\s+count\s*\(/i.test(query.sql)) {
      result = [{ count: '1' }];
    } else if (/getEntityRelationshipChildren/.test(query.sql)) {
      result = [{ entity_id: 1 }];
    } else if (
      /from webmap\.config where name = /.test(query.sql) &&
      /^extra-/.test(String((query.bindings || [])[0]))
    ) {
      result = extra;
    }
    query.response(Object.assign([...result], { rows: result }));
  });
}

// The keys of `object` that are not in `keys`.
function keysOutside(object: object, keys: string[]) {
  return Object.keys(object).filter((key) => !keys.includes(key));
}

describe('public answers', () => {
  let tracker: ReturnType<typeof mockDb.getTracker>;

  beforeEach(() => {
    mockDb.mock(knex);
    tracker = mockDb.getTracker();
    tracker.install();
  });

  afterEach(() => {
    tracker.uninstall();
    mockDb.unmock(knex);
  });

  it('GET /planters/:id answers only the public planter fields', async () => {
    answerEachQuery(tracker, [planterRow]);

    const res = await request(server).get('/planters/940');

    expect(res.statusCode).toBe(200);
    expect(Object.keys(res.body).sort()).toEqual(
      PLANTER_KEYS.filter((key) => key !== 'about').sort(),
    );
    expect(res.body.last_name).toBe('L');
  });

  it('GET /planters/:id keeps the public extra fields only', async () => {
    answerEachQuery(
      tracker,
      [planterRow],
      [{ data: { about: 'A text', [EXTRA]: 'y' } }],
    );

    const res = await request(server).get('/planters/940');

    expect(res.statusCode).toBe(200);
    expect(res.body.about).toBe('A text');
    expect(keysOutside(res.body, PLANTER_KEYS)).toEqual([]);
  });

  it.each([
    '/planters/featured',
    '/planters?organization_id=1',
    '/planters?keyword=Ad',
    '/planters?limit=2',
  ])('GET %s answers only the public planter fields', async (path) => {
    answerEachQuery(tracker, [planterRow]);

    const res = await request(server).get(path);

    expect(res.statusCode).toBe(200);
    expect(res.body.planters).toHaveLength(1);
    expect(keysOutside(res.body.planters[0], PLANTER_KEYS)).toEqual([]);
    expect(res.body.planters[0].first_name).toBe('Ada');
    expect(res.body.planters[0].last_name).toBe('L');
  });

  it.each(['/organizations/1', '/organizations/example'])(
    'GET %s answers only the public organization fields',
    async (path) => {
      answerEachQuery(
        tracker,
        [organizationRow],
        [{ data: { about: 'A text', mission: 'A mission', [EXTRA]: 'y' } }],
      );

      const res = await request(server).get(path);

      expect(res.statusCode).toBe(200);
      expect(keysOutside(res.body, ORGANIZATION_KEYS)).toEqual([]);
      expect(res.body.name).toBe('Example Org');
      expect(res.body.mission).toBe('A mission');
      expect(res.body.links).toBeDefined();
    },
  );

  it.each([
    '/organizations/featured',
    '/organizations?limit=2',
    '/organizations?planter_id=940',
    '/organizations?ids=[1]',
    '/organizations?stakeholder_uuid=6c9b5c1c-2a51-4c56-9a5f-1f3a3f4f2b10',
    '/v2/organizations/featured',
    '/v2/organizations?limit=2',
    '/v2/organizations?planter_id=940',
    '/v2/organizations?grower_id=6c9b5c1c-2a51-4c56-9a5f-1f3a3f4f2b10',
  ])('GET %s answers only the public organization fields', async (path) => {
    answerEachQuery(tracker, [organizationRow]);

    const res = await request(server).get(path);

    expect(res.statusCode).toBe(200);
    expect(res.body.organizations).toHaveLength(1);
    expect(keysOutside(res.body.organizations[0], ORGANIZATION_KEYS)).toEqual(
      [],
    );
    expect(res.body.organizations[0].name).toBe('Example Org');
  });

  it.each([
    '/v2/organizations/6c9b5c1c-2a51-4c56-9a5f-1f3a3f4f2b10',
    '/v2/stakeholder/6c9b5c1c-2a51-4c56-9a5f-1f3a3f4f2b10',
  ])('GET %s answers only the public organization fields', async (path) => {
    answerEachQuery(tracker, [stakeholderRow]);

    const res = await request(server).get(path);

    expect(res.statusCode).toBe(200);
    expect(keysOutside(res.body, ORGANIZATION_KEYS)).toEqual([]);
    expect(res.body.org_name).toBe('Example Org');
  });

  it('GET /v2/organizations?ids= answers only the public organization fields', async () => {
    answerEachQuery(tracker, [stakeholderRow]);

    const res = await request(server).get(
      '/v2/organizations?ids=["6c9b5c1c-2a51-4c56-9a5f-1f3a3f4f2b10"]',
    );

    expect(res.statusCode).toBe(200);
    expect(res.body.organizations).toHaveLength(1);
    expect(keysOutside(res.body.organizations[0], ORGANIZATION_KEYS)).toEqual(
      [],
    );
  });

  it('GET /v2/growers/:id answers only the public grower fields', async () => {
    answerEachQuery(tracker, [growerRow]);

    const res = await request(server).get(`/v2/growers/${growerRow.id}`);

    expect(res.statusCode).toBe(200);
    expect(keysOutside(res.body, GROWER_KEYS)).toEqual([]);
    expect(res.body.first_name).toBe('Ada');
    expect(res.body.last_name).toBe('L');
    expect(res.body.links).toBeDefined();
  });

  it.each([
    ['/v2/growers/featured', 'grower_accounts'],
    ['/v2/growers?limit=2', 'grower_accounts'],
    ['/v2/growers?keyword=Ad', 'grower_accounts'],
  ])('GET %s answers only the public grower fields', async (path, list) => {
    answerEachQuery(tracker, [growerRow]);

    const res = await request(server).get(path);

    expect(res.statusCode).toBe(200);
    expect(res.body[list]).toHaveLength(1);
    expect(keysOutside(res.body[list][0], GROWER_KEYS)).toEqual([]);
    expect(res.body[list][0].last_name).toBe('L');
  });

  it('GET /v2/growers/:id/selfies answers only the public profile photo', async () => {
    answerEachQuery(tracker, [
      { ...growerRow, selfies: ['https://example.org/check-in.jpg'] },
    ]);

    const res = await request(server).get(
      `/v2/growers/${growerRow.id}/selfies`,
    );

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ selfies: ['https://example.org/grower.jpg'] });
  });

  it('GET /v2/growers/:id/selfies answers an empty list without a profile photo', async () => {
    answerEachQuery(tracker, [{ ...growerRow, image_url: null }]);

    const res = await request(server).get(
      `/v2/growers/${growerRow.id}/selfies`,
    );

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ selfies: [] });
  });

  it('GET /v2/growers/wallets answers the count and no wallet handle', async () => {
    answerEachQuery(tracker, [{ wallet: '+254700000000', [EXTRA]: 'x' }]);

    const res = await request(server).get('/v2/growers/wallets');

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ total: 1, offset: 0, limit: 20, wallets: [] });
  });

  it.each([
    'wallet=a',
    'email=a',
    'whereNulls=["first_name"]',
    'whereNotNulls=["first_name"]',
    'whereIns=[{"field":"first_name","values":["Ada"]}]',
  ])('GET /v2/growers/wallets refuses the filter %s', async (filter) => {
    answerEachQuery(tracker, [{ wallet: '+254700000000' }]);

    const res = await request(server).get(`/v2/growers/wallets?${filter}`);

    expect(res.statusCode).toBe(422);
  });

  it('GET /v2/growers/:id/selfies answers 404 for an unknown grower', async () => {
    answerEachQuery(tracker, []);

    const res = await request(server).get(
      `/v2/growers/${growerRow.id}/selfies`,
    );

    expect(res.statusCode).toBe(404);
  });

  it.each([
    'person_id=0f1e2d3c-4b5a-4968-8776-a5b4c3d2e1f0',
    'last_name=Lo',
    'wallet=a',
    'email=a',
    'phone=1',
    'device_identifier=a',
    'whereNulls=["first_name"]',
    'whereNotNulls=["first_name"]',
    'whereIns=[{"field":"first_name","values":["Ada"]}]',
  ])(
    'GET /v2/growers and /v2/growers/count refuse the filter %s',
    async (filter) => {
      answerEachQuery(tracker, [growerRow]);

      const list = await request(server).get(`/v2/growers?${filter}`);
      const count = await request(server).get(`/v2/growers/count?${filter}`);

      expect(list.statusCode).toBe(422);
      expect(count.statusCode).toBe(422);
    },
  );

  it.each([
    '/trees/951836',
    '/trees/1b2c3d4e-5f60-4718-8293-a4b5c6d7e8f9',
    '/v2/trees/1b2c3d4e-5f60-4718-8293-a4b5c6d7e8f9',
  ])('GET %s answers only the public tree fields', async (path) => {
    answerEachQuery(tracker, [treeRow]);

    const res = await request(server).get(path);

    expect(res.statusCode).toBe(200);
    expect(keysOutside(res.body, TREE_KEYS)).toEqual([]);
    expect(res.body.image_url).toBe(treeRow.image_url);
  });

  it.each([
    '/trees/featured',
    '/trees?planter_id=940',
    '/trees?organization_id=1',
    '/trees?wallet_id=6c9b5c1c-2a51-4c56-9a5f-1f3a3f4f2b10',
    '/trees?tag=example',
    '/trees?startDate=2020-01-01&endDate=2020-12-31',
    '/trees?limit=2',
    '/v2/trees/featured',
    '/v2/trees?organization_id=1',
    '/v2/trees?wallet_id=6c9b5c1c-2a51-4c56-9a5f-1f3a3f4f2b10',
    '/v2/trees?tag=example',
    '/v2/trees?startDate=2020-01-01&endDate=2020-12-31',
    '/v2/trees?limit=2',
  ])('GET %s answers only the public tree fields', async (path) => {
    answerEachQuery(tracker, [treeRow]);

    const res = await request(server).get(path);

    expect(res.statusCode).toBe(200);
    expect(res.body.trees).toHaveLength(1);
    expect(keysOutside(res.body.trees[0], TREE_KEYS)).toEqual([]);
    expect(res.body.trees[0].image_url).toBe(treeRow.image_url);
  });

  it('GET /v2/captures/:id answers only the public capture fields', async () => {
    answerEachQuery(tracker, [captureRow]);

    const res = await request(server).get(`/v2/captures/${captureRow.id}`);

    expect(res.statusCode).toBe(200);
    expect(keysOutside(res.body, CAPTURE_KEYS)).toEqual([]);
    expect(res.body.grower_account_id).toBe(captureRow.grower_account_id);
  });

  it.each([
    ['/raw-captures/2c3d4e5f-6071-4829-93a4-b5c6d7e8f901', null],
    ['/raw-captures?limit=2', 'raw_captures'],
  ])(
    'GET %s answers only the public raw capture fields',
    async (path, list) => {
      answerEachQuery(tracker, [captureRow]);

      const res = await request(server).get(path);

      expect(res.statusCode).toBe(200);
      const capture = list ? res.body[list][0] : res.body;
      expect(keysOutside(capture, RAW_CAPTURE_KEYS)).toEqual([]);
      expect(capture.image_url).toBe(captureRow.image_url);
    },
  );

  it.each([
    ['/contract/3d4e5f60-7182-4a39-a4b5-c6d7e8f90a12', null],
    ['/contract?limit=2', 'contracts'],
  ])('GET %s answers only the public contract fields', async (path, list) => {
    answerEachQuery(tracker, [contractRow]);

    const res = await request(server).get(path);

    expect(res.statusCode).toBe(200);
    const contract = list ? res.body[list][0] : res.body;
    expect(keysOutside(contract, CONTRACT_KEYS)).toEqual([]);
    expect(keysOutside(contract.agreement, AGREEMENT_KEYS)).toEqual([]);
    expect(keysOutside(contract.worker, GROWER_KEYS)).toEqual([]);
    expect(contract.worker.last_name).toBe('L');
    expect(keysOutside(contract.stakeholder, ORGANIZATION_KEYS)).toEqual([]);
  });

  it.each([
    ['/tokens/5f607182-93a4-4c5b-86d7-e8f90a1b2c34', null],
    [
      '/tokens?wallet=6c9b5c1c-2a51-4c56-9a5f-1f3a3f4f2b10&withPlanter=true&withCapture=true',
      'tokens',
    ],
  ])('GET %s answers only the public token fields', async (path, list) => {
    answerEachQuery(tracker, [tokenRow]);

    const res = await request(server).get(path);

    expect(res.statusCode).toBe(200);
    const token = list ? res.body[list][0] : res.body;
    expect(keysOutside(token, TOKEN_KEYS)).toEqual([]);
    expect(token.planter_last_name).toBe('L');
  });

  it.each([
    '/v2/captures',
    '/v2/captures/count',
    '/raw-captures',
    '/raw-captures/count',
  ])(
    'GET %s refuses the filters on device and wallet columns',
    async (path) => {
      answerEachQuery(tracker, [captureRow]);

      const device = await request(server).get(`${path}?device_identifier=a`);
      const wallet = await request(server).get(`${path}?wallet=a`);

      expect(device.statusCode).toBe(422);
      expect(wallet.statusCode).toBe(422);
    },
  );

  it.each(['/raw-captures', '/raw-captures/count'])(
    'GET %s refuses the filter on the bulk pack file name',
    async (path) => {
      answerEachQuery(tracker, [captureRow]);

      const res = await request(server).get(
        `${path}?bulk_pack_file_name=pack-1`,
      );

      expect(res.statusCode).toBe(422);
    },
  );

  it.each([
    '/planters?order_by=email',
    '/planters?organization_id=1&order_by=phone',
    '/planters?organization_id=1&order_by=planter.last_name',
    '/trees?order_by=note',
    '/trees?planter_id=940&order_by=planter_identifier',
    '/v2/trees?order_by=note',
    '/v2/captures?order_by=treetracker.grower_account.wallet',
    '/v2/captures/count?order_by=device_identifier',
  ])(
    'GET %s refuses a sort on a column that the answer does not carry',
    async (path) => {
      answerEachQuery(tracker, [planterRow]);

      const res = await request(server).get(path);

      expect(res.statusCode).toBe(422);
    },
  );

  it.each([
    ['/planters?organization_id=1&order_by=last_name', 'planters'],
    ['/planters?order_by=first_name&order=desc', 'planters'],
    ['/planters?organization_id=1&order_by=created_at', 'planters'],
    ['/trees?planter_id=940&order_by=time_created', 'trees'],
    ['/trees?order_by=id&desc=false', 'trees'],
    ['/v2/trees?order_by=created_at', 'trees'],
  ])('GET %s accepts a sort on a public field', async (path, list) => {
    answerEachQuery(tracker, [list === 'trees' ? treeRow : planterRow]);

    const res = await request(server).get(path);

    expect(res.statusCode).toBe(200);
    expect(res.body[list]).toHaveLength(1);
  });

  it.each([
    '/v2/captures/count',
    '/raw-captures',
    '/raw-captures/count',
    '/contract',
    '/contract/count',
  ])('GET %s refuses the filters on free columns', async (path) => {
    answerEachQuery(tracker, [captureRow]);

    const nulls = await request(server).get(`${path}?whereNulls=["note"]`);
    const notNulls = await request(server).get(
      `${path}?whereNotNulls=["note"]`,
    );
    const ins = await request(server).get(
      `${path}?whereIns=[{"field":"note","values":["a"]}]`,
    );

    expect(nulls.statusCode).toBe(422);
    expect(notNulls.statusCode).toBe(422);
    expect(ins.statusCode).toBe(422);
  });
});
