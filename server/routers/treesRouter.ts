import express from 'express';
import Joi from 'joi';
import FilterOptions from 'interfaces/FilterOptions';
import { checked, handlerWrapper, intId, uuidText } from './utils';
import Session from '../infra/database/Session';
import TreeRepository from '../infra/database/TreeRepository';
import { publicTree } from '../models/publicFields';
import TreeModel from '../models/Tree';
import HttpError from '../utils/HttpError';

const router = express.Router();

type GeoJson = Partial<{
  geometry: {
    coordinates: number[];
  };
}>;

// The points of geoJsonStr: a list of objects, each with a geometry that has
// at least 2 coordinates, as JSON numbers.
const GEO_JSON_POINTS = Joi.array()
  .min(1)
  .items(
    Joi.object({
      geometry: Joi.object({
        coordinates: Joi.array().min(2).items(Joi.number().strict()).required(),
      })
        .unknown(true)
        .required(),
    }).unknown(true),
  );

/**
 * The points of a geoJsonStr value. Text that is not JSON, or a list of
 * another form, is an error of the request (422).
 *
 * @param geoJsonStr the value of the request
 */
function parseGeoJsonPoints(geoJsonStr: string): GeoJson[] {
  let points: unknown;
  try {
    points = JSON.parse(decodeURIComponent(geoJsonStr));
  } catch (e) {
    throw new HttpError(422, 'geoJsonStr must be a JSON list of points');
  }
  return checked(points, GEO_JSON_POINTS) as GeoJson[];
}

type Filter = Partial<{
  planter_id: number;
  organization_id: number;
  date_range: { startDate: string; endDate: string };
  tag: string;
  wallet_id: string;
  active: true;
  geoJsonArr: GeoJson[];
}>;

router.get(
  '/featured',
  handlerWrapper(async (req, res) => {
    const repo = new TreeRepository(new Session());
    const exe = TreeModel.getFeaturedTree(repo);
    const result = await exe();
    res.send({
      trees: result.map(publicTree),
    });
    res.end();
  }),
);

router.get(
  '/:val',
  handlerWrapper(async (req, res) => {
    const repo = new TreeRepository(new Session());
    let result;
    if (isNaN(Number(req.params.val))) {
      const uuid = checked(req.params.val, uuidText().required());
      const exe = TreeModel.getByUUID(repo);
      result = await exe(uuid);
    } else {
      const id = checked(req.params.val, Joi.number().required());
      const exe = TreeModel.getById(repo);
      result = await exe(id);
    }

    if (result.active === false) {
      throw new HttpError(404, `Can not find trees by id:${result.id}`);
    }

    res.send(publicTree(result));
    res.end();
  }),
);

router.get(
  '/',
  handlerWrapper(async (req, res) => {
    const query = checked(
      req.query,
      Joi.object().keys({
        planter_id: intId(),
        organization_id: intId(),
        wallet_id: uuidText(),
        tag: Joi.string(),
        limit: Joi.number().integer().min(1).max(1000),
        // A sort on a column that the answer does not carry is not public.
        order_by: Joi.string().valid('id', 'time_created', 'time_updated'),
        desc: Joi.boolean(),
        offset: Joi.number().integer().min(0),
        startDate: Joi.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        endDate: Joi.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        geoJsonStr: Joi.string(),
      }),
    );
    const {
      limit = 20,
      offset = 0,
      order_by,
      desc = true,
      planter_id,
      organization_id,
      startDate,
      endDate,
      tag,
      wallet_id,
      geoJsonStr,
    } = query;
    const repo = new TreeRepository(new Session());
    const filter: Filter = { active: true };
    const options: FilterOptions = {
      limit,
      offset,
      orderBy: {
        column: order_by || 'time_created',
        direction: desc === true ? 'desc' : 'asc',
      },
    };

    if (planter_id) {
      filter.planter_id = planter_id;
    } else if (organization_id) {
      filter.organization_id = organization_id;
    } else if (startDate && endDate) {
      filter.date_range = { startDate, endDate };
    } else if (tag) {
      filter.tag = tag;
    } else if (wallet_id) {
      filter.wallet_id = wallet_id;
    } else if (geoJsonStr) {
      filter.geoJsonArr = parseGeoJsonPoints(geoJsonStr);
    }

    const { trees, total } = await TreeModel.getPageByFilter(repo)(
      filter,
      options,
    );
    res.send({
      total,
      offset,
      limit,
      trees: trees.map(publicTree),
    });
    res.end();
  }),
);

export default router;
