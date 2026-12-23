'use client';

// The quote as it will be printed, where every part can be typed into.
import { AnimatePresence, Reorder, useDragControls } from 'motion/react';
import { useState } from 'react';
import { addDays, computeTotals, formatDate, formatMoney, parseNumber } from '../lib/calc';
import { emptyItem, emptyParty, newId, suggest, upsert } from '../lib/data';
import { LEGAL_FLAT, totalRows } from '../lib/doc';
import type { Client, Item, Party, Profile, Quote, Service } from '../lib/types';
import { notify, update } from './store';
import { AutoArea, LogoPicker, Suggest } from './ui';
import { needsStamp, PAYMENT_METHODS } from '../lib/xml';

const RATES = ['22', '10', '5', '4', '0'];
const price = (value: string) => formatMoney(Math.round(parseNumber(value) * 100));
const PARTY_FIELDS = Object.keys(emptyParty()).filter((key) => key !== 'name') as (keyof Party)[];

// Postcode, town and province on one row: the electronic invoice wants them apart.
function Place({ party, whose, onChange }: { party: Party; whose: string; onChange: (patch: Partial<Party>) => void }) {
  return (
    <div className="place">
      <input className="zip" aria-label={`CAP ${whose}`} placeholder="CAP" inputMode="numeric" value={party.zip} onChange={(event) => onChange({ zip: event.target.value })} />
      <input aria-label={`Comune ${whose}`} placeholder="Comune" value={party.city} onChange={(event) => onChange({ city: event.target.value })} />
      <input className="short" aria-label={`Provincia ${whose}`} placeholder="Prov." maxLength={2} value={party.province} onChange={(event) => onChange({ province: event.target.value })} />
      <input className="short" aria-label={`Nazione ${whose}`} placeholder="IT" maxLength={2} value={party.country} onChange={(event) => onChange({ country: event.target.value })} />
    </div>
  );
}

interface SheetProps {
  quote: Quote;
  profile: Profile;
  clients: Client[];
  services: Service[];
  onChange: (patch: Partial<Quote>) => void;
  onProfile: (patch: Partial<Profile>) => void;
}

interface LineProps {
  item: Item;
  amount: number;
  flat: boolean;
  services: Service[];
  onChange: (patch: Partial<Item>) => void;
  onRemove: () => void;
}

function Line({ item, amount, flat, services, onChange, onRemove }: LineProps) {
  const drag = useDragControls();
  const rates = RATES.includes(item.vat) ? RATES : [item.vat, ...RATES];
  const listed = services.some((service) => service.description.trim() === item.description.trim());

  const keep = () => {
    update((s) => ({ ...s, services: upsert(s.services, { id: newId(), description: item.description.trim(), price: item.price, vat: item.vat }) }));
    notify('Voce salvata nel listino.');
  };

  return (
    <Reorder.Item
      as="div"
      value={item}
      dragListener={false}
      dragControls={drag}
      className="line"
      initial={{ opacity: 0, rotateX: -60, y: -12 }}
      animate={{ opacity: 1, rotateX: 0, y: 0 }}
      exit={{ opacity: 0, x: 60 }}
      whileDrag={{ scale: 1.02, boxShadow: '0 18px 40px rgba(0,0,0,0.22)' }}
    >
      <button type="button" className="handle" aria-label="Trascina per riordinare" onPointerDown={(event) => drag.start(event)}>⠿</button>
      <div className="cell description">
        <Suggest
          multiline
          ariaLabel="Descrizione"
          placeholder="Descrizione della voce"
          value={item.description}
          onChange={(description) => onChange({ description })}
          options={suggest(services, item.description, (service) => service.description)}
          label={(service) => service.description}
          hint={(service) => price(service.price)}
          onPick={(service) => onChange({ description: service.description, price: service.price, vat: service.vat })}
        />
        {item.description.trim() && parseNumber(item.price) && !listed
          ? <button type="button" className="star" aria-label="Salva nel listino" title="Salva nel listino" onClick={keep}>☆</button>
          : null}
      </div>
      <label className="cell"><span>Q.tà</span><input inputMode="decimal" value={item.quantity} onChange={(event) => onChange({ quantity: event.target.value })} /></label>
      <label className="cell"><span>Prezzo</span><input inputMode="decimal" placeholder="0,00" value={item.price} onChange={(event) => onChange({ price: event.target.value })} /></label>
      <label className="cell"><span>Sc. %</span><input inputMode="decimal" placeholder="—" value={item.discount} onChange={(event) => onChange({ discount: event.target.value })} /></label>
      {flat ? null : (
        <label className="cell"><span>IVA</span>
          <select value={item.vat} onChange={(event) => onChange({ vat: event.target.value })}>
            {rates.map((rate) => <option key={rate} value={rate}>{rate}%</option>)}
          </select>
        </label>
      )}
      <output className="cell amount">{formatMoney(amount)}</output>
      <button type="button" className="remove" aria-label="Rimuovi voce" onClick={onRemove}>✕</button>
    </Reorder.Item>
  );
}

