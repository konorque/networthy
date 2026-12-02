import { listAccounts } from '../accounts/accounts.service.js';
import { getRates } from '../rates/rates.service.js';
import { convertMoney } from '../../lib/money.js';
import { prisma } from '../../lib/prisma.js';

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

  const now = new Date();
  const monthStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1),
  );

  const groups = await prisma.transaction.groupBy({
    by: ['accountId', 'type'],
    where: {
      account: { userId },
      type: { in: ['INCOME', 'EXPENSE'] },
      date: { gte: monthStart },
    },
    _sum: { amount: true },
  });

  let income = 0;
  let expense = 0;
  for (const group of groups) {
    const account = accounts.find((a) => a.id === group.accountId);
    if (!account) continue;
    const usd = convertMoney(
      group._sum.amount ?? 0,
      account.currency,
      BASE_CURRENCY,
      rateData.rates,
    );
    if (group.type === 'INCOME') income += usd;
    else expense += usd;
  }

  return {
    baseCurrency: BASE_CURRENCY,
    ratesDate: rateData.date,
    netWorth,
    month: { income, expense, net: income - expense },
  };
}
