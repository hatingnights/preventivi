// The electronic invoice (FatturaPA, format FPR12 for businesses and private people), as the
// Sistema di Interscambio wants it. Only the file is made here: sending it is up to the user.
import { computeTotals, parseNumber, percent, toCents } from './calc.ts';
import type { Party, Profile, Quote } from './types.ts';

const NAMESPACE = 'http://ivaservizi.agenziaentrate.gov.it/docs/xsd/fatture/v1.2';

export const PAYMENT_METHODS: Record<string, string> = { MP05: 'Bonifico', MP01: 'Contanti', MP02: 'Assegno', MP08: 'Carta di pagamento' };
export const ZERO_NATURES: Record<string, string> = { N4: 'Esente (art. 10)', 'N2.2': 'Non soggetta, altri casi', N1: 'Esclusa (art. 15)' };
const LEGAL_REFERENCES: Record<string, string> = {
  N4: 'Operazione esente IVA, art. 10', 'N2.2': 'Operazione non soggetta a IVA', N1: 'Operazione esclusa dalla base imponibile, art. 15',
};
const FLAT_REFERENCE = 'Art. 1, commi 54-89, Legge n. 190/2014';
const STAMP_THRESHOLD = 7747;

const clean = (value: string) => value.replace(/[\s.\-]/g, '').toUpperCase();
const countryOf = (party: Party) => clean(party.country) || 'IT';

// The format only takes Latin-1 characters, so the common others are spelled out.
export function latin(value: string, max: number): string {
  return value
    .replace(/[\u2018\u2019\u2032]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u20ac/g, 'EUR')
    .replace(/\s+/g, ' ')
    .replace(/[^\u0020-\u007e\u00a1-\u00ff ]/g, '')
    .replace(/ {2,}/g, ' ')
    .trim()
    .slice(0, max)
    .trim();
}

// The VAT number and tax code of a party, wherever they were typed.
function identity(party: Party) {
  const country = countryOf(party);
  let vat = clean(party.vatId);
  let tax = clean(party.taxCode);
  if (vat.startsWith(country)) vat = vat.slice(country.length);
  if (country === 'IT' && /^[A-Z0-9]{16}$/.test(vat)) {
    tax ||= vat;
    vat = '';
  }
  return { country, vat, tax };
}

const natureOf = (doc: Quote, rate: number) => (rate ? '' : doc.regime === 'forfettario' ? 'N2.2' : doc.zeroNature);

// The 2 euro stamp is due on invoices with more than 77,47 euro not subject to VAT.
export function needsStamp(doc: Quote): boolean {
  if (doc.kind !== 'fattura') return false;
  const totals = computeTotals(doc);
  const withoutVat = doc.regime === 'forfettario'
    ? totals.taxable
    : totals.vat.filter((group) => group.rate === 0).reduce((sum, group) => sum + group.taxable, 0);
  return withoutVat > STAMP_THRESHOLD;
}

const written = (doc: Quote) => doc.items
  .map((item, index) => ({ item, total: computeTotals(doc).lines[index] }))
  .filter(({ item }) => item.description.trim() || parseNumber(item.price));

