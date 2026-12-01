import { listAccounts } from '../accounts/accounts.service.js';
import { getRates } from '../rates/rates.service.js';
import { convertMoney } from '../../lib/money.js';

const BASE_CURRENCY = 'USD';

export async function getOverview(userId: string) {
  const [accounts, rateData] = await Promise.all([
    listAccounts(userId),
    getRates(),
  ]);

  const netWorth = accounts.reduce(
    (sum, account) =>
      sum +
      convertMoney(
        account.balance,
        account.currency,
        BASE_CURRENCY,
        rateData.rates,
      ),
    0,
  );

  return { baseCurrency: BASE_CURRENCY, ratesDate: rateData.date, netWorth };
}
