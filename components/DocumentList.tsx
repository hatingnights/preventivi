'use client';

// The archive of quotes or of invoices: search, filter, open, download, duplicate, delete.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { computeTotals, formatDate, formatMoney } from '../lib/calc';
import { duplicateQuote, invoiceFromQuote, isOverdue, removeById, STATUSES, upsert } from '../lib/data';
import type { DocKind, Quote, Status } from '../lib/types';
import { xmlProblems } from '../lib/xml';
import { downloadXml, today } from './files';
import { notify, update, useStore } from './store';
import { ConfirmButton, Loading, PageHead, PdfButton, statusLabel, StatusSelect } from './ui';

export function DocumentList({ kind }: { kind: DocKind }) {
  const state = useStore();
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Status | 'tutti' | 'scadute'>('tutti');
  if (!state) return <Loading />;

  const invoices = kind === 'fattura';
  const own = state.quotes.filter((doc) => doc.kind === kind);
  const wanted = search.trim().toLowerCase();
  const shown = own
    .filter((doc) => filter === 'tutti' || (filter === 'scadute' ? isOverdue(doc, today()) : doc.status === filter))
    .filter((doc) => `${doc.number} ${doc.client.name} ${doc.subject}`.toLowerCase().includes(wanted))
    .sort((a, b) => b.number.localeCompare(a.number));
  const filters = ['tutti', ...STATUSES[kind], ...(invoices ? ['scadute' as const] : [])] as const;
  const newLink = invoices ? '/app/editor/?tipo=fattura' : '/app/editor/';

  const setStatus = (doc: Quote, status: Status) =>
    update((s) => ({ ...s, quotes: upsert(s.quotes, { ...doc, status, updatedAt: Date.now() }) }));

  const openCopy = (copy: Quote) => {
    update((s) => ({ ...s, quotes: upsert(s.quotes, { ...copy, updatedAt: Date.now() }) }));
    router.push(`/app/editor/?id=${copy.id}`);
  };

  const xml = (doc: Quote) => {
    const problems = xmlProblems(doc, state.profile);
    if (problems.length) notify(`Per l’XML manca: ${problems[0]}. Apri la fattura per l’elenco completo.`, true);
    else downloadXml(doc, state.profile);
  };

  return (
    <>
      <PageHead title={invoices ? 'Fatture' : 'Preventivi'}>
        <Link className="button" href={newLink}>{invoices ? '+ Nuova fattura' : '+ Nuovo preventivo'}</Link>
      </PageHead>

      <div className="toolbar">
        <input type="search" aria-label="Cerca" placeholder="Cerca numero, cliente o oggetto" value={search} onChange={(event) => setSearch(event.target.value)} />
        <div className="chips" role="group" aria-label="Filtra per stato">
          {filters.map((status) => (
            <button key={status} type="button" aria-pressed={filter === status} onClick={() => setFilter(status)}>
              {status === 'tutti' ? 'Tutti' : status === 'scadute' ? 'Scadute' : statusLabel(status, kind)}
            </button>
          ))}
        </div>
      </div>

      <ul className="cards">
        <AnimatePresence initial={false}>
          {shown.map((doc) => (
            <motion.li key={doc.id} layout initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 60 }} className="quote-card">
              <Link className="who" href={`/app/editor/?id=${doc.id}`}>
                <strong>{doc.number} · {doc.client.name || 'Senza cliente'}</strong>
                <small>
                  {[formatDate(doc.date), invoices && doc.dueDate && `scade il ${formatDate(doc.dueDate)}`, doc.subject].filter(Boolean).join(' · ')}
                  {isOverdue(doc, today()) ? <em className="badge scaduta">Scaduta</em> : null}
                </small>
              </Link>
              <b>{formatMoney(computeTotals(doc)[invoices ? 'due' : 'total'])}</b>
              <StatusSelect value={doc.status} kind={kind} onChange={(status) => setStatus(doc, status)} />
              <div className="actions">
                <PdfButton quote={doc} profile={state.profile} className="button small ghost">PDF</PdfButton>
                {invoices
                  ? <button type="button" className="button small ghost" onClick={() => xml(doc)}>XML</button>
                  : <button type="button" className="button small ghost" onClick={() => openCopy(invoiceFromQuote(state, doc, today()))}>Crea fattura</button>}
                <button type="button" className="button small ghost" onClick={() => openCopy(duplicateQuote(state, doc, today()))}>Duplica</button>
                <ConfirmButton onConfirm={() => update((s) => ({ ...s, quotes: removeById(s.quotes, doc.id) }))}>Elimina</ConfirmButton>
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {!shown.length ? <p className="empty">{own.length ? 'Nessun risultato.' : invoices ? 'Ancora nessuna fattura.' : 'Ancora nessun preventivo.'}</p> : null}
    </>
  );
}
