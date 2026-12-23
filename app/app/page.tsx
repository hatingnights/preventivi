'use client';

// Overview: quotes accepted or waiting, money collected or still to come, latest documents.
import Link from 'next/link';
import { animate, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { today } from '../../components/files';
import { update, useStore } from '../../components/store';
import { Loading, PageHead, statusLabel } from '../../components/ui';
import { computeTotals, formatDate, formatMoney } from '../../lib/calc';
import { emptyItem, emptyParty, isOverdue, newId, newQuote, stats, upsert } from '../../lib/data';
import type { State } from '../../lib/types';

function CountUp({ value, format }: { value: number; format: (n: number) => string }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const controls = animate(0, value, { duration: 0.9, ease: 'easeOut', onUpdate: (n) => setShown(Math.round(n)) });
    return () => controls.stop();
  }, [value]);
  return <>{format(shown)}</>;
}

// Made-up records, so the app can be looked around before typing anything.
function withExample(state: State): State {
  const client = { ...emptyParty(), id: newId(), name: 'Bar Centrale (esempio)', address: 'Piazza Duomo 3', zip: '26900', city: 'Lodi', province: 'LO', vatId: '00000000000', email: 'bar@example.com' };
  const { id, ...party } = client;
  const services = [
    { id: newId(), description: 'Progettazione grafica', price: '600', vat: '22' },
    { id: newId(), description: 'Sviluppo sito (5 pagine)', price: '1.400', vat: '22' },
    { id: newId(), description: 'Ora di formazione', price: '45', vat: '22' },
  ];
  const quote = {
    ...newQuote(state, today()),
    status: 'inviato' as const,
    client: party,
    subject: 'Nuovo sito web',
    items: services.map((service, index) => ({ ...emptyItem(), description: service.description, price: service.price, quantity: index === 2 ? '3' : '1' })),
    payment: '50% alla conferma, saldo alla consegna',
    updatedAt: Date.now(),
  };
  return {
    ...state,
    clients: upsert(state.clients, client),
    services: services.reduce(upsert, state.services),
    quotes: upsert(state.quotes, quote),
  };
}

export default function Overview() {
  const state = useStore();
  if (!state) return <Loading />;

  const figures = stats(state.quotes, today());
  const latest = [...state.quotes].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 5);
  const cards = [
    { label: 'Preventivi accettati', value: figures.accepted, format: formatMoney, tone: 'good', note: figures.rate === null ? '' : `${figures.rate}% di accettazione` },
    { label: 'In attesa di risposta', value: figures.pending, format: formatMoney, tone: 'wait', note: '' },
    { label: 'Fatture incassate', value: figures.paid, format: formatMoney, tone: 'good', note: '' },
    { label: 'Da incassare', value: figures.toCollect, format: formatMoney, tone: 'wait', note: figures.overdue ? `${figures.overdue} ${figures.overdue === 1 ? 'scaduta' : 'scadute'}` : '' },
  ];

  return (
    <>
      <PageHead title="Panoramica">
        <Link className="button" href="/app/editor/">+ Nuovo preventivo</Link>{' '}
        <Link className="button ghost" href="/app/editor/?tipo=fattura">+ Nuova fattura</Link>
      </PageHead>

      {!state.profile.name ? (
        <p className="banner">Aggiungi il tuo nome e il logo: compariranno su ogni preventivo. <Link href="/app/impostazioni/">Compila ora →</Link></p>
      ) : null}

      <div className="stats">
        {cards.map((card, index) => (
          <motion.div
            key={card.label}
            className={`stat ${card.tone}`}
            initial={{ opacity: 0, y: 30, rotateX: -35 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            transition={{ delay: index * 0.08, type: 'spring', stiffness: 180, damping: 18 }}
            whileHover={{ y: -6, rotateX: 6 }}
            style={{ transformPerspective: 700 }}
          >
            <span>{card.label}</span>
            <strong><CountUp value={card.value} format={card.format} /></strong>
            {card.note ? <small>{card.note}</small> : null}
          </motion.div>
        ))}
      </div>

      <section className="panel">
        <h2>Ultimi documenti</h2>
        {latest.length ? (
          <ul className="rows">
            {latest.map((quote, index) => (
              <motion.li key={quote.id} initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + index * 0.06 }}>
                <Link href={`/app/editor/?id=${quote.id}`}>
                  <span className="number">{quote.kind === 'fattura' ? 'Fatt.' : 'Prev.'} {quote.number}</span>
                  <span className="who"><strong>{quote.client.name || 'Senza cliente'}</strong><small>{quote.subject || formatDate(quote.date)}</small></span>
                  {isOverdue(quote, today())
                    ? <span className="badge scaduta">Scaduta</span>
                    : <span className={`badge ${quote.status}`}>{statusLabel(quote.status, quote.kind)}</span>}
                  <b>{formatMoney(computeTotals(quote).total)}</b>
                </Link>
              </motion.li>
            ))}
          </ul>
        ) : (
          <div className="empty">
            <p>Ancora nessun documento.</p>
            <Link className="button" href="/app/editor/">Crea il primo</Link>
            <button type="button" className="button ghost" onClick={() => update(withExample)}>Carica un esempio</button>
          </div>
        )}
      </section>
    </>
  );
}
