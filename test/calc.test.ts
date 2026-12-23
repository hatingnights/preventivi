import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, computeTotals, formatDate, formatMoney, nextNumber, parseNumber, quoteCount } from '../lib/calc.ts';
import type { Item, Quote } from '../lib/types.ts';

const line = (quantity: string, price: string, vat = '22', discount = ''): Item =>
  ({ id: 'i', description: 'x', quantity, price, vat, discount });
const quote = (items: Item[], extra: Partial<Quote> = {}) =>
  ({ items, regime: 'ordinario' as const, discount: '', withholding: '', ...extra });

test('parseNumber reads Italian and plain formats', () => {
  assert.equal(parseNumber('12,50'), 12.5);
  assert.equal(parseNumber('1.234,56'), 1234.56);
  assert.equal(parseNumber('1.500'), 1500);
  assert.equal(parseNumber('1.5'), 1.5);
  assert.equal(parseNumber('0.125'), 0.125);
  assert.equal(parseNumber(' € 1 200 '), 1200);
});

test('parseNumber gives 0 for empty, invalid or negative input', () => {
  for (const value of ['', 'abc', '-5', '1,2,3', undefined, null]) assert.equal(parseNumber(value), 0, String(value));
});

test('money and dates are written the Italian way', () => {
  assert.equal(formatMoney(123456), '1.234,56\u00a0€');
  assert.equal(formatMoney(-2050), '-20,50\u00a0€');
  assert.equal(formatDate('2026-12-23'), '23/12/2026');
  assert.equal(formatDate(''), '');
  assert.deepEqual([quoteCount(0), quoteCount(1), quoteCount(2)], ['0 preventivi', '1 preventivo', '2 preventivi']);
});

test('totals spread the overall discount inside each VAT rate', () => {
  const totals = computeTotals(quote([line('1', '100', '22'), line('1', '50', '10')], { discount: '10' }));
  assert.equal(totals.subtotal, 15000);
  assert.equal(totals.discount, 1500);
  assert.deepEqual(totals.vat, [{ rate: 22, taxable: 9000, amount: 1980 }, { rate: 10, taxable: 4500, amount: 450 }]);
  assert.equal(totals.total, 15930);
});

test('line discount and unit price rounding', () => {
  assert.deepEqual(computeTotals(quote([line('2', '100', '22', '10')])).lines, [18000]);
  assert.deepEqual(computeTotals(quote([line('1', '1,005'), line('3', '0,335')])).lines, [101, 102]);
});

test('withholding applies to the taxable amount, never in the flat-rate regime', () => {
  const ordinary = computeTotals(quote([line('1', '1000')], { withholding: '20' }));
  assert.equal(ordinary.due, 102000);
  const flat = computeTotals(quote([line('1', '1000')], { regime: 'forfettario', withholding: '20' }));
  assert.deepEqual([flat.vatTotal, flat.withholding, flat.due], [0, 0, 100000]);
});

test('numbers and validity dates', () => {
  assert.equal(nextNumber(['2026/001', '2026/007', '2025/050', 'bozza'], 2026), '2026/008');
  assert.equal(addDays('2026-12-23', 30), '2027-01-22');
  assert.equal(addDays('', 30), '');
});
