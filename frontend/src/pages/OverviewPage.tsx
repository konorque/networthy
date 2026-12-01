import { useQuery } from '@tanstack/react-query';
import { formatMoney } from '../lib/money.ts';
import { api } from '../lib/api.ts';

type Overview = { baseCurrency: string; ratesDate: string; netWorth: number };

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
    </div>
  );
}
