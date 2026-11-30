import type { Request, Response } from 'express';
import { getRates } from './rates.service.js';

export async function getRatesHandler(_req: Request, res: Response) {
  const result = await getRates();
  res.status(200).json(result);
}
