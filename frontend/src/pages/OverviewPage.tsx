import { useQuery } from '@tanstack/react-query';
import { formatMoney } from '../lib/money.ts';
import { api } from '../lib/api.ts';

type Overview = {
  baseCurrency: string;
  ratesDate: string;
  netWorth: number;
  month: { income: number; expense: number; net: number };
};

export function OverviewPage() {
  const { data, isPending, error } = useQuery({
    queryKey: ['overview'],
    queryFn: () => api<Overview>('/overview'),
  });

  if (isPending) return <p>Loading...</p>;
  if (error) return <p className="text-danger">{error.message}</p>;

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 text-2xl font-semibold">Overview</h1>
      <div className="rounded-xl border border-line bg-surface p-6">
        <p className="text-sm text-muted">Net worth</p>
        <p className="mt-1 text-4xl font-semibold tabular-nums">
          {formatMoney(data.netWorth, data.baseCurrency)}
        </p>
        <p className="mt-2 text-xs text-muted">NBU rate for {data.ratesDate}</p>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-line bg-surface p-5">
          <p className="text-sm text-muted">Income this month</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-income">
            {formatMoney(data.month.income, data.baseCurrency)}
          </p>
        </div>
        <div className="rounded-xl border border-line bg-surface p-5">
          <p className="text-sm text-muted">Expenses this month</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-expense">
            {formatMoney(data.month.expense, data.baseCurrency)}
          </p>
        </div>
        <div className="rounded-xl border border-line bg-surface p-5">
          <p className="text-sm text-muted">Saved</p>
          <p
            className={`mt-1 text-2xl font-semibold tabular-nums ${data.month.net < 0 ? 'text-expense' : ''}`}
          >
            {formatMoney(data.month.net, data.baseCurrency)}
          </p>
          {data.month.income > 0 ? (
            <p className="mt-1 text-xs text-muted">
              {Math.round((data.month.net / data.month.income) * 100)}% of
              income
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
