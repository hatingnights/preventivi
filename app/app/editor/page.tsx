'use client';

// The editor: the sheet on the left, its settings on the right.
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'motion/react';
import { Suspense, useState } from 'react';
import { today } from '../../../components/files';
import { Sheet } from '../../../components/Sheet';
import { update, useStore } from '../../../components/store';
import { ConfirmButton, Loading, PageHead, PdfButton, StatusSelect } from '../../../components/ui';
import { computeTotals, formatMoney } from '../../../lib/calc';
import { COLORS, duplicateQuote, hasContent, newQuote, removeById, TEMPLATES, upsert } from '../../../lib/data';
import type { Profile, Quote, State } from '../../../lib/types';
import './sheet.css';

const TEMPLATE_LABEL = { moderno: 'Moderno', classico: 'Classico', minimo: 'Minimo' };

function Editor({ state, id }: { state: State; id: string | null }) {
  const router = useRouter();
  const open = (wanted: string | null) => state.quotes.find((quote) => quote.id === wanted) ?? newQuote(state, today());
  const [draft, setDraft] = useState<Quote>(() => open(id));
  const [seen, setSeen] = useState(id);
  if (id !== seen) {
    setSeen(id);
    if (id !== draft.id) setDraft(open(id));
  }

  const kept = state.quotes.some((quote) => quote.id === draft.id);

  // A quote is saved as soon as it has something worth keeping.
  const change = (patch: Partial<Quote>) => {
    const next = { ...draft, ...patch, updatedAt: Date.now() };
    setDraft(next);
    if (!kept && !hasContent(next)) return;
    update((s) => ({ ...s, quotes: upsert(s.quotes, next) }));
    if (id !== next.id) window.history.replaceState(null, '', `/app/editor/?id=${next.id}`);
  };
  const changeProfile = (patch: Partial<Profile>) => update((s) => ({ ...s, profile: { ...s.profile, ...patch } }));

  const duplicate = () => {
    const copy = { ...duplicateQuote(state, draft, today()), updatedAt: Date.now() };
    update((s) => ({ ...s, quotes: upsert(s.quotes, copy) }));
    router.push(`/app/editor/?id=${copy.id}`);
  };
  const remove = () => {
    update((s) => ({ ...s, quotes: removeById(s.quotes, draft.id) }));
    router.push('/app/preventivi/');
  };

  return (
    <>
      <PageHead title={`Preventivo ${draft.number}`}>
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
            <span>Totale</span>
            <motion.strong key={computeTotals(draft).due} initial={{ scale: 1.25, color: '#f97316' }} animate={{ scale: 1, color: '#f4f1ec' }}>
              {formatMoney(computeTotals(draft).due)}
            </motion.strong>
          </div>
          <PdfButton quote={draft} profile={state.profile} className="button large" />

          <fieldset>
            <legend>Stato</legend>
            <StatusSelect value={draft.status} onChange={(status) => change({ status })} />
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
              <button type="button" className="button small ghost" onClick={duplicate}>Duplica</button>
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
  return state ? <Editor state={state} id={params.get('id')} /> : <Loading />;
}

export default function EditorPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Screen />
    </Suspense>
  );
}
