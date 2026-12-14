import express from 'express';
import Joi from 'joi';
import TransactionRepository from 'infra/database/TransactionRepository';
import Transaction from 'models/Transaction';
import { checked, handlerWrapper, uuidText } from './utils';
import Session from '../infra/database/Session';

const router = express.Router();

router.get(
  '/',
  handlerWrapper(async (req, res) => {
    const query = checked(
      req.query,
      Joi.object().keys({
        limit: Joi.number().integer().min(-15).max(1000),
        offset: Joi.number().integer().min(0),
        wallet_id: uuidText(),
        token_id: uuidText(),
      }),
    );
    let { limit = 20, offset = 0 } = query;
    const { token_id, wallet_id } = query;
    limit = parseInt(limit);
    offset = parseInt(offset);
    const repo = new TransactionRepository(new Session());
    const filter: Partial<{ token_id: string; wallet_id: string }> = {};
    if (token_id) {
      filter.token_id = token_id;
    } else if (wallet_id) {
      filter.wallet_id = wallet_id;
    }
    const result = await Transaction.getByFilter(repo)(filter, {
      limit,
      offset,
    });

    res.send({
      total: result.length,
      offset,
      limit,
      transactions: result,
    });
    res.end();
  }),
);

export default router;
