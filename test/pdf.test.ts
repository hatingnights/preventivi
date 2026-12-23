import test from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { renderToBuffer } from '@react-pdf/renderer';
import { emptyParty, emptyState, newQuote } from '../lib/data.ts';
import { describeQuote } from '../lib/doc.ts';
import { quotePdf } from '../lib/pdf.ts';
import type { Template } from '../lib/types.ts';

const items = Array.from({ length: 45 }, (_, i) => ({
  id: String(i), description: `Voce numero ${i + 1} con una descrizione abbastanza lunga da andare a capo nel foglio`,
  quantity: '2', price: '45,50', vat: i % 3 ? '22' : '10', discount: i % 5 ? '' : '10',
}));
const profile = { ...emptyState().profile, name: 'Studio Prova', address: 'Via di Esempio 1\n00100 Roma', iban: 'IT00X0000000000000000000000' };
const sample = (template: Template, count: number) => describeQuote({
  ...newQuote(emptyState(), '2026-12-23'), template, items: items.slice(0, count), subject: 'Prova',
  client: { ...emptyParty(), name: 'Cliente di prova', address: 'Piazza Finta 2' },
  discount: '5', withholding: '20', payment: '50% alla conferma', notes: 'Nota finale.',
}, profile);
// "/Type /Page" exactly: "/Pages" and "/Pagination" are other things.
const pages = (pdf: Buffer) => (pdf.toString('latin1').match(/\/Type\s*\/Page(?![A-Za-z])/g) || []).length;

for (const template of ['moderno', 'classico', 'minimo'] as const) {
  test(`the ${template} style renders a one page PDF`, async () => {
    const pdf = await renderToBuffer(quotePdf(sample(template, 3)));
    if (process.env.PDF_OUT) writeFileSync(`${process.env.PDF_OUT}/${template}.pdf`, pdf);
    assert.equal(pdf.subarray(0, 4).toString(), '%PDF');
    assert.equal(pages(pdf), 1);
  });
}

test('an invoice renders a one page PDF', async () => {
  const invoice = describeQuote({ ...newQuote(emptyState(), '2026-12-23', 'fattura'), items: items.slice(0, 3), regime: 'forfettario' }, profile);
  const pdf = await renderToBuffer(quotePdf(invoice));
  if (process.env.PDF_OUT) writeFileSync(`${process.env.PDF_OUT}/fattura.pdf`, pdf);
  assert.equal(pages(pdf), 1);
});

test('a long quote flows onto more pages', async () => {
  const pdf = await renderToBuffer(quotePdf(sample('moderno', 45)));
  if (process.env.PDF_OUT) writeFileSync(`${process.env.PDF_OUT}/lungo.pdf`, pdf);
  assert.ok(pages(pdf) >= 2 && pages(pdf) <= 4, `pages: ${pages(pdf)}`);
});
