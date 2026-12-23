'use client';

// The address book. Changes are saved as they are typed.
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { update, useStore } from '../../../components/store';
import { ConfirmButton, Loading, PageHead } from '../../../components/ui';
import { computeTotals, formatMoney, quoteCount } from '../../../lib/calc';
import { emptyParty, newId, removeById, upsert } from '../../../lib/data';
import type { Client } from '../../../lib/types';

const FIELDS = [
  ['name', 'Nome o ragione sociale'],
  ['address', 'Via e numero'],
  ['zip', 'CAP'],
  ['province', 'Provincia'],
  ['city', 'Comune'],
  ['country', 'Nazione'],
  ['vatId', 'Partita IVA'],
  ['taxCode', 'Codice fiscale'],
  ['sdiCode', 'Codice destinatario'],
  ['pec', 'PEC'],
  ['email', 'Email'],
  ['phone', 'Telefono'],
] as const;
const HALF = ['zip', 'province', 'city', 'country'];

export default function Clients() {
  const state = useStore();
  const [search, setSearch] = useState('');
  if (!state) return <Loading />;

  const save = (client: Client) => update((s) => ({ ...s, clients: upsert(s.clients, client) }));
  const wanted = search.trim().toLowerCase();
  const shown = state.clients.filter((client) => !client.name || client.name.toLowerCase().includes(wanted)).reverse();

  return (
    <>
      <PageHead title="Clienti">
        <button type="button" className="button" onClick={() => { setSearch(''); save({ id: newId(), ...emptyParty() }); }}>+ Nuovo cliente</button>
      </PageHead>

      <div className="toolbar">
        <input type="search" aria-label="Cerca" placeholder="Cerca un cliente" value={search} onChange={(event) => setSearch(event.target.value)} />
      </div>

      <ul className="grid-cards">
        <AnimatePresence initial={false}>
          {shown.map((client) => {
            const theirs = client.name ? state.quotes.filter((quote) => quote.client.name === client.name) : [];
            const accepted = theirs.filter((quote) => quote.status === 'accettato').reduce((sum, quote) => sum + computeTotals(quote).total, 0);
            return (
              <motion.li key={client.id} layout className="panel" initial={{ opacity: 0, rotateY: -30 }} animate={{ opacity: 1, rotateY: 0 }} exit={{ opacity: 0, scale: 0.9 }} style={{ transformPerspective: 1000 }}>
                {FIELDS.map(([key, label]) => (
                  <label key={key} className={HALF.includes(key) ? 'field half' : 'field'}>
                    <span>{label}</span>
                    <input value={client[key]} onChange={(event) => save({ ...client, [key]: event.target.value })} />
                  </label>
                ))}
                <footer>
                  <small>{quoteCount(theirs.length)} · {formatMoney(accepted)} accettati</small>
                  <ConfirmButton onConfirm={() => update((s) => ({ ...s, clients: removeById(s.clients, client.id) }))}>Elimina</ConfirmButton>
                </footer>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
      {!shown.length ? <p className="empty">{state.clients.length ? 'Nessun cliente corrisponde.' : 'La rubrica è vuota. Puoi aggiungere clienti qui o salvarli mentre scrivi un preventivo.'}</p> : null}
    </>
  );
}
