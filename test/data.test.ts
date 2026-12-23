import test from 'node:test';
import assert from 'node:assert/strict';
import {
  duplicateQuote, emptyState, hasContent, invoiceFromQuote, makeBackup, mergeStates, newQuote, normalizeState, parseBackup,
  removeById, stats, suggest, upsert,
} from '../lib/data.ts';
import type { Quote, State } from '../lib/types.ts';

const PNG = 'data:image/png;base64,iVBORw0KGgo=';
const TODAY = '2026-12-23';
const priced = (quote: Quote, price: string, extra: Partial<Quote> = {}): Quote =>
  ({ ...quote, items: [{ ...quote.items[0], description: 'Lavoro', price }], ...extra });
const withQuotes = (...quotes: Quote[]): State => ({ ...emptyState(), quotes });

test('a first quote is a draft with today, number 001 and one empty line', () => {
  const quote = newQuote(emptyState(), TODAY);
  assert.equal(quote.number, '2026/001');
  assert.equal(quote.date, TODAY);
  assert.equal(quote.status, 'bozza');
  assert.equal(quote.template, 'moderno');
  assert.equal(quote.color, '#f97316');
  assert.equal(quote.items.length, 1);
  assert.equal(quote.validDays, '30');
});

test('a new quote continues the numbering and keeps the habits of the latest one', () => {
  const old = { ...newQuote(emptyState(), TODAY), number: '2026/004', regime: 'forfettario' as const, payment: 'Saldo a 30 giorni', template: 'classico' as const, color: '#2563eb', updatedAt: 5 };
  const next = newQuote(withQuotes(old), TODAY);
  assert.equal(next.number, '2026/005');
  assert.deepEqual([next.regime, next.payment, next.template, next.color], ['forfettario', 'Saldo a 30 giorni', 'classico', '#2563eb']);
});

test('unreadable data becomes safe data', () => {
  const state = normalizeState({ quotes: [{ status: 'x', color: 'red;', template: 7, items: 'no', hacked: 1 }], clients: 'x', profile: { logo: 'javascript:alert(1)' } });
  assert.equal(state.quotes[0].status, 'bozza');
  assert.equal(state.quotes[0].color, '#f97316');
  assert.equal(state.quotes[0].template, 'moderno');
  assert.equal(state.quotes[0].items.length, 1);
  assert.equal('hacked' in state.quotes[0], false);
  assert.deepEqual(state.clients, []);
  assert.equal(state.profile.logo, '');
});

test('the logo must be a PNG or JPEG stored inside the data', () => {
  assert.equal(normalizeState({ profile: { logo: PNG } }).profile.logo, PNG);
  for (const logo of ['data:image/svg+xml;base64,PHN2Zz4=', 'data:image/webp;base64,AAAA', 'https://example.com/a.png']) {
    assert.equal(normalizeState({ profile: { logo } }).profile.logo, '', logo);
  }
});

test('records are saved and removed by id', () => {
  const list = upsert(upsert([], { id: 'a', v: 1 }), { id: 'b', v: 2 });
  assert.deepEqual(upsert(list, { id: 'a', v: 3 }), [{ id: 'a', v: 3 }, { id: 'b', v: 2 }]);
  assert.deepEqual(removeById(list, 'a'), [{ id: 'b', v: 2 }]);
});

test('a duplicate is a new draft with its own number and line ids', () => {
  const original = priced(newQuote(emptyState(), '2026-11-01'), '100', { status: 'accettato' });
  const copy = duplicateQuote(withQuotes(original), original, TODAY);
  assert.notEqual(copy.id, original.id);
  assert.notEqual(copy.items[0].id, original.items[0].id);
  assert.deepEqual([copy.number, copy.date, copy.status, copy.items[0].price], ['2026/002', TODAY, 'bozza', '100']);
  assert.equal(original.status, 'accettato');
});

test('an untouched quote has no content', () => {
  const quote = newQuote(emptyState(), TODAY);
  assert.equal(hasContent(quote), false);
  assert.equal(hasContent({ ...quote, subject: 'Sito' }), true);
  assert.equal(hasContent(priced(quote, '5')), true);
});

