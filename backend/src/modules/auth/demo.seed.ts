import { randomUUID } from 'node:crypto';
import type { Prisma } from '../../generated/prisma/client.js';

// Demo data for "Try demo": realistic-looking two months of a user's finances.
// Amounts are in minor units (kopecks / cents), dates are relative to "now",
// so the demo always looks fresh.

type Tx = Prisma.TransactionClient;
type AccountKey = 'mono' | 'cash' | 'wise';
type CategoryKey =
  | 'salary'
  | 'freelance'
  | 'rent'
  | 'groceries'
  | 'utilities'
  | 'transport'
  | 'cafes'
  | 'entertainment'
  | 'subscriptions';

const ACCOUNTS: Record<AccountKey, { name: string; currency: string }> = {
  mono: { name: 'Monobank', currency: 'UAH' },
  cash: { name: 'Cash', currency: 'USD' },
  wise: { name: 'Wise', currency: 'EUR' },
};

const CATEGORIES: Record<CategoryKey, string> = {
  salary: 'Salary',
  freelance: 'Freelance',
  rent: 'Rent',
  groceries: 'Groceries',
  utilities: 'Utilities',
  transport: 'Transport',
  cafes: 'Cafes',
  entertainment: 'Entertainment',
  subscriptions: 'Subscriptions',
};

// Dates are given as (months ago, position in that month), not fixed days ago:
// 0 = current month, 1 = previous month; position 0..1 = start..end of the month.
// For the current month "end" means today, so the demo always has data
// in "this month" on the Overview, whatever the day of the month is.
type When = [monthsAgo: 0 | 1, position: number];

// [account, category, type, amount (minor units), when, note]
type Row = [AccountKey, CategoryKey, 'INCOME' | 'EXPENSE', number, When, string?];

const TRANSACTIONS: Row[] = [
  // Previous month
  ['mono', 'salary', 'INCOME', 6_500_000, [1, 0.03], 'Monthly salary'],
  ['mono', 'rent', 'EXPENSE', 1_800_000, [1, 0.07], 'Apartment'],
  ['mono', 'groceries', 'EXPENSE', 145_000, [1, 0.12]],
  ['mono', 'groceries', 'EXPENSE', 98_000, [1, 0.3]],
  ['mono', 'groceries', 'EXPENSE', 167_500, [1, 0.48]],
  ['mono', 'groceries', 'EXPENSE', 112_000, [1, 0.66]],
  ['mono', 'groceries', 'EXPENSE', 154_000, [1, 0.85]],
  ['mono', 'utilities', 'EXPENSE', 320_000, [1, 0.2], 'Electricity, water, internet'],
  ['mono', 'transport', 'EXPENSE', 45_000, [1, 0.15], 'Taxi'],
  ['mono', 'transport', 'EXPENSE', 38_000, [1, 0.55], 'Metro card'],
  ['mono', 'cafes', 'EXPENSE', 18_500, [1, 0.1]],
  ['mono', 'cafes', 'EXPENSE', 22_000, [1, 0.4]],
  ['mono', 'cafes', 'EXPENSE', 16_000, [1, 0.75]],
  ['mono', 'entertainment', 'EXPENSE', 60_000, [1, 0.5], 'Cinema'],
  ['cash', 'cafes', 'EXPENSE', 450, [1, 0.6], 'Coffee'],
  ['cash', 'entertainment', 'EXPENSE', 2_500, [1, 0.35], 'Board games'],
  ['wise', 'freelance', 'INCOME', 80_000, [1, 0.45], 'Landing page'],
  ['wise', 'subscriptions', 'EXPENSE', 1_299, [1, 0.25], 'Music'],
  // Current month (spread from the 1st to today)
  ['mono', 'salary', 'INCOME', 6_500_000, [0, 0], 'Monthly salary'],
  ['mono', 'rent', 'EXPENSE', 1_800_000, [0, 0.05], 'Apartment'],
  ['mono', 'groceries', 'EXPENSE', 89_000, [0, 0.2]],
  ['mono', 'groceries', 'EXPENSE', 131_000, [0, 0.5]],
  ['mono', 'groceries', 'EXPENSE', 124_000, [0, 0.85]],
  ['mono', 'utilities', 'EXPENSE', 335_000, [0, 0.3], 'Electricity, water, internet'],
  ['mono', 'transport', 'EXPENSE', 52_000, [0, 0.4], 'Taxi'],
  ['mono', 'transport', 'EXPENSE', 41_000, [0, 0.9], 'Metro card'],
  ['mono', 'cafes', 'EXPENSE', 24_500, [0, 0.15]],
  ['mono', 'cafes', 'EXPENSE', 19_000, [0, 0.6]],
  ['mono', 'cafes', 'EXPENSE', 21_500, [0, 1]],
  ['mono', 'entertainment', 'EXPENSE', 120_000, [0, 0.7], 'Concert'],
  ['cash', 'cafes', 'EXPENSE', 600, [0, 0.8], 'Coffee'],
  ['wise', 'freelance', 'INCOME', 95_000, [0, 0.55], 'Bug fixes'],
  ['wise', 'subscriptions', 'EXPENSE', 1_299, [0, 0.25], 'Music'],
];