export function Sheet({ quote, profile, clients, services, onChange, onProfile }: SheetProps) {
  const [picking, setPicking] = useState(false);
  const flat = quote.regime === 'forfettario';
  const invoice = quote.kind === 'fattura';
  const totals = computeTotals(quote);
  const days = parseNumber(quote.validDays);
  const client = quote.client;
  const setClient = (patch: Partial<Party>) => onChange({ client: { ...client, ...patch } });
  const saved = clients.find((other) => other.name.trim().toLowerCase() === client.name.trim().toLowerCase());
  const unchanged = saved && PARTY_FIELDS.every((key) => saved[key] === client[key]);

  const keepClient = () => {
    update((s) => ({ ...s, clients: upsert(s.clients, { ...client, id: saved?.id ?? newId(), name: client.name.trim() }) }));
    notify(saved ? 'Cliente aggiornato in rubrica.' : 'Cliente salvato in rubrica.');
  };

  const addLine = (patch: Partial<Item> = {}) => {
    const blank = quote.items.length === 1 && !quote.items[0].description && !quote.items[0].price;
    // A line taken from the price list replaces the empty one a new quote starts with.
    const kept = blank && patch.description ? [] : quote.items;
    onChange({ items: [...kept, { ...emptyItem(), ...patch }] });
    setPicking(false);
  };

  return (
    <article className={`sheet ${quote.template}${flat ? ' flat' : ''}`} style={{ '--tint': quote.color } as never} aria-label={invoice ? 'Fattura' : 'Preventivo'}>
      <header className="sheet-head">
        <div className="sender">
          <LogoPicker logo={profile.logo} onChange={(logo) => onProfile({ logo })} />
          <input className="strong" aria-label="Il tuo nome" placeholder="La tua attività" value={profile.name} onChange={(event) => onProfile({ name: event.target.value })} />
          <AutoArea aria-label="Il tuo indirizzo" placeholder="Via e numero" value={profile.address} onChange={(event) => onProfile({ address: event.target.value })} />
          <Place party={profile} whose="tuo" onChange={onProfile} />
          <div className="vat">{profile.vatId ? <span>P.IVA / C.F.</span> : null}<input aria-label="La tua partita IVA" placeholder="Partita IVA" value={profile.vatId} onChange={(event) => onProfile({ vatId: event.target.value })} /></div>
          <input aria-label="Il tuo codice fiscale" placeholder="Codice fiscale" value={profile.taxCode} onChange={(event) => onProfile({ taxCode: event.target.value })} />
          <input aria-label="La tua email" placeholder="Email" value={profile.email} onChange={(event) => onProfile({ email: event.target.value })} />
          <input aria-label="Il tuo telefono" placeholder="Telefono" value={profile.phone} onChange={(event) => onProfile({ phone: event.target.value })} />
        </div>
        <div className="meta">
          <h2>{invoice ? 'Fattura' : 'Preventivo'}</h2>
          <label><span>n.</span><input className="strong" aria-label="Numero" value={quote.number} onChange={(event) => onChange({ number: event.target.value })} /></label>
          <label><span>Data</span><input type="date" aria-label="Data" value={quote.date} onChange={(event) => onChange({ date: event.target.value })} /></label>
          {invoice
            ? <label><span>Scadenza</span><input type="date" aria-label="Scadenza" value={quote.dueDate} onChange={(event) => onChange({ dueDate: event.target.value })} /></label>
            : <label><span>Valido (giorni)</span><input className="short" inputMode="numeric" aria-label="Validità in giorni" value={quote.validDays} onChange={(event) => onChange({ validDays: event.target.value })} /></label>}
          {!invoice && days && quote.date ? <p>fino al {formatDate(addDays(quote.date, days))}</p> : null}
        </div>
      </header>

      <section className="customer">
        <p className="label">Cliente</p>
        <Suggest
          ariaLabel="Nome del cliente"
          placeholder="Nome del cliente"
          className="strong"
          value={client.name}
          onChange={(name) => setClient({ name })}
          options={suggest(clients, client.name, (other) => other.name)}
          label={(other) => other.name}
          hint={(other) => other.address}
          onPick={({ id, ...party }) => onChange({ client: party })}
        />
        <AutoArea aria-label="Indirizzo del cliente" placeholder="Via e numero" value={client.address} onChange={(event) => setClient({ address: event.target.value })} />
        <Place party={client} whose="del cliente" onChange={setClient} />
        <div className="vat">{client.vatId ? <span>P.IVA / C.F.</span> : null}<input aria-label="Partita IVA del cliente" placeholder="Partita IVA" value={client.vatId} onChange={(event) => setClient({ vatId: event.target.value })} /></div>
        <input aria-label="Codice fiscale del cliente" placeholder="Codice fiscale" value={client.taxCode} onChange={(event) => setClient({ taxCode: event.target.value })} />
        {invoice ? (
          <div className="place">
            <input aria-label="Codice destinatario" placeholder="Codice SdI" maxLength={7} value={client.sdiCode} onChange={(event) => setClient({ sdiCode: event.target.value })} />
            <input aria-label="PEC del cliente" placeholder="PEC" value={client.pec} onChange={(event) => setClient({ pec: event.target.value })} />
          </div>
        ) : null}
        <input aria-label="Email del cliente" placeholder="Email" value={client.email} onChange={(event) => setClient({ email: event.target.value })} />
        <input aria-label="Telefono del cliente" placeholder="Telefono" value={client.phone} onChange={(event) => setClient({ phone: event.target.value })} />
        {client.name.trim() && !unchanged
          ? <button type="button" className="keep" onClick={keepClient}>☆ {saved ? 'Aggiorna in rubrica' : 'Salva in rubrica'}</button>
          : null}
      </section>

      <label className="subject"><span>Oggetto:</span><input placeholder="Es. Realizzazione sito web" value={quote.subject} onChange={(event) => onChange({ subject: event.target.value })} /></label>

      <div className="lines">
        <div className="line head" aria-hidden="true">
          <i />
          <span className="description">Descrizione</span>
          <span>Q.tà</span><span>Prezzo</span><span>Sc. %</span>{flat ? null : <span>IVA</span>}<span>Importo</span>
          <i />
        </div>
        <Reorder.Group as="div" axis="y" values={quote.items} onReorder={(items: Item[]) => onChange({ items })}>
          <AnimatePresence initial={false}>
            {quote.items.map((item, index) => (
              <Line
                key={item.id}
                item={item}
                amount={totals.lines[index]}
                flat={flat}
                services={services}
                onChange={(patch) => onChange({ items: quote.items.map((other) => (other.id === item.id ? { ...other, ...patch } : other)) })}
                onRemove={() => {
                  const rest = quote.items.filter((other) => other.id !== item.id);
                  onChange({ items: rest.length ? rest : [emptyItem()] });
                }}
              />
            ))}
          </AnimatePresence>
        </Reorder.Group>
        <div className="add">
          <button type="button" onClick={() => addLine()}>+ Aggiungi voce</button>
          {services.length ? <button type="button" aria-expanded={picking} onClick={() => setPicking(!picking)}>≡ Dal listino</button> : null}
          {picking ? (
            <ul className="picker">
              {services.map((service) => (
                <li key={service.id}>
                  <button type="button" onClick={() => addLine({ description: service.description, price: service.price, vat: service.vat })}>
                    <span>{service.description || 'Senza descrizione'}</span><b>{price(service.price)}</b>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>

      <dl className="totals">
        {totalRows(quote).map((row) => (
          <div key={row.label} className={row.strong ? 'grand' : ''}>
            <dt>{row.label}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>

      {flat ? <p className="legal">{LEGAL_FLAT}</p> : null}

      {invoice ? (
        <label className="subject"><span>Modalità:</span>
          <select value={quote.paymentMethod} onChange={(event) => onChange({ paymentMethod: event.target.value })}>
            {Object.entries(PAYMENT_METHODS).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
          </select>
        </label>
      ) : null}
      <label className="subject"><span>Pagamento:</span><input placeholder="Es. 50% alla conferma, saldo alla consegna" value={quote.payment} onChange={(event) => onChange({ payment: event.target.value })} /></label>
      <label className="subject"><span>IBAN:</span><input placeholder="Il tuo IBAN" value={profile.iban} onChange={(event) => onProfile({ iban: event.target.value })} /></label>
      <AutoArea className="notes" aria-label="Note" placeholder="Note per il cliente" value={quote.notes} onChange={(event) => onChange({ notes: event.target.value })} />

      {invoice ? (
        <>
          {needsStamp(quote) ? <p className="legal">Imposta di bollo di 2,00 € assolta in modo virtuale.</p> : null}
          <p className="legal">Copia di cortesia: la fattura valida ai fini fiscali è il file XML trasmesso al Sistema di Interscambio.</p>
        </>
      ) : <div className="signature">Per accettazione (data e firma)</div>}
    </article>
  );
}
