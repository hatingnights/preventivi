import test from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { emptyParty, emptyState, newQuote } from '../lib/data.ts';
import type { Item, Party, Profile, Quote } from '../lib/types.ts';
import { invoiceXml, latin, needsStamp, xmlFileName, xmlProblems } from '../lib/xml.ts';

const profile: Profile = {
  ...emptyState().profile, name: 'Studio Esempio', address: 'Via dei Tigli 12', zip: '20100', city: 'Milano', province: 'mi',
  vatId: 'IT 01234567890', taxCode: 'rssmra80a01f205x', iban: 'IT60 X054 2811 1010 0000 0123 456',
};
const company: Party = {
  ...emptyParty(), name: 'Bar Centrale Srl', address: 'Piazza Duomo 3', zip: '26900', city: 'Lodi', province: 'LO',
  vatId: '09876543210', sdiCode: 'abc1234',
};
const person: Party = { ...company, name: 'Mario Rossi', vatId: '', taxCode: 'VRDGPP70A01H501Z', sdiCode: '' };
const line = (description: string, quantity: string, price: string, vat = '22', discount = ''): Item =>
  ({ id: description + price, description, quantity, price, vat, discount });
const invoice = (items: Item[], extra: Partial<Quote> = {}): Quote =>
  ({ ...newQuote(emptyState(), '2026-12-23', 'fattura'), client: company, items, ...extra });
const tags = (xml: string, name: string) => [...xml.matchAll(new RegExp(`<${name}>([^<]*)</${name}>`, 'g'))].map((m) => m[1]);
// Writes the sample out, so it can be checked against the official schema.
const build = (name: string, doc: Quote, from: Profile = profile) => {
  assert.deepEqual(xmlProblems(doc, from), []);
  const xml = invoiceXml(doc, from, 'AB12C');
  if (process.env.XML_OUT) writeFileSync(`${process.env.XML_OUT}/${name}.xml`, xml);
  return xml;
};

test('an ordinary invoice carries parties, lines, totals and payment', () => {
  const xml = build('ordinaria', invoice([line('Grafica', '1', '600'), line('Formazione', '3', '45')], { subject: 'Sito web', dueDate: '2027-01-22' }));
  assert.match(xml, /<p:FatturaElettronica versione="FPR12"/);
  assert.deepEqual(tags(xml, 'TipoDocumento'), ['TD01']);
  assert.deepEqual(tags(xml, 'RegimeFiscale'), ['RF01']);
  assert.deepEqual(tags(xml, 'CodiceDestinatario'), ['ABC1234']);
  assert.deepEqual(tags(xml, 'IdCodice'), ['RSSMRA80A01F205X', '01234567890', '09876543210']);
  assert.deepEqual(tags(xml, 'Provincia'), ['MI', 'LO']);
  assert.deepEqual(tags(xml, 'PrezzoTotale'), ['600.00', '135.00']);
  assert.deepEqual(tags(xml, 'ImponibileImporto'), ['735.00']);
  assert.deepEqual(tags(xml, 'Imposta'), ['161.70']);
  assert.deepEqual(tags(xml, 'ImportoTotaleDocumento'), ['896.70']);
  assert.deepEqual(tags(xml, 'ImportoPagamento'), ['896.70']);
  assert.deepEqual(tags(xml, 'DataScadenzaPagamento'), ['2027-01-22']);
  assert.deepEqual(tags(xml, 'ModalitaPagamento'), ['MP05']);
  assert.deepEqual(tags(xml, 'IBAN'), ['IT60X0542811101000000123456']);
  assert.deepEqual(tags(xml, 'Causale'), ['Sito web']);
  assert.deepEqual(tags(xml, 'BolloVirtuale'), []);
});

test('discounts and withholding stay consistent line by line', () => {
  const xml = build('sconti-ritenuta', invoice([line('A', '2', '100', '22', '10'), line('B', '1', '50', '10')], { discount: '10', withholding: '20' }));
  assert.deepEqual(tags(xml, 'PrezzoTotale'), ['180.00', '50.00', '-18.00', '-5.00']);
  assert.deepEqual(tags(xml, 'Percentuale'), ['10.00']);
  assert.deepEqual(tags(xml, 'ImponibileImporto'), ['162.00', '45.00']);
  assert.deepEqual(tags(xml, 'Ritenuta'), ['SI', 'SI', 'SI', 'SI']);
  assert.deepEqual(tags(xml, 'TipoRitenuta'), ['RT01']);
  assert.deepEqual(tags(xml, 'CausalePagamento'), ['A']);
  assert.deepEqual(tags(xml, 'ImportoRitenuta'), ['41.40']);
  assert.deepEqual(tags(xml, 'ImportoPagamento'), ['205.74']);
});