// [from, to, fromAmount, toAmount, when, note]
type TransferRow = [AccountKey, AccountKey, number, number, When, string];

const TRANSFERS: TransferRow[] = [
  ['wise', 'mono', 50_000, 2_400_000, [1, 0.4], 'EUR to UAH'],
  ['mono', 'cash', 2_100_000, 50_000, [1, 0.7], 'Bought dollars'],
];

// Total rows the seed creates (transfers are two records each); used by tests
export const DEMO_TRANSACTION_COUNT = TRANSACTIONS.length + TRANSFERS.length * 2;

function dateIn([monthsAgo, position]: When): Date {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth() - monthsAgo; // Date.UTC handles -1 (December of last year)
  // Last day we may use: today for the current month, the month's last day otherwise.
  // Date.UTC(year, month + 1, 0) is "day 0 of next month" = last day of this one.
  const lastDay =
    monthsAgo === 0 ? now.getUTCDate() : new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const day = 1 + Math.round((lastDay - 1) * position);
  const date = new Date(Date.UTC(year, month, day, 12));
  return date > now ? now : date; // never in the future
}

// Runs inside the caller's DB transaction (tx), so either everything is created or nothing
export async function seedDemoData(tx: Tx, userId: string): Promise<void> {
  const accountIds = {} as Record<AccountKey, string>;
  for (const [key, data] of Object.entries(ACCOUNTS) as [AccountKey, { name: string; currency: string }][]) {
    const account = await tx.account.create({ data: { ...data, userId }, select: { id: true } });
    accountIds[key] = account.id;
  }

  const categoryIds = {} as Record<CategoryKey, string>;
  for (const [key, name] of Object.entries(CATEGORIES) as [CategoryKey, string][]) {
    const category = await tx.category.create({ data: { name, userId }, select: { id: true } });
    categoryIds[key] = category.id;
  }

  const transactions = TRANSACTIONS.map(([account, category, type, amount, when, note]) => ({
    accountId: accountIds[account],
    categoryId: categoryIds[category],
    type,
    amount,
    date: dateIn(when),
    note: note ?? null,
  }));

  const transferHalves = TRANSFERS.flatMap(([from, to, fromAmount, toAmount, when, note]) => {
    const transferId = randomUUID();
    const date = dateIn(when);
    return [
      { accountId: accountIds[from], type: 'TRANSFER_OUT' as const, amount: fromAmount, date, note, transferId },
      { accountId: accountIds[to], type: 'TRANSFER_IN' as const, amount: toAmount, date, note, transferId },
    ];
  });

  await tx.transaction.createMany({ data: [...transactions, ...transferHalves] });
}
