import log from 'loglevel';
import FilterOptions from 'interfaces/FilterOptions';
import Tree from 'interfaces/Tree';
import { delegateRepository } from '../infra/database/delegateRepository';
import TreeRepository from '../infra/database/TreeRepository';

type GeoJson = Partial<{
  geometry: {
    coordinates: number[];
  };
}>;
type Filter = Partial<{
  organization_id: number;
  date_range: { startDate: string; endDate: string };
  tag: string;
  wallet_id: string;
  geoJsonArr: GeoJson[];
}>;

function getByFilter(
  treeRepository: TreeRepository,
): (filter: Filter, options: FilterOptions) => Promise<Tree[]> {
  return async function (filter: Filter, options: FilterOptions) {
    if (filter.date_range) {
      log.warn('using date range filter...');
      const trees = await treeRepository.getByDateRange(
        filter.date_range,
        options,
      );
      return trees;
    }
    if (filter.tag) {
      log.warn('using tag filter...');
      const trees = await treeRepository.getByTag(filter.tag, options);
      return trees;
    }
    if (filter.wallet_id) {
      log.warn('using wallet filter...');
      const trees = await treeRepository.getByWallet(filter.wallet_id, options);
      return trees;
    }
    if (filter.geoJsonArr) {
      log.warn('using geometry filter...');
      const trees = await treeRepository.getByGeometry(filter.geoJsonArr, {
        ...options,
        limit: 500,
      });
      return trees;
    }

    const trees = await treeRepository.getByFilter(filter, options);
    return trees;
  };
}

function countByFilter(
  treeRepository: TreeRepository,
): (filter: Filter, options: FilterOptions) => Promise<number> {
  return async function (filter: Filter, options: FilterOptions) {
    if (filter.date_range) {
      log.warn('using date range filter...');
      const total = await treeRepository.getByDateRange(
        filter.date_range,
        options,
        true,
      );
      return total;
    }
    if (filter.tag) {
      log.warn('using tag filter...');
      const total = await treeRepository.getByTag(filter.tag, options, true);
      return total;
    }
    if (filter.wallet_id) {
      log.warn('using wallet filter...');
      const total = await treeRepository.getByWallet(
        filter.wallet_id,
        options,
        true,
      );
      return total;
    }

    if (filter.geoJsonArr) {
      log.warn('using geometry filter...');
      const total = await treeRepository.getByGeometry(
        filter.geoJsonArr,
        options,
        true,
      );
      return total;
    }
    const total = await treeRepository.countByFilter(filter);
    return total;
  };
}

// A page of trees and their total. The trees of an organization come from one
// method with their total, because the page of a large organization depends
// on its total. The other filters list first, then count.
function getPageByFilter(
  treeRepository: TreeRepository,
): (
  filter: Filter,
  options: FilterOptions,
) => Promise<{ trees: Tree[]; total: number }> {
  return async function getPage(filter: Filter, options: FilterOptions) {
    if (filter.organization_id) {
      log.warn('using org filter...');
      return treeRepository.getPageByOrganization(
        filter.organization_id,
        options,
      );
    }
    const trees = await getByFilter(treeRepository)(filter, options);
    const total = await countByFilter(treeRepository)(filter, options);
    return { trees, total };
  };
}

/*
 featured tree, some highlighted tree, for a tempororily solution
 we just put the newest, verified tree
 */
function getFeaturedTreeDepricated(treeRepository: TreeRepository) {
  return async () => {
    // const trees = await treeRepository.getByFilter(
    //  {
    //    approved: true,
    //  },
    //  { limit: 10, orderBy: { column: 'time_created', direction: 'desc' } },
    // );
    //
    const trees: Array<Tree> = [];
    // eslint-disable-next-line no-restricted-syntax
    for (const id of [186737, 186735, 186736, 186734]) {
      // eslint-disable-next-line no-await-in-loop
      const tree = await treeRepository.getById(id);
      trees.push(tree);
    }
    return trees;
  };
}

export default {
  getById: delegateRepository<TreeRepository, Tree>('getById'),
  getByUUID: delegateRepository<TreeRepository, Tree>('getByUUID'),
  getPageByFilter,
  getFeaturedTree: delegateRepository<TreeRepository, Tree>('getFeaturedTree'),
};
