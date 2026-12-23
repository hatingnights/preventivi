import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyState, newQuote } from '../lib/data.ts';
import { describeQuote } from '../lib/doc.ts';
import type { Quote } from '../lib/types.ts';

const base = newQuote(emptyState(), '2026-12-23');
const profile = { ...emptyState().profile, name: 'Studio', vatId: '123' };
const items = [
  { id: '1', description: 'Grafica', quantity: '2', price: '50', vat: '22', discount: '' },
  { id: '2', description: '', quantity: '1', price: '', vat: '22', discount: '' },
];
const quote: Quote = { ...base, items, discount: '10', withholding: '20' };

test('the document lists only filled lines, with the columns it needs', () => {
  const doc = describeQuote(quote, profile);
  assert.equal(doc.rows.length, 1);
  assert.equal(doc.rows[0].amount, '100,00\u00a0€');
  assert.equal(doc.showDiscount, false);
  assert.equal(doc.showVat, true);
  assert.equal(doc.date, '23/12/2026');
  assert.equal(doc.validUntil, '22/01/2027');
  assert.ok(doc.from.includes('P.IVA / C.F. 123'));
});

test('totals are listed in reading order, the amount due last', () => {
  assert.deepEqual(describeQuote(quote, profile).totals.map((row) => row.label), [
    'Subtotale', 'Sconto 10%', 'Imponibile', 'IVA 22% su 90,00\u00a0€', 'Totale', 'Ritenuta d’acconto 20%', 'Netto a pagare',
  ]);
});

test('the flat-rate regime has one total and its legal note', () => {
  const doc = describeQuote({ ...quote, regime: 'forfettario', discount: '' }, profile);
  assert.equal(doc.showVat, false);
  assert.deepEqual(doc.totals.map((row) => row.label), ['Totale']);
  assert.match(doc.legal, /190\/2014/);
});

test('an invoice shows its due date, how to pay and that the PDF is a courtesy copy', () => {
  const invoice = describeQuote({ ...quote, kind: 'fattura', dueDate: '2027-01-22', regime: 'forfettario', discount: '' }, profile);
  assert.equal(invoice.title, 'Fattura');
  assert.equal(invoice.dueDate, '22/01/2027');
  assert.equal(invoice.validUntil, '');
  assert.equal(invoice.paymentMethod, 'Bonifico');
  assert.match(invoice.notices.join(' '), /bollo/);
  assert.match(invoice.notices.join(' '), /XML/);
  assert.equal(describeQuote(quote, profile).title, 'Preventivo');
  assert.deepEqual(describeQuote(quote, profile).notices, []);
});

test('addresses are written with postcode, town and province', () => {
  const full = { ...profile, address: 'Via Roma 1', zip: '20100', city: 'Milano', province: 'mi', taxCode: 'abc' };
  assert.deepEqual(describeQuote(quote, full).from, ['Via Roma 1', '20100 Milano (MI)', 'P.IVA / C.F. 123', 'C.F. ABC']);
});
