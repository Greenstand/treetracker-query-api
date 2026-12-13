import express from 'express';
import Joi from 'joi';
import { publicToken } from 'models/publicFields';
import TokensModel from 'models/Tokens';
import { checked, handlerWrapper, uuidText } from './utils';
import Session from '../infra/database/Session';
import TokensRepository from '../infra/database/TokensRepository';

const router = express.Router();

type filter = {
  wallet: string;
  withPlanter?: boolean;
  withCapture?: boolean;
};

router.get(
  '/:tokenId',
  handlerWrapper(async (req, res) => {
    const tokenId = checked(req.params.tokenId, uuidText().required());
    const repo = new TokensRepository(new Session());
    const exe = TokensModel.getById(repo);
    const result = await exe(tokenId);
    res.send(publicToken(result));
    res.end();
  }),
);

router.get(
  '/',
  handlerWrapper(async (req, res) => {
    const query = checked(
      req.query,
      Joi.object().keys({
        limit: Joi.number().integer().min(1).max(1000),
        offset: Joi.number().integer().min(0),
        wallet: Joi.string().required(),
        withPlanter: Joi.boolean().sensitive(true),
        withCapture: Joi.boolean().sensitive(true),
      }),
    );

    const { limit = 20, offset = 0, withCapture, withPlanter, wallet } = query;

    const filter: filter = { wallet };
    if (withCapture) filter.withCapture = withCapture === 'true';
    if (withPlanter) filter.withPlanter = withPlanter === 'true';

    const repo = new TokensRepository(new Session());
    const result = await TokensModel.getByFilter(repo)(filter, {
      limit,
      offset,
    });
    res.send({
      total: await TokensModel.getCountByFilter(repo)(filter),
      offset,
      limit,
      tokens: result.map(publicToken),
    });
    res.end();
  }),
);

export default router;
