'use client';

// The archive: search, filter by status, open, duplicate, download, delete.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { today } from '../../../components/files';
import { update, useStore } from '../../../components/store';
import { ConfirmButton, Loading, PageHead, PdfButton, STATUS_LABEL, StatusSelect } from '../../../components/ui';
import { computeTotals, formatDate, formatMoney } from '../../../lib/calc';
import { duplicateQuote, removeById, STATUSES, upsert } from '../../../lib/data';
import type { Quote, Status } from '../../../lib/types';

export default function Quotes() {
  const state = useStore();
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Status | 'tutti'>('tutti');
  if (!state) return <Loading />;

  const wanted = search.trim().toLowerCase();
  const shown = state.quotes
    .filter((quote) => filter === 'tutti' || quote.status === filter)
    .filter((quote) => `${quote.number} ${quote.client.name} ${quote.subject}`.toLowerCase().includes(wanted))
    .sort((a, b) => b.number.localeCompare(a.number));

  const setStatus = (quote: Quote, status: Status) =>
    update((s) => ({ ...s, quotes: upsert(s.quotes, { ...quote, status, updatedAt: Date.now() }) }));

  const duplicate = (quote: Quote) => {
    const copy = { ...duplicateQuote(state, quote, today()), updatedAt: Date.now() };
    update((s) => ({ ...s, quotes: upsert(s.quotes, copy) }));
    router.push(`/app/editor/?id=${copy.id}`);
  };

  return (
    <>
      <PageHead title="Preventivi">
        <Link className="button" href="/app/editor/">+ Nuovo preventivo</Link>
      </PageHead>

      <div className="toolbar">
        <input type="search" aria-label="Cerca" placeholder="Cerca numero, cliente o oggetto" value={search} onChange={(event) => setSearch(event.target.value)} />
        <div className="chips" role="group" aria-label="Filtra per stato">
          {(['tutti', ...STATUSES] as const).map((status) => (
            <button key={status} type="button" aria-pressed={filter === status} onClick={() => setFilter(status)}>
              {status === 'tutti' ? 'Tutti' : STATUS_LABEL[status]}
            </button>
          ))}
        </div>
      </div>

      <ul className="cards">
        <AnimatePresence initial={false}>
          {shown.map((quote) => (
            <motion.li key={quote.id} layout initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 60 }} className="quote-card">
              <Link className="who" href={`/app/editor/?id=${quote.id}`}>
                <strong>{quote.number} · {quote.client.name || 'Senza cliente'}</strong>
                <small>{[formatDate(quote.date), quote.subject].filter(Boolean).join(' · ')}</small>
              </Link>
              <b>{formatMoney(computeTotals(quote).total)}</b>
              <StatusSelect value={quote.status} onChange={(status) => setStatus(quote, status)} />
              <div className="actions">
                <PdfButton quote={quote} profile={state.profile} className="button small ghost">PDF</PdfButton>
                <button type="button" className="button small ghost" onClick={() => duplicate(quote)}>Duplica</button>
                <ConfirmButton onConfirm={() => update((s) => ({ ...s, quotes: removeById(s.quotes, quote.id) }))}>Elimina</ConfirmButton>
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {!shown.length ? <p className="empty">{state.quotes.length ? 'Nessun preventivo corrisponde.' : 'Ancora nessun preventivo.'}</p> : null}
    </>
  );
}
