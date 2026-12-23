'use client';

// The price list: what is sold often, ready to be added to a quote.
import { AnimatePresence, motion } from 'motion/react';
import { update, useStore } from '../../../components/store';
import { ConfirmButton, Loading, PageHead } from '../../../components/ui';
import { newId, removeById, upsert } from '../../../lib/data';
import type { Service } from '../../../lib/types';

export default function PriceList() {
  const state = useStore();
  if (!state) return <Loading />;

  const save = (service: Service) => update((s) => ({ ...s, services: upsert(s.services, service) }));

  return (
    <>
      <PageHead title="Listino">
        <button type="button" className="button" onClick={() => save({ id: newId(), description: '', price: '', vat: '22' })}>+ Nuova voce</button>
      </PageHead>

      <ul className="price-list panel">
        <AnimatePresence initial={false}>
          {state.services.map((service) => (
            <motion.li key={service.id} layout initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 60 }}>
              <label className="field grow"><span>Descrizione</span><input value={service.description} onChange={(event) => save({ ...service, description: event.target.value })} /></label>
              <label className="field"><span>Prezzo €</span><input inputMode="decimal" value={service.price} onChange={(event) => save({ ...service, price: event.target.value })} /></label>
              <label className="field">
                <span>IVA</span>
                <select value={service.vat} onChange={(event) => save({ ...service, vat: event.target.value })}>
                  {['22', '10', '5', '4', '0'].map((rate) => <option key={rate} value={rate}>{rate}%</option>)}
                </select>
              </label>
              <ConfirmButton onConfirm={() => update((s) => ({ ...s, services: removeById(s.services, service.id) }))}>Elimina</ConfirmButton>
            </motion.li>
          ))}
        </AnimatePresence>
        {!state.services.length ? <li className="empty">Il listino è vuoto. Aggiungi qui i servizi che vendi spesso.</li> : null}
      </ul>
    </>
  );
}
