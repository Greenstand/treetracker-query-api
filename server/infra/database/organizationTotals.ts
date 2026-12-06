import log from 'loglevel';

// The tree totals of large organizations, kept in the process.

// The process keeps only a total of this size or more. A smaller count is
// fast, so it runs in each request and stays exact.
export const ORGANIZATION_TOTAL_MIN = 100000;

// A kept total is fresh for this time. After it, the next call gets the kept
// total at once and starts one new count in the background.
export const ORGANIZATION_TOTAL_MAX_AGE_MS = 24 * 60 * 60 * 1000;

// After a failed count in the background, the next try waits this time.
export const ORGANIZATION_TOTAL_RETRY_MS = 5 * 60 * 1000;

// `walkFindsTooFew`: a walk of the first page of this organization found
// less than the page (TreeRepository.getPageByOrganization). The note goes
// away with the next count.
export type OrganizationTotal = { total: number; walkFindsTooFew: boolean };

// `count(true)` is a count in the background: the caller can give it a time
// limit, because no request waits for it.
export type CountTrees = (background: boolean) => Promise<number>;

type Entry = OrganizationTotal & { oldAt: number };

const cache = new Map<number, Entry>();
const pendingCounts = new Map<number, Promise<OrganizationTotal>>();
const backgroundCounts = new Set<number>();

function keep(organizationId: number, total: number): OrganizationTotal {
  const entry = {
    total,
    walkFindsTooFew: false,
    oldAt: Date.now() + ORGANIZATION_TOTAL_MAX_AGE_MS,
  };
  if (total >= ORGANIZATION_TOTAL_MIN) {
    cache.set(organizationId, entry);
  } else {
    cache.delete(organizationId);
  }
  return { total, walkFindsTooFew: false };
}

async function countAndKeep(
  organizationId: number,
  count: CountTrees,
): Promise<OrganizationTotal> {
  try {
    return keep(organizationId, await count(false));
  } finally {
    // A failed count is not kept: the next call counts again.
    pendingCounts.delete(organizationId);
  }
}

// It never rejects: no request waits for this count, so an error goes to the
// log only.
async function countInBackground(
  organizationId: number,
  count: CountTrees,
): Promise<void> {
  try {
    keep(organizationId, await count(true));
  } catch (error) {
    // The old total stays, and the next try comes after a pause, so that a
    // count that always fails does not hold a connection all the time.
    const kept = cache.get(organizationId);
    if (kept) {
      kept.oldAt = Date.now() + ORGANIZATION_TOTAL_RETRY_MS;
    }
    log.warn(
      `organization ${organizationId}: the background count failed (${
        (error as Error).message
      }); kept total ${kept?.total}`,
    );
  } finally {
    backgroundCounts.delete(organizationId);
  }
}

// The total of the trees of an organization. Calls at the same time for the
// same organization share one count.
export async function getOrganizationTotal(
  organizationId: number,
  count: CountTrees,
): Promise<OrganizationTotal> {
  const kept = cache.get(organizationId);
  if (kept) {
    if (Date.now() >= kept.oldAt && !backgroundCounts.has(organizationId)) {
      backgroundCounts.add(organizationId);
      countInBackground(organizationId, count);
    }
    return { total: kept.total, walkFindsTooFew: kept.walkFindsTooFew };
  }
  let pending = pendingCounts.get(organizationId);
  if (!pending) {
    pending = countAndKeep(organizationId, count);
    pendingCounts.set(organizationId, pending);
  }
  return pending;
}

export function noteWalkFindsTooFew(organizationId: number): void {
  const kept = cache.get(organizationId);
  if (kept) {
    kept.walkFindsTooFew = true;
  }
}

export function forgetOrganizationTotals(): void {
  cache.clear();
  pendingCounts.clear();
  backgroundCounts.clear();
}
