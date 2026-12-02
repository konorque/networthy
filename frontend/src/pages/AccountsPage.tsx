import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { api } from '../lib/api.ts';
import { FormError } from '../components/FormError.tsx';
import { formatMoney, convertMoney } from '../lib/money.ts';
import { fieldClass, primaryButtonClass } from '../lib/styles.ts';
import { ConfirmDialog } from '../components/ConfirmDialog.tsx';
import { toast } from 'sonner';

type Account = {
  id: string;
  name: string;
  currency: string;
  balance: number;
  _count: { transactions: number };
};

type Rates = {
  date: string;
  rates: Record<string, number>;
};

const BASE_CURRENCY = 'USD';

const accountSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name').max(50),
  currency: z.enum(['EUR', 'USD', 'UAH']),
});
type AccountValues = z.infer<typeof accountSchema>;

export function AccountsPage() {
  const { data, isPending, error } = useQuery({
    queryKey: ['accounts'],
    queryFn: () => api<Account[]>('/accounts'),
  });

  const { data: rates } = useQuery({
    queryKey: ['rates'],
    queryFn: () => api<Rates>('/rates'),
  });

  const [accountToDelete, setAccountToDelete] = useState<Account | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
    setError,
    clearErrors,
  } = useForm<AccountValues>({
    resolver: zodResolver(accountSchema),
    reValidateMode: 'onSubmit',
  });
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: (data: AccountValues) =>
      api('/accounts', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['overview'] });
      reset();
    },
    onError: (err) => setError('root', { message: err.message }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api(`/accounts/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['overview'] });
      toast.success('Account deleted successfully');
      setAccountToDelete(null);
    },
    onError: (err) => toast.error(err.message),
  });

  if (isPending) return <p>Loading...</p>;
  if (error) return <p className="text-danger">{error.message}</p>;

  const total = rates
    ? data.reduce(
        (sum, account) =>
          sum +
          convertMoney(
            account.balance,
            account.currency,
            BASE_CURRENCY,
            rates.rates,
          ),
        0,
      )
    : null;

  const totalTransactions = data.reduce(
    (sum, account) => sum + account._count.transactions,
    0,
  );

  const sameCurrency = data.every(
    (account) => account.currency === data[0].currency,
  );
  const totalBalance = data.reduce((sum, account) => sum + account.balance, 0);

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 text-2xl font-semibold">Accounts</h1>
      <form
        onSubmit={handleSubmit((data) => createMutation.mutate(data))}
        onChange={() => clearErrors()}
        className="mb-6 flex gap-2"
      >
        <input
          {...register('name')}
          placeholder="New account"
          className={`${fieldClass} flex-1`}
        />
        <select {...register('currency')} className={`${fieldClass} w-28`}>
          <option value="USD">USD</option>
          <option value="EUR">EUR</option>
          <option value="UAH">UAH</option>
        </select>
        <button
          type="submit"
          disabled={createMutation.isPending}
          className={primaryButtonClass}
        >
          {createMutation.isPending ? 'Adding…' : 'Add'}
        </button>
      </form>
      <FormError errors={errors} />
      {/* overflow-x-auto: on narrow screens the table scrolls sideways instead of breaking the layout */}
      <div className="overflow-x-auto rounded-xl border border-line bg-surface">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-muted">
              <th className="px-5 py-3 font-medium">Name</th>
              <th className="px-5 py-3 text-right font-medium">Transactions</th>
              <th className="px-5 py-3 text-right font-medium">Balance</th>
              <th className="px-5 py-3 text-right font-medium">
                Value ({BASE_CURRENCY})
              </th>
              <th className="w-px px-5 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {data.map((account) => (
              <tr key={account.id}>
                <td className="px-5 py-4">
                  <p className="font-medium">{account.name}</p>
                  <p className="text-xs text-muted">{account.currency}</p>
                </td>
                <td className="px-5 py-4 text-right tabular-nums text-muted">
                  {account._count.transactions}
                </td>
                <td
                  className={`px-5 py-4 text-right tabular-nums ${account.balance < 0 ? 'text-expense' : ''}`}
                >
                  {formatMoney(account.balance, account.currency)}
                </td>
                <td className="px-5 py-4 text-right tabular-nums">
                  {rates
                    ? formatMoney(
                        convertMoney(
                          account.balance,
                          account.currency,
                          BASE_CURRENCY,
                          rates.rates,
                        ),
                        BASE_CURRENCY,
                      )
                    : '—'}
                </td>
                <td className="px-5 py-4 text-right">
                  <button
                    type="button"
                    onClick={() => setAccountToDelete(account)}
                    className="rounded-lg bg-accent px-3 py-1.5 text-sm font-medium transition-colors hover:text-danger"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-line">
              <td className="px-5 py-4 font-semibold">Total</td>
              <td className="px-5 py-4 text-right font-semibold tabular-nums">
                {totalTransactions}
              </td>
              <td className="px-5 py-4 text-right font-semibold tabular-nums">
                {data.length > 0 && sameCurrency
                  ? formatMoney(totalBalance, data[0].currency)
                  : 'Different currencies'}
              </td>
              <td className="px-5 py-4 text-right font-semibold tabular-nums">
                {total !== null ? formatMoney(total, BASE_CURRENCY) : '—'}
              </td>
              <td className="px-5 py-4" />
            </tr>
          </tfoot>
        </table>
      </div>
      <ConfirmDialog
        open={accountToDelete !== null}
        title={`Delete "${accountToDelete?.name}?"`}
        message="All transactions in this account will be deleted too. This can't be undone."
        pending={deleteMutation.isPending}
        onConfirm={() =>
          accountToDelete && deleteMutation.mutate(accountToDelete.id)
        }
        onCancel={() => setAccountToDelete(null)}
      />
    </div>
  );
}
