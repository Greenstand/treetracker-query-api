import express from 'express';
import Joi from 'joi';
import log from 'loglevel';
import { checked, handlerWrapper, intId, uuidText } from './utils';
import Session from '../infra/database/Session';
import SpeciesRepository from '../infra/database/SpeciesRepository';
import SpeciesModel from '../models/Species';

const router = express.Router();
type Filter = Partial<{
  planter_id: number;
  organization_id: number;
  wallet_id: string;
}>;

router.get(
  '/:id',
  handlerWrapper(async (req, res) => {
    const id = checked(req.params.id, Joi.number().required());
    const repo = new SpeciesRepository(new Session());
    const exe = SpeciesModel.getById(repo);
    const result = await exe(id);
    res.send(result);
    res.end();
  }),
);

router.get(
  '/',
  handlerWrapper(async (req, res) => {
    const query = checked(
      req.query,
      Joi.object().keys({
        organization_id: intId(),
        planter_id: intId(),
        wallet_id: uuidText(),
        limit: Joi.number().integer().min(1).max(1000),
        offset: Joi.number().integer().min(0),
      }),
    );
    const {
      limit = 20,
      offset = 0,
      planter_id,
      organization_id,
      wallet_id,
    } = query;
    const repo = new SpeciesRepository(new Session());
    const filter: Filter = {};
    if (organization_id) {
      filter.organization_id = organization_id;
    } else if (planter_id) {
      filter.planter_id = planter_id;
    } else if (wallet_id) {
      filter.wallet_id = wallet_id;
    }
    const begin = Date.now();
    const result = await SpeciesModel.getByFilter(repo)(filter, {
      limit,
      offset,
    });
    log.warn('species filter:', filter, 'took time:', Date.now() - begin, 'ms');
    res.send({
      total: null,
      offset,
      limit,
      species: result,
    });
    res.end();
  }),
);

export default router;
