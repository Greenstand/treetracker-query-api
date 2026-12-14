import express from 'express';
import Joi from 'joi';
import { checked, handlerWrapper } from './utils';
import Session from '../infra/database/Session';
import StakeholderRepositoryV2 from '../infra/database/StakeholderRepositoryV2';
import { publicOrganization } from '../models/publicFields';
import StakeholderModel from '../models/StakeholderV2';

const router = express.Router();

router.get(
  '/:id',
  handlerWrapper(async (req, res) => {
    const id = checked(req.params.id, Joi.string().required());
    const repo = new StakeholderRepositoryV2(new Session());
    const exe = StakeholderModel.getById(repo);
    const result = await exe(id);
    res.send(publicOrganization(result));
    res.end();
  }),
);

export default router;
