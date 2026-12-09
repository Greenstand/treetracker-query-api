/*
 * The public fields of each object of the API.
 *
 * An answer carries only the fields in the list of its object. So a column
 * that a table gets later stays out of the answers until a person adds it
 * to a list here. The lists hold the fields that the pages of the web map
 * read.
 */

type Row = Record<string, unknown>;

export const PLANTER_FIELDS: readonly string[] = [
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

// The V2 routes read an organization from the `entity` table or from the
// `stakeholder.stakeholder` table, so the list has the public fields of both.
export const ORGANIZATION_FIELDS: readonly string[] = [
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

export const GROWER_ACCOUNT_FIELDS: readonly string[] = [
  'id',
  'organization_id',
  'first_name',
  'last_name',
  'image_url',
  'image_rotation',
  'created_at',
  'links',
];

// The V1 routes read a tree from the `trees` table, the V2 routes from the
// `treetracker.tree` table, so the list has the public fields of both.
export const TREE_FIELDS: readonly string[] = [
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

export const CAPTURE_FIELDS: readonly string[] = [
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

// A raw capture can be rejected, so its place and its grower are not public.
export const RAW_CAPTURE_FIELDS: readonly string[] = [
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

// A contract also carries its agreement, its worker (a grower account) and
// its stakeholder, each with the fields of its own list.
export const CONTRACT_FIELDS: readonly string[] = [
  'id',
  'status',
  'created_at',
  'updated_at',
  'signed_at',
  'closed_at',
  'listed',
];

export const AGREEMENT_FIELDS: readonly string[] = [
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

export const TOKEN_FIELDS: readonly string[] = [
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

// The first letter of a family name: the public pages show only this letter.
// `Array.from` splits by code point, so a letter outside the basic plane
// stays whole.
export function initial(name: unknown): unknown {
  if (typeof name !== 'string') {
    return name;
  }
  return Array.from(name).slice(0, 1).join('');
}

// A copy of `object` with only the keys in `fields`. A missing key stays
// missing.
export function pick(object: object, fields: readonly string[]): Row {
  const source = object as Row;
  const result: Row = {};
  fields.forEach((field) => {
    if (Object.prototype.hasOwnProperty.call(source, field)) {
      result[field] = source[field];
    }
  });
  return result;
}

// A copy of a person with only `fields`, and only the first letter of the
// family name.
function publicPerson(person: object, fields: readonly string[]): Row {
  const result = pick(person, fields);
  if ('last_name' in result) {
    result.last_name = initial(result.last_name);
  }
  return result;
}

export function publicPlanter(planter: object): Row {
  return publicPerson(planter, PLANTER_FIELDS);
}

export function publicGrowerAccount(growerAccount: object): Row {
  return publicPerson(growerAccount, GROWER_ACCOUNT_FIELDS);
}

export function publicOrganization(organization: object): Row {
  return pick(organization, ORGANIZATION_FIELDS);
}

export function publicTree(tree: object): Row {
  return pick(tree, TREE_FIELDS);
}

export function publicCapture(capture: object): Row {
  return pick(capture, CAPTURE_FIELDS);
}

export function publicRawCapture(rawCapture: object): Row {
  return pick(rawCapture, RAW_CAPTURE_FIELDS);
}

// A part that is null or absent stays as it is.
function publicPart(part: unknown, toPublic: (value: object) => Row): unknown {
  return part && typeof part === 'object' ? toPublic(part) : part;
}

export function publicContract(contract: object): Row {
  const source = contract as Row;
  const result = pick(contract, CONTRACT_FIELDS);
  if ('agreement' in source) {
    result.agreement = publicPart(source.agreement, (agreement) =>
      pick(agreement, AGREEMENT_FIELDS),
    );
  }
  if ('worker' in source) {
    result.worker = publicPart(source.worker, publicGrowerAccount);
  }
  if ('stakeholder' in source) {
    result.stakeholder = publicPart(source.stakeholder, publicOrganization);
  }
  return result;
}

export function publicToken(token: object): Row {
  const result = pick(token, TOKEN_FIELDS);
  if ('planter_last_name' in result) {
    result.planter_last_name = initial(result.planter_last_name);
  }
  return result;
}
