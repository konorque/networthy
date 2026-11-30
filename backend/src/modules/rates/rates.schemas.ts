import { z } from 'zod';

export const nbuRateSchema = z.object({
  cc: z.string(),
  rate: z.number().positive(),
  exchangedate: z.string(),
});

export const nbuResponseSchema = z.array(nbuRateSchema);
