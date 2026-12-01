import { Router } from 'express';
import { getOverviewHandler } from './overview.controller.js';
import { requireAuth } from '../../middleware/requireAuth.js';

export const overviewRouter = Router();

overviewRouter.use(requireAuth);

overviewRouter.get('/', getOverviewHandler);
