export function convertMoney(
  amountMinor: number,
  from: string,
  to: string,
  rates: Record<string, number>,
) {
  const fromRate = rates[from];
  const toRate = rates[to];
  if (fromRate === undefined || toRate === undefined)
    throw new Error(`No exchange rate for ${from} or ${to}`);
  return Math.round((amountMinor * fromRate) / toRate);
}