test('a backup can be read back, and a version 1 backup still opens', () => {
  const state = normalizeState({ profile: { name: 'Studio', logo: PNG }, clients: [{ id: 'c', name: 'Bar' }], quotes: [{ id: 'q', number: '2026/001' }] });
  assert.deepEqual(parseBackup(makeBackup(state)), state);
  const old = parseBackup(JSON.stringify({ app: 'preventivi', version: 1, profile: { name: 'Vecchio' }, quotes: [{ id: 'z', number: '2025/003' }] }));
  assert.deepEqual([old.profile.name, old.quotes[0].number, old.quotes[0].status], ['Vecchio', '2025/003', 'bozza']);
});

test('a file that is not a backup is refused', () => {
  for (const source of ['no', 'null', '{"quotes":[]}']) assert.throws(() => parseBackup(source), /non è un backup/);
});

test('importing adds and updates, without emptying the profile', () => {
  const mine = normalizeState({ profile: { name: 'Io' }, quotes: [{ id: 'a', subject: 'mio' }, { id: 'b', subject: 'resta' }] });
  const theirs = normalizeState({ quotes: [{ id: 'a', subject: 'importato' }], services: [{ id: 's', description: 'Ora' }] });
  const merged = mergeStates(mine, theirs);
  assert.deepEqual(merged.quotes.map((quote) => quote.subject), ['importato', 'resta']);
  assert.equal(merged.services.length, 1);
  assert.equal(merged.profile.name, 'Io');
});

test('figures for the dashboard', () => {
  const base = newQuote(emptyState(), TODAY);
  const make = (price: string, status: Quote['status']) => priced({ ...base, id: status + price }, price, { status });
  const figures = stats([make('100', 'accettato'), make('200', 'accettato'), make('50', 'inviato'), make('10', 'rifiutato'), make('1', 'bozza')], TODAY);
  assert.deepEqual(figures, { accepted: 36600, pending: 6100, drafts: 1, rate: 67, paid: 0, toCollect: 0, overdue: 0 });
  assert.equal(stats([], TODAY).rate, null);
});

test('suggestions match part of a name, whatever the case', () => {
  const clients = [{ id: '1', name: 'Bar Centrale' }, { id: '2', name: 'Studio Verdi' }];
  assert.deepEqual(suggest(clients, 'cent', (c) => c.name).map((c) => c.id), ['1']);
  assert.deepEqual(suggest(clients, 'Studio Verdi', (c) => c.name), []);
  assert.deepEqual(suggest(clients, '  ', (c) => c.name), []);
});

test('invoices have their own numbering and are due in 30 days', () => {
  const state = withQuotes({ ...newQuote(emptyState(), TODAY), number: '2026/009' });
  const invoice = newQuote(state, TODAY, 'fattura');
  assert.deepEqual([invoice.kind, invoice.number, invoice.status, invoice.dueDate, invoice.paymentMethod], ['fattura', '2026/001', 'bozza', '2027-01-22', 'MP05']);
});

test('a quote becomes an invoice with the same lines', () => {
  const quote = priced(newQuote(emptyState(), '2026-11-01'), '100', { status: 'inviato', subject: 'Sito' });
  const invoice = invoiceFromQuote(withQuotes(quote), quote, TODAY);
  assert.notEqual(invoice.id, quote.id);
  assert.deepEqual([invoice.kind, invoice.number, invoice.date, invoice.status, invoice.subject, invoice.items[0].price], ['fattura', '2026/001', TODAY, 'bozza', 'Sito', '100']);
  assert.equal(quote.kind, 'preventivo');
});

test('each kind of document has its own statuses', () => {
  const state = normalizeState({ quotes: [{ kind: 'fattura', status: 'accettato' }, { kind: 'preventivo', status: 'pagato' }, { kind: 'fattura', status: 'pagato' }] });
  assert.deepEqual(state.quotes.map((doc) => doc.status), ['bozza', 'bozza', 'pagato']);
});

test('figures for invoices: collected, to collect and overdue', () => {
  const base = newQuote(emptyState(), TODAY, 'fattura');
  const make = (price: string, status: Quote['status'], dueDate: string) => priced({ ...base, id: status + price, dueDate }, price, { status });
  const figures = stats([make('100', 'pagato', '2026-01-01'), make('200', 'inviato', '2026-12-01'), make('50', 'inviato', '2027-03-01'), make('1', 'bozza', '2026-01-01')], TODAY);
  assert.deepEqual([figures.paid, figures.toCollect, figures.overdue, figures.accepted], [12200, 30500, 1, 0]);
});
