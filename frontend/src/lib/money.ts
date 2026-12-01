// Always "<symbol> <amount>": ₴ 76,925.00, $ 464.50, € 1,224.02.
// narrowSymbol gives ₴ instead of "UAH"; formatToParts lets us put the same
// non-breaking space after every symbol (Intl adds it only after letter codes).
export function formatMoney(amountMinor: number, currency: string) {
  const formatter = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
  });
  return formatter
    .formatToParts(amountMinor / 100)
    .map((part) => {
      if (part.type === 'currency') return `${part.value}\u00A0`;
      if (part.type === 'literal' && part.value.trim() === '') return '';
      return part.value;
    })
    .join('');
}

export function convertMoney(
  amountMinor: number,
  from: string,
  to: string,
  rates: Record<string, number>,
) {
  return Math.round((amountMinor * rates[from]) / rates[to]);
}