// Everything that would get the file refused, in words the user can act on.
export function xmlProblems(doc: Quote, profile: Profile): string[] {
  const problems: string[] = [];
  const check = (ok: unknown, message: string) => { if (!ok) problems.push(message); };
  const from = identity(profile);
  const to = identity(doc.client);
  const place = (party: Party, whose: string) => {
    check(latin(party.address, 60) && latin(party.city, 60), `Indirizzo e comune ${whose}`);
    if (countryOf(party) === 'IT') check(/^\d{5}$/.test(clean(party.zip)), `CAP ${whose} (5 cifre)`);
    check(!party.province || /^[A-Z]{2}$/.test(clean(party.province)) || countryOf(party) !== 'IT', `Provincia ${whose}: due lettere`);
    check(/^[A-Z]{2}$/.test(countryOf(party)), `Nazione ${whose}: due lettere (IT, FR…)`);
  };

  check(latin(profile.name, 80), 'Il tuo nome o ragione sociale');
  check(/^\d{11}$/.test(from.vat), 'La tua partita IVA (11 cifre)');
  check(!from.tax || /^[A-Z0-9]{11,16}$/.test(from.tax), 'Il tuo codice fiscale non sembra valido');
  place(profile, 'della tua attività');

  check(latin(doc.client.name, 80), 'Nome del cliente');
  check(to.country !== 'IT' || /^\d{11}$/.test(to.vat) || /^[A-Z0-9]{11,16}$/.test(to.tax), 'Partita IVA o codice fiscale del cliente');
  place(doc.client, 'del cliente');
  check(!doc.client.sdiCode || /^[A-Z0-9]{7}$/.test(clean(doc.client.sdiCode)), 'Il codice destinatario ha 7 caratteri');

  check(/\d/.test(doc.number) && /^[\x20-\x7e]{1,20}$/.test(doc.number), 'Numero della fattura (al massimo 20 caratteri, con almeno una cifra)');
  check(/^\d{4}-\d{2}-\d{2}$/.test(doc.date), 'Data della fattura');
  const lines = written(doc);
  check(lines.length, 'Almeno una voce');
  check(lines.every(({ item }) => latin(item.description, 1000)), 'Una descrizione per ogni voce');
  check(doc.regime === 'forfettario' || lines.every(({ item }) => percent(item.vat)) || doc.zeroNature in ZERO_NATURES,
    'La natura delle voci con IVA 0%');
  const iban = clean(profile.iban);
  check(doc.paymentMethod !== 'MP05' || !iban || /^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban), 'L’IBAN non sembra valido');
  return problems;
}

const escape = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// An element, left out when it has no content.
const tag = (name: string, content: string | false) => (content ? `<${name}>${content}</${name}>` : '');
const text = (name: string, value: string, max = 200) => tag(name, escape(latin(value, max)));
const money = (cents: number) => (cents / 100).toFixed(2);
const decimals = (value: number) => value.toFixed(Math.min(8, Math.max(2, String(value).split('.')[1]?.length ?? 0)));

function partyId(country: string, code: string) {
  return tag('IdFiscaleIVA', code && tag('IdPaese', country) + tag('IdCodice', escape(code)));
}

function address(party: Party) {
  const country = countryOf(party);
  const zip = clean(party.zip);
  return tag('Sede',
    text('Indirizzo', party.address, 60)
    + tag('CAP', /^\d{5}$/.test(zip) ? zip : '00000')
    + text('Comune', party.city, 60)
    + tag('Provincia', country === 'IT' && clean(party.province))
    + tag('Nazione', country));
}

export const xmlFileName = (profile: Profile, progressive: string) => {
  const from = identity(profile);
  return `IT${from.tax || from.vat}_${progressive}.xml`;
};

