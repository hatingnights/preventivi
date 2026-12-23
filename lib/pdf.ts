// The PDF, built with react-pdf. Written without JSX so the tests can run it directly.
import { createElement as h } from 'react';
import { Document, Image, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import type { QuoteDocument } from './doc.ts';
import type { Template } from './types.ts';

function styleFor(template: Template, color: string) {
  const serif = template === 'classico';
  const regular = serif ? 'Times-Roman' : 'Helvetica';
  const bold = serif ? 'Times-Bold' : 'Helvetica-Bold';
  const accent = template === 'minimo' ? '#18181b' : color;

  return StyleSheet.create({
    page: { paddingTop: 44, paddingBottom: 56, paddingHorizontal: 44, fontFamily: regular, fontSize: serif ? 10.5 : 9.5, color: '#18181b', lineHeight: 1.4 },
    band: { position: 'absolute', top: 0, left: 0, right: 0, height: template === 'moderno' ? 12 : 0, backgroundColor: color },
    head: { flexDirection: serif ? 'column' : 'row', justifyContent: 'space-between', alignItems: serif ? 'center' : 'flex-start', gap: 14, paddingBottom: 16, borderBottomWidth: serif ? 1 : template === 'moderno' ? 0 : 0.5, borderBottomColor: serif ? accent : '#d4d4d8' },
    sender: { maxWidth: serif ? 420 : 260, alignItems: serif ? 'center' : 'flex-start', textAlign: serif ? 'center' : 'left' },
    logo: { maxWidth: 170, maxHeight: 60, objectFit: 'contain', marginBottom: 8 },
    meta: { alignItems: serif ? 'center' : 'flex-end' },
    title: { fontFamily: bold, fontSize: template === 'minimo' ? 15 : 24, color: accent, letterSpacing: 1.5, lineHeight: 1.2, marginBottom: 4 },
    strong: { fontFamily: bold },
    label: { fontSize: 8, color: '#71717a', letterSpacing: 1, marginBottom: 2 },
    customer: { marginTop: 22, marginBottom: 14 },
    subject: { fontFamily: bold, marginBottom: 10 },
    tableHead: { flexDirection: 'row', borderBottomWidth: 1.2, borderBottomColor: accent, paddingBottom: 4, fontSize: 8, color: '#71717a', fontFamily: bold },
    row: { flexDirection: 'row', borderBottomWidth: 0.5, borderBottomColor: '#e4e4e7', paddingVertical: 6 },
    cDescription: { flex: 1, paddingRight: 8 },
    cQuantity: { width: 38, textAlign: 'right' },
    cPrice: { width: 68, textAlign: 'right' },
    cDiscount: { width: 42, textAlign: 'right' },
    cVat: { width: 34, textAlign: 'right' },
    cAmount: { width: 74, textAlign: 'right' },
    totals: { alignSelf: 'flex-end', width: 250, marginTop: 12 },
    total: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2, paddingHorizontal: 8 },
    grand: {
      flexDirection: 'row', justifyContent: 'space-between', marginTop: 6, paddingVertical: 8, paddingHorizontal: 8,
      fontFamily: bold, fontSize: 13,
      ...(template === 'moderno' ? { backgroundColor: color, color: '#ffffff', borderRadius: 4 } : { borderTopWidth: 1.5, borderTopColor: accent }),
    },
    legal: { marginTop: 14, fontSize: 8, color: '#52525b' },
    block: { marginTop: 10 },
    signature: { alignSelf: 'flex-end', width: 200, marginTop: 44, paddingTop: 4, borderTopWidth: 0.8, borderTopColor: '#18181b', fontSize: 8, color: '#52525b' },
  });
}

export function quotePdf(doc: QuoteDocument) {
  const s = styleFor(doc.template, doc.color);
  const lines = (values: string[]) => values.map((value, index) => h(Text, { key: index }, value));
  const columns = [
    ['description', 'Descrizione', s.cDescription],
    ['quantity', 'Q.tà', s.cQuantity],
    ['price', 'Prezzo', s.cPrice],
    ...(doc.showDiscount ? [['discount', 'Sconto', s.cDiscount] as const] : []),
    ...(doc.showVat ? [['vat', 'IVA', s.cVat] as const] : []),
    ['amount', 'Importo', s.cAmount],
  ] as const;

  // Totals and signature stay together, unless long notes would not fit on one page.
  const together = doc.notes.length + doc.payment.length < 800;

  return h(Document, { title: `${doc.title} ${doc.number}`, author: doc.fromName, language: 'it-IT' },
    h(Page, { size: 'A4', style: s.page },
      h(View, { style: s.band, fixed: true }),
      h(View, { style: s.head },
        h(View, { style: s.sender },
          doc.logo ? h(Image, { src: doc.logo, style: s.logo }) : null,
          doc.fromName ? h(Text, { style: s.strong }, doc.fromName) : null,
          ...lines(doc.from)),
        h(View, { style: s.meta },
          h(Text, { style: s.title }, doc.title.toUpperCase()),
          h(Text, { style: s.strong }, `n. ${doc.number}`),
          doc.date ? h(Text, null, `Data: ${doc.date}`) : null,
          doc.validUntil ? h(Text, null, `Valido fino al ${doc.validUntil}`) : null,
          doc.dueDate ? h(Text, null, `Scadenza: ${doc.dueDate}`) : null)),
      h(View, { style: s.customer },
        h(Text, { style: s.label }, 'CLIENTE'),
        doc.toName ? h(Text, { style: s.strong }, doc.toName) : null,
        ...lines(doc.to)),
      doc.subject ? h(Text, { style: s.subject }, `Oggetto: ${doc.subject}`) : null,
      h(View, null,
        // "fixed" repeats the column titles on every page the table reaches.
        h(View, { style: s.tableHead, fixed: true }, ...columns.map(([key, title, style]) => h(Text, { key, style }, title))),
        ...doc.rows.map((row) => h(View, { key: row.id, style: s.row, wrap: false },
          ...columns.map(([key, , style]) => h(Text, { key, style }, row[key]))))),
      h(View, { wrap: !together },
      h(View, { style: s.totals, wrap: false },
        ...doc.totals.map((row) => h(View, { key: row.label, style: row.strong ? s.grand : s.total },
          h(Text, null, row.label), h(Text, null, row.value)))),
      doc.legal ? h(Text, { style: s.legal }, doc.legal) : null,
      doc.payment || doc.iban || doc.paymentMethod ? h(View, { style: s.block, wrap: false },
        doc.paymentMethod ? h(Text, null, `Modalità di pagamento: ${doc.paymentMethod}`) : null,
        doc.payment ? h(Text, null, `Pagamento: ${doc.payment}`) : null,
        doc.iban ? h(Text, null, `IBAN: ${doc.iban}`) : null) : null,
      doc.notes ? h(Text, { style: s.block }, doc.notes) : null,
      ...doc.notices.map((notice) => h(Text, { key: notice, style: s.legal }, notice)),
      doc.signature ? h(View, { style: s.signature, wrap: false }, h(Text, null, 'Per accettazione (data e firma)')) : null)));
}