test('the flat-rate regime declares its nature and the stamp, without withholding', () => {
  const doc = invoice([line('Consulenza', '1,5', '100')], { regime: 'forfettario', withholding: '20' });
  const xml = build('forfettaria', doc);
  assert.deepEqual(tags(xml, 'RegimeFiscale'), ['RF19']);
  assert.deepEqual(tags(xml, 'Quantita'), ['1.50']);
  assert.deepEqual(tags(xml, 'Natura'), ['N2.2', 'N2.2']);
  assert.deepEqual(tags(xml, 'AliquotaIVA'), ['0.00', '0.00']);
  assert.deepEqual(tags(xml, 'BolloVirtuale'), ['SI']);
  assert.deepEqual(tags(xml, 'ImportoBollo'), ['2.00']);
  assert.deepEqual(tags(xml, 'ImportoRitenuta'), []);
  assert.equal(needsStamp(doc), true);
  assert.equal(needsStamp({ ...doc, items: [line('Poco', '1', '77,47')] }), false);
});

test('a private client without a code gets 0000000, with the PEC if there is one', () => {
  const xml = build('privato', invoice([line('Lavoro', '1', '10')], { client: { ...person, pec: 'mario@pec.example.it' } }));
  assert.deepEqual(tags(xml, 'CodiceDestinatario'), ['0000000']);
  assert.deepEqual(tags(xml, 'PECDestinatario'), ['mario@pec.example.it']);
  assert.deepEqual(tags(xml, 'CodiceFiscale'), ['RSSMRA80A01F205X', 'VRDGPP70A01H501Z']);
  assert.equal(tags(xml, 'IdCodice').length, 2);
});

test('a tax code typed in the VAT box is understood', () => {
  const xml = build('cf-nel-campo-iva', invoice([line('Lavoro', '1', '10')], { client: { ...person, vatId: person.taxCode, taxCode: '' } }));
  assert.deepEqual(tags(xml, 'CodiceFiscale'), ['RSSMRA80A01F205X', 'VRDGPP70A01H501Z']);
});

test('a foreign client gets XXXXXXX and its country', () => {
  const abroad = { ...company, country: 'fr', vatId: 'FR12345678901', sdiCode: '', zip: '75001 X', city: 'Paris', province: '' };
  const xml = build('estero', invoice([line('Lavoro', '1', '10', '0')], { client: abroad, zeroNature: 'N2.2' }));
  assert.deepEqual(tags(xml, 'CodiceDestinatario'), ['XXXXXXX']);
  assert.deepEqual(tags(xml, 'Nazione'), ['IT', 'FR']);
  assert.deepEqual(tags(xml, 'CAP'), ['20100', '00000']);
  assert.deepEqual(tags(xml, 'IdPaese'), ['IT', 'IT', 'FR']);
});

test('what is missing is listed in plain words', () => {
  const problems = xmlProblems(invoice([line('', '1', '10', '0')], { client: emptyParty(), number: '' }), emptyState().profile).join('\n');
  for (const wanted of [/tua partita IVA/, /cliente/, /descrizione/, /natura/i, /numero/i]) assert.match(problems, wanted);
});

test('characters the format refuses are replaced', () => {
  assert.equal(latin('L’“offerta” – 10€ … 😀 città', 100), "L'\"offerta\" - 10EUR ... città");
  assert.equal(latin('abcdef', 3), 'abc');
  const xml = build('caratteri', invoice([line('A & B <srl> — “x”', '1', '10')], { notes: 'Riga uno\nriga due' }));
  assert.match(xml, /<Descrizione>A &amp; B &lt;srl&gt; - &quot;x&quot;<\/Descrizione>/);
  assert.deepEqual(tags(xml, 'Causale'), ['Riga uno riga due']);
});

test('the file name carries the sender and the progressive', () => {
  assert.equal(xmlFileName(profile, 'AB12C'), 'ITRSSMRA80A01F205X_AB12C.xml');
});