export function invoiceXml(doc: Quote, profile: Profile, progressive: string): string {
  const flat = doc.regime === 'forfettario';
  const totals = computeTotals(doc);
  const from = identity(profile);
  const to = identity(doc.client);
  const withholding = flat ? 0 : percent(doc.withholding);
  const lines = written(doc);
  const code = to.country !== 'IT' ? 'XXXXXXX' : clean(doc.client.sdiCode) || '0000000';

  const detail = (description: string, quantity: string, unit: number, total: number, rate: number, discount = 0) => ({
    description, quantity, unit, total, rate, discount,
  });
  const details = lines.map(({ item, total }) => detail(
    item.description, decimals(parseNumber(item.quantity)), toCents(parseNumber(item.price)), total,
    flat ? 0 : percent(item.vat), percent(item.discount)));

  // The overall discount becomes one negative line for each VAT rate, so the totals add up.
  for (const group of totals.vat.length ? totals.vat : [{ rate: 0, taxable: totals.taxable }]) {
    const gross = details.filter((line) => line.rate === group.rate).reduce((sum, line) => sum + line.total, 0);
    const off = gross - group.taxable;
    if (off > 0) details.push(detail(`Sconto ${percent(doc.discount)}%`, '1.00', -off, -off, group.rate));
  }

  const lineXml = details.map((line, index) => tag('DettaglioLinee',
    tag('NumeroLinea', String(index + 1))
    + text('Descrizione', line.description, 1000)
    + tag('Quantita', line.quantity)
    + tag('PrezzoUnitario', money(line.unit))
    + tag('ScontoMaggiorazione', line.discount > 0 && tag('Tipo', 'SC') + tag('Percentuale', line.discount.toFixed(2)))
    + tag('PrezzoTotale', money(line.total))
    + tag('AliquotaIVA', line.rate.toFixed(2))
    + tag('Ritenuta', withholding > 0 && 'SI')
    + tag('Natura', natureOf(doc, line.rate)))).join('');

  const groups = flat ? [{ rate: 0, taxable: totals.taxable, amount: 0 }] : totals.vat;
  const summaryXml = groups.map((group) => {
    const nature = natureOf(doc, group.rate);
    return tag('DatiRiepilogo',
      tag('AliquotaIVA', group.rate.toFixed(2))
      + tag('Natura', nature)
      + tag('ImponibileImporto', money(group.taxable))
      + tag('Imposta', money(group.amount))
      + tag('EsigibilitaIVA', !nature && 'I')
      + tag('RiferimentoNormativo', nature && (flat ? FLAT_REFERENCE : LEGAL_REFERENCES[nature])));
  }).join('');

  // Each "Causale" holds 200 characters: longer texts are split over several.
  const reasons = [doc.subject, doc.notes].flatMap((value) => latin(value, 1000).match(/.{1,200}/g) ?? []);
  const iban = clean(profile.iban);

  return '<?xml version="1.0" encoding="UTF-8"?>\n'
    + `<p:FatturaElettronica versione="FPR12" xmlns:p="${NAMESPACE}">`
    + tag('FatturaElettronicaHeader',
      tag('DatiTrasmissione',
        tag('IdTrasmittente', tag('IdPaese', 'IT') + tag('IdCodice', from.tax || from.vat))
        + tag('ProgressivoInvio', progressive)
        + tag('FormatoTrasmissione', 'FPR12')
        + tag('CodiceDestinatario', code)
        + tag('PECDestinatario', code === '0000000' && escape(doc.client.pec.trim())))
      + tag('CedentePrestatore',
        tag('DatiAnagrafici',
          partyId(from.country, from.vat)
          + tag('CodiceFiscale', from.tax)
          + tag('Anagrafica', text('Denominazione', profile.name, 80))
          + tag('RegimeFiscale', flat ? 'RF19' : 'RF01'))
        + address(profile))
      + tag('CessionarioCommittente',
        tag('DatiAnagrafici',
          partyId(to.country, to.vat)
          + tag('CodiceFiscale', to.tax)
          + tag('Anagrafica', text('Denominazione', doc.client.name, 80)))
        + address(doc.client)))
    + tag('FatturaElettronicaBody',
      tag('DatiGenerali', tag('DatiGeneraliDocumento',
        tag('TipoDocumento', 'TD01')
        + tag('Divisa', 'EUR')
        + tag('Data', doc.date)
        + tag('Numero', escape(doc.number.trim()))
        // A sender whose tax code has 16 characters is a person (RT01), otherwise a company.
        + tag('DatiRitenuta', totals.withholding > 0 && tag('TipoRitenuta', from.tax.length === 16 ? 'RT01' : 'RT02')
          + tag('ImportoRitenuta', money(totals.withholding))
          + tag('AliquotaRitenuta', withholding.toFixed(2))
          + tag('CausalePagamento', 'A'))
        + tag('DatiBollo', needsStamp(doc) && tag('BolloVirtuale', 'SI') + tag('ImportoBollo', '2.00'))
        + tag('ImportoTotaleDocumento', money(totals.total))
        + reasons.map((reason) => tag('Causale', escape(reason))).join('')))
      + tag('DatiBeniServizi', lineXml + summaryXml)
      + tag('DatiPagamento',
        tag('CondizioniPagamento', 'TP02')
        + tag('DettaglioPagamento',
          tag('ModalitaPagamento', doc.paymentMethod in PAYMENT_METHODS ? doc.paymentMethod : 'MP05')
          + tag('DataScadenzaPagamento', doc.dueDate)
          + tag('ImportoPagamento', money(totals.due))
          + tag('IBAN', doc.paymentMethod === 'MP05' && iban))))
    + '</p:FatturaElettronica>\n';
}
