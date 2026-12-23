// Money and date rules.
import type { Item, Regime } from './types.ts';

const MAX = 1e9;

// Accepts "12,50", "1.234,56", "1.500" (one thousand five hundred) and "1.5".
export function parseNumber(value: unknown): number {
  let text = String(value ?? '').replace(/[\s€]/g, '');
  if (text.includes(',')) text = text.replace(/\./g, '').replace(',', '.');
  else if (/^[1-9]\d{0,2}(\.\d{3})+$/.test(text)) text = text.replace(/\./g, '');
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(text)) return 0;
  const number = Number(text);
  return number <= MAX ? number : 0;
}

// toFixed first removes floating point noise, so 1.005 rounds up as expected.
const round = (value: number) => Math.round(Number(value.toFixed(6)));
export const toCents = (euros: number) => round(euros * 100);
export const percent = (value: unknown) => Math.min(parseNumber(value), 100);
const share = (cents: number, rate: number) => round((cents * rate) / 100);
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

export interface Totalled { items: Item[]; regime: Regime; discount: string; withholding: string }

export function computeTotals(quote: Totalled) {
  const flat = quote.regime === 'forfettario';
  const discountRate = percent(quote.discount);
  const lines = quote.items.map((item) =>
    round((parseNumber(item.quantity) * toCents(parseNumber(item.price)) * (100 - percent(item.discount))) / 100));
  const subtotal = sum(lines);

  const byRate = new Map<number, number>();
  quote.items.forEach((item, index) => {
    const rate = flat ? 0 : percent(item.vat);
    byRate.set(rate, (byRate.get(rate) || 0) + lines[index]);
  });
  const groups = [...byRate]
    .sort(([a], [b]) => b - a)
    .map(([rate, net]) => {
      const taxable = net - share(net, discountRate);
      return { rate, taxable, amount: share(taxable, rate) };
    });

  const taxable = sum(groups.map((group) => group.taxable));
  const vat = flat ? [] : groups;
  const vatTotal = sum(vat.map((group) => group.amount));
  const total = taxable + vatTotal;
  const withholding = flat ? 0 : share(taxable, percent(quote.withholding));

  return { lines, subtotal, discount: subtotal - taxable, taxable, vat, vatTotal, total, withholding, due: total - withholding };
}

export function formatMoney(cents: number): string {
  const absolute = Math.abs(Math.round(cents));
  const euros = String(Math.floor(absolute / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const rest = String(absolute % 100).padStart(2, '0');
  return `${cents < 0 ? '-' : ''}${euros},${rest}\u00a0€`;
}

export const quoteCount = (count: number) => `${count} ${count === 1 ? 'preventivo' : 'preventivi'}`;
export const formatDate = (iso: string) => iso.split('-').reverse().join('/');

// Quote numbers look like 2026/001 and restart every year.
export function nextNumber(numbers: string[], year: number): string {
  const used = numbers.map((number) => {
    const match = /^(\d{4})\/(\d+)$/.exec(number);
    return match && Number(match[1]) === year ? Number(match[2]) : 0;
  });
  return `${year}/${String(Math.max(0, ...used) + 1).padStart(3, '0')}`;
}

export function addDays(isoDate: string, days: number): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '';
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return '';
  date.setUTCDate(date.getUTCDate() + Math.min(Math.floor(days), 3650));
  return date.toISOString().slice(0, 10);
}
