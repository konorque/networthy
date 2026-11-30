import { nbuResponseSchema } from './rates.schemas.js';
import { HttpError } from '../../lib/HttpError.js';

const NBU_URL =
  'https://bank.gov.ua/NBUStatService/v1/statdirectory/exchangenew?json';

type Rates = { date: string; rates: Record<string, number> };

const ONE_HOUR = 60 * 60 * 1000;
let cache: { data: Rates; fetchedAt: number } | null = null;

async function fetchFromNbu(): Promise<Rates> {
  const res = await fetch(NBU_URL);
  if (!res.ok) throw new Error(`NBU responded with ${res.status}`);
  const list = nbuResponseSchema.parse(await res.json());
  const usd = list.find((currency) => currency.cc === 'USD');
  const eur = list.find((currency) => currency.cc === 'EUR');
  if (!usd || !eur) throw new Error('USD or EUR rate is missing');
  return {
    date: usd.exchangedate,
    rates: { UAH: 1, USD: usd.rate, EUR: eur.rate },
  };
}

export async function getRates(): Promise<Rates> {
  if (cache && Date.now() - cache.fetchedAt < ONE_HOUR) return cache.data;
  try {
    const data = await fetchFromNbu();
    cache = { data, fetchedAt: Date.now() };
    return data;
  } catch (err) {
    console.error('NBU rates fetch failed', err);
    if (cache) return cache.data;
    throw new HttpError(503, 'Exchange rates unavailable');
  }
}
