// What a quote says, ready to be drawn. The sheet on screen and the PDF both read this,
// so the two always show the same lines and figures.
import { addDays, computeTotals, formatDate, formatMoney, parseNumber, percent, toCents } from './calc.ts';
import type { Party, Profile, Quote } from './types.ts';
import { needsStamp, PAYMENT_METHODS } from './xml.ts';

export const LEGAL_FLAT = 'Operazione in franchigia da IVA ai sensi dell’art. 1, commi 54-89, Legge n. 190/2014. '
  + 'Compenso non soggetto a ritenuta d’acconto ai sensi dell’art. 1, comma 67, della stessa legge.';

const rate = (value: unknown) => percent(value).toLocaleString('it-IT');
const contactLines = (party: Party) => [
  party.address,
  [party.zip, party.city, party.province && `(${party.province.toUpperCase()})`].filter(Boolean).join(' '),
  party.country && party.country.toUpperCase() !== 'IT' ? party.country.toUpperCase() : '',
  party.vatId && `P.IVA / C.F. ${party.vatId}`,
  party.taxCode && `C.F. ${party.taxCode.toUpperCase()}`,
  [party.email, party.phone].filter(Boolean).join(' · '),
].filter(Boolean);

export function totalRows(quote: Quote) {
  const totals = computeTotals(quote);
  const flat = quote.regime === 'forfettario';
  const rows: { label: string; value: string; strong: boolean }[] = [];
  const add = (label: string, cents: number) => rows.push({ label, value: formatMoney(cents), strong: false });

  if (totals.discount) {
    add('Subtotale', totals.subtotal);
    add(`Sconto ${rate(quote.discount)}%`, -totals.discount);
  }
  if (!flat) {
    add('Imponibile', totals.taxable);
    for (const group of totals.vat) add(`IVA ${group.rate}% su ${formatMoney(group.taxable)}`, group.amount);
  }
  add('Totale', totals.total);
  if (totals.withholding) {
    add(`Ritenuta d’acconto ${rate(quote.withholding)}%`, -totals.withholding);
    add('Netto a pagare', totals.due);
  }
  rows[rows.length - 1].strong = true;
  return rows;
}

export function describeQuote(quote: Quote, profile: Profile) {
  const totals = computeTotals(quote);
  const days = parseNumber(quote.validDays);
  const rows = quote.items.flatMap((item, index) => {
    if (!item.description.trim() && !parseNumber(item.price)) return [];
    return [{
      id: item.id,
      description: item.description,
      quantity: parseNumber(item.quantity).toLocaleString('it-IT'),
      price: formatMoney(toCents(parseNumber(item.price))),
      discount: percent(item.discount) ? `${rate(item.discount)}%` : '',
      vat: `${item.vat}%`,
      amount: formatMoney(totals.lines[index]),
    }];
  });

  const invoice = quote.kind === 'fattura';
  const notices = invoice ? [
    needsStamp(quote) ? 'Imposta di bollo di 2,00 € assolta in modo virtuale.' : '',
    'Copia di cortesia: la fattura valida ai fini fiscali è il file XML trasmesso al Sistema di Interscambio.',
  ].filter(Boolean) : [];

  return {
    title: invoice ? 'Fattura' : 'Preventivo',
    number: quote.number,
    date: formatDate(quote.date),
    validUntil: !invoice && days ? formatDate(addDays(quote.date, days)) : '',
    dueDate: invoice ? formatDate(quote.dueDate) : '',
    paymentMethod: invoice ? PAYMENT_METHODS[quote.paymentMethod] ?? '' : '',
    notices,
    signature: !invoice,
    logo: profile.logo,
    fromName: profile.name,
    from: contactLines(profile),
    toName: quote.client.name,
    to: contactLines(quote.client),
    subject: quote.subject,
    showDiscount: quote.items.some((item) => percent(item.discount) > 0),
    showVat: quote.regime !== 'forfettario',
    rows,
    totals: totalRows(quote),
    legal: quote.regime === 'forfettario' ? LEGAL_FLAT : '',
    payment: quote.payment,
    iban: profile.iban,
    notes: quote.notes,
    template: quote.template,
    color: quote.color,
  };
}

export type QuoteDocument = ReturnType<typeof describeQuote>;
