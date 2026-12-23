'use client';

// The editor: the sheet on the left, its settings on the right.
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'motion/react';
import { Suspense, useState } from 'react';
import { downloadXml, today } from '../../../components/files';
import { Sheet } from '../../../components/Sheet';
import { notify, update, useStore } from '../../../components/store';
import { ConfirmButton, Loading, PageHead, PdfButton, StatusSelect } from '../../../components/ui';
import { computeTotals, formatMoney, percent } from '../../../lib/calc';
import { COLORS, duplicateQuote, hasContent, invoiceFromQuote, newQuote, removeById, TEMPLATES, upsert } from '../../../lib/data';
import type { DocKind, Profile, Quote, State } from '../../../lib/types';
import { needsStamp, xmlProblems, ZERO_NATURES } from '../../../lib/xml';
import './sheet.css';

const TEMPLATE_LABEL = { moderno: 'Moderno', classico: 'Classico', minimo: 'Minimo' };

// What the electronic invoice still needs, or the button that downloads it.
function ElectronicInvoice({ invoice, profile, onChange }: { invoice: Quote; profile: Profile; onChange: (patch: Partial<Quote>) => void }) {
  const problems = xmlProblems(invoice, profile);
  const zeroLines = invoice.regime === 'ordinario'
    && invoice.items.some((item) => !percent(item.vat) && (item.description.trim() || item.price));

  return (
    <fieldset>
      <legend>Fattura elettronica</legend>
      {zeroLines ? (
        <label className="field">
          <span>Natura delle voci con IVA 0%</span>
          <select value={invoice.zeroNature} onChange={(event) => onChange({ zeroNature: event.target.value })}>
            <option value="">Scegli…</option>
            {Object.entries(ZERO_NATURES).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
          </select>
        </label>
      ) : null}
      {problems.length ? (
        <>
          <p className="muted">Per creare l’XML manca:</p>
          <ul className="missing">{problems.map((problem) => <li key={problem}>{problem}</li>)}</ul>
        </>
      ) : (
        <button type="button" className="button" onClick={() => { downloadXml(invoice, profile); notify('XML scaricato. Ora va inviato allo SdI.'); }}>
          Scarica XML per lo SdI
        </button>
      )}
      <p className="hint">La fattura vale solo quando l’XML passa dal Sistema di Interscambio: caricalo su “Fatture e Corrispettivi”, mandalo via PEC o usa un intermediario.</p>
      {needsStamp(invoice) ? <p className="hint">C’è il bollo virtuale da 2 €: va poi versato con F24.</p> : null}
    </fieldset>
  );
}

function Editor({ state, id, kind }: { state: State; id: string | null; kind: DocKind }) {
  const router = useRouter();
  const open = () => state.quotes.find((doc) => doc.id === id) ?? newQuote(state, today(), kind);
  const [draft, setDraft] = useState<Quote>(open);
  const address = `${id ?? ''}|${kind}`;
  const [seen, setSeen] = useState(address);
  if (address !== seen) {
    setSeen(address);
    if (id !== draft.id) setDraft(open());
  }

  const kept = state.quotes.some((doc) => doc.id === draft.id);
  const invoice = draft.kind === 'fattura';
  const totals = computeTotals(draft);

  // A document is saved as soon as it has something worth keeping.
  const change = (patch: Partial<Quote>) => {
    const next = { ...draft, ...patch, updatedAt: Date.now() };
    setDraft(next);
    if (!kept && !hasContent(next)) return;
    update((s) => ({ ...s, quotes: upsert(s.quotes, next) }));
    if (id !== next.id) window.history.replaceState(null, '', `/app/editor/?id=${next.id}`);
  };
  const changeProfile = (patch: Partial<Profile>) => update((s) => ({ ...s, profile: { ...s.profile, ...patch } }));

  const openCopy = (copy: Quote, source?: Quote) => {
    update((s) => {
      const quotes = upsert(s.quotes, { ...copy, updatedAt: Date.now() });
      return { ...s, quotes: source ? upsert(quotes, source) : quotes };
    });
    router.push(`/app/editor/?id=${copy.id}`);
  };
  const remove = () => {
    update((s) => ({ ...s, quotes: removeById(s.quotes, draft.id) }));
    router.push(invoice ? '/app/fatture/' : '/app/preventivi/');
  };

  return (
    <>
      <PageHead title={`${invoice ? 'Fattura' : 'Preventivo'} ${draft.number}`}>
        <span className="saved">{kept ? '✓ Salvato' : 'Si salva appena scrivi'}</span>
      </PageHead>

      <div className="editor">
        <div className="desk">
          <motion.div
            key={draft.id}
            initial={{ opacity: 0, rotateY: -28, x: 60 }}
            animate={{ opacity: 1, rotateY: 0, x: 0 }}
            transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
            style={{ transformPerspective: 1800 }}
          >
            <Sheet quote={draft} profile={state.profile} clients={state.clients} services={state.services} onChange={change} onProfile={changeProfile} />
          </motion.div>
        </div>

        <aside className="tools">
          <div className="amount-due">
            <span>{invoice ? 'Da incassare' : 'Totale'}</span>
            <motion.strong key={totals.due} initial={{ scale: 1.25, color: '#f97316' }} animate={{ scale: 1, color: '#f4f1ec' }}>
              {formatMoney(totals.due)}
            </motion.strong>
          </div>
          <PdfButton quote={draft} profile={state.profile} className="button large" />
          {!invoice && kept ? (
            <button type="button" className="button ghost" onClick={() => openCopy(invoiceFromQuote(state, draft, today()), { ...draft, status: 'accettato', updatedAt: Date.now() })}>
              Trasforma in fattura
            </button>
          ) : null}
          {invoice ? <ElectronicInvoice invoice={draft} profile={state.profile} onChange={change} /> : null}

          <fieldset>
            <legend>Stato</legend>
            <StatusSelect value={draft.status} kind={draft.kind} onChange={(status) => change({ status })} />
          </fieldset>

          <fieldset>
            <legend>Stile</legend>
            <div className="templates">
              {TEMPLATES.map((template) => (
                <button key={template} type="button" aria-pressed={draft.template === template} onClick={() => change({ template })}>
                  <i className={`thumb ${template}`} style={{ '--tint': draft.color } as never} />
                  {TEMPLATE_LABEL[template]}
                </button>
              ))}
            </div>
            <div className="swatches">
              {COLORS.map((color) => (
                <button key={color} type="button" aria-label={`Colore ${color}`} aria-pressed={draft.color === color} style={{ background: color }} onClick={() => change({ color })} />
              ))}
              <input type="color" aria-label="Colore personalizzato" value={draft.color} onChange={(event) => change({ color: event.target.value })} />
            </div>
          </fieldset>

          <fieldset>
            <legend>Fisco e sconto</legend>
            <label className="field">
              <span>Regime</span>
              <select value={draft.regime} onChange={(event) => change({ regime: event.target.value as Quote['regime'] })}>
                <option value="ordinario">Ordinario (con IVA)</option>
                <option value="forfettario">Forfettario</option>
              </select>
            </label>
            <label className="field"><span>Sconto sul totale %</span><input inputMode="decimal" value={draft.discount} onChange={(event) => change({ discount: event.target.value })} /></label>
            {draft.regime === 'ordinario'
              ? <label className="field"><span>Ritenuta d’acconto %</span><input inputMode="decimal" value={draft.withholding} onChange={(event) => change({ withholding: event.target.value })} /></label>
              : null}
          </fieldset>

          {kept ? (
            <div className="actions">
              <button type="button" className="button small ghost" onClick={() => openCopy(duplicateQuote(state, draft, today()))}>Duplica</button>
              <ConfirmButton onConfirm={remove}>Elimina</ConfirmButton>
            </div>
          ) : null}
        </aside>
      </div>
    </>
  );
}

function Screen() {
  const state = useStore();
  const params = useSearchParams();
  return state ? <Editor state={state} id={params.get('id')} kind={params.get('tipo') === 'fattura' ? 'fattura' : 'preventivo'} /> : <Loading />;
}

export default function EditorPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Screen />
    </Suspense>
  );
}
