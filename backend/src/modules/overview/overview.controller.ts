import type { Request, Response } from 'express';
import { getOverview } from './overview.service.js';

export async function getOverviewHandler(_req: Request, res: Response) {
  const userId = res.locals['userId'];
  const overview = await getOverview(userId);
  res.status(200).json(overview);
}
