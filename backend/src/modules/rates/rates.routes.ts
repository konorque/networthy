import { Router } from 'express';
import { getRatesHandler } from './rates.controller.js';
import { requireAuth } from '../../middleware/requireAuth.js';

export const ratesRouter = Router();

ratesRouter.use(requireAuth);

ratesRouter.get('/', getRatesHandler);
