import express from 'express';
import Joi from 'joi';
import CaptureRepository from 'infra/database/CaptureRepository';
import Session from 'infra/database/Session';
import { handlerWrapper, queryFormatter } from './utils';
import CaptureModel from '../models/Capture';
import { publicCapture } from '../models/publicFields';

const router = express.Router();

router.get(
  '/count',
  handlerWrapper(async (req, res) => {
    const query = queryFormatter(req);

    // verify filter values
    Joi.assert(
      query,
      Joi.object().keys({
        grower_account_id: Joi.string().uuid(),
        grower_reference_id: Joi.number(),
        organization_id: Joi.array().items(Joi.string().uuid()),
        session_id: Joi.string().uuid(),
        limit: Joi.number().integer().min(1).max(20000),
        offset: Joi.number().integer().min(0),
        startDate: Joi.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        endDate: Joi.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        id: Joi.string().uuid(),
        reference_id: Joi.string(),
        tree_id: Joi.string().uuid(),
        species_id: Joi.string().uuid(),
        tag_id: Joi.string().uuid(),
        tokenized: Joi.string(),
        // A sort on a column that the answer does not carry is not public.
        order_by: Joi.string().valid('captured_at', 'created_at', 'updated_at'),
        order: Joi.string(),
        token_id: Joi.string().uuid(),
        // queryFormatter sets these 3 to an empty list.
        whereNulls: Joi.array().max(0),
        whereNotNulls: Joi.array().max(0),
        whereIns: Joi.array().max(0),
      }),
    );
    const { ...rest } = req.query;

    const repo = new CaptureRepository(new Session());
    const count = await CaptureModel.getCount(repo)({ ...rest });
    res.send({
      count: Number(count),
    });
    res.end();
  }),
);

router.get(
  '/:id',
  handlerWrapper(async (req, res) => {
    Joi.assert(req.params.id, Joi.string().required());
    const repo = new CaptureRepository(new Session());
    const exe = CaptureModel.getById(repo);
    const result = await exe(req.params.id);
    res.send(publicCapture(result));
    res.end();
  }),
);

router.get(
  '/',
  handlerWrapper(async (req, res) => {
    const query = queryFormatter(req);

    // verify filter values
    Joi.assert(
      query,
      Joi.object().keys({
        grower_account_id: Joi.string().uuid(),
        grower_reference_id: Joi.number(),
        organization_id: Joi.array().items(Joi.string().uuid()),
        session_id: Joi.string().uuid(),
        limit: Joi.number().integer().min(1).max(20000),
        offset: Joi.number().integer().min(0),
        startDate: Joi.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        endDate: Joi.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        id: Joi.string().uuid(),
        reference_id: Joi.string(),
        tree_id: Joi.string().uuid(),
        species_id: Joi.string().uuid(),
        tag_id: Joi.string().uuid(),
        tokenized: Joi.string(),
        // A sort on a column that the answer does not carry is not public.
        order_by: Joi.string().valid('captured_at', 'created_at', 'updated_at'),
        order: Joi.string(),
        token_id: Joi.string().uuid(),
        // queryFormatter sets these 3 to an empty list.
        whereNulls: Joi.array().max(0),
        whereNotNulls: Joi.array().max(0),
        whereIns: Joi.array().max(0),
      }),
    );
    const {
      limit = 25,
      offset = 0,
      order = 'desc',
      order_by = 'captured_at',
      ...rest
    } = query;

    const repo = new CaptureRepository(new Session());
    const exe = CaptureModel.getByFilter(repo);
    const sort = { order, order_by };
    const result = await exe({ ...rest, sort }, { limit, offset });
    const count = await CaptureModel.getCount(repo)({ ...rest });
    res.send({
      captures: result.map(publicCapture),
      total: Number(count),
      offset,
      limit,
    });
    res.end();
  }),
);

export default router;
