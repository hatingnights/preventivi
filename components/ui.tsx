'use client';

// Small controls used across the app.
import { AnimatePresence, motion } from 'motion/react';
import type { ComponentProps, KeyboardEvent, ReactNode } from 'react';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { STATUSES } from '../lib/data';
import type { DocKind, Status } from '../lib/types';
import { downloadPdf, readLogo } from './files';
import { notify, useNotice } from './store';
import type { Profile, Quote } from '../lib/types';

export const statusLabel = (status: Status, kind: DocKind) => ({
  bozza: 'Bozza',
  inviato: kind === 'fattura' ? 'Inviata' : 'Inviato',
  accettato: 'Accettato',
  rifiutato: 'Rifiutato',
  pagato: 'Pagata',
})[status];

export function StatusSelect({ value, kind, onChange }: { value: Status; kind: DocKind; onChange: (status: Status) => void }) {
  return (
    <select className={`status ${value}`} aria-label="Stato" value={value} onChange={(event) => onChange(event.target.value as Status)}>
      {STATUSES[kind].map((status) => <option key={status} value={status}>{statusLabel(status, kind)}</option>)}
    </select>
  );
}

// The first click arms the button, the second one confirms.
export function ConfirmButton({ children, onConfirm, className = 'button small danger' }: { children: ReactNode; onConfirm: () => void; className?: string }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const timer = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(timer);
  }, [armed]);
  return (
    <button type="button" className={className} onClick={() => (armed ? onConfirm() : setArmed(true))}>
      {armed ? 'Confermi?' : children}
    </button>
  );
}

export function PdfButton({ quote, profile, className = 'button', children = 'Scarica PDF' }: { quote: Quote; profile: Profile; className?: string; children?: ReactNode }) {
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try {
      await downloadPdf(quote, profile);
      notify('PDF scaricato.');
    } catch (error) {
      console.error(error);
      notify('Non riesco a creare il PDF.', true);
    }
    setBusy(false);
  };
  return (
    <button type="button" className={className} onClick={run} disabled={busy}>
      {busy ? <span className="spinner" aria-hidden="true" /> : null}
      {busy ? 'Preparo…' : children}
    </button>
  );
}

export function LogoPicker({ logo, onChange }: { logo: string; onChange: (logo: string) => void }) {
  const pick = async (file: File | undefined) => {
    if (!file) return;
    try {
      onChange(await readLogo(file));
    } catch {
      notify('Non riesco a leggere questa immagine.', true);
    }
  };
  return (
    <div className="logo-picker">
      <label>
        {logo
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={logo} alt="Il tuo logo" />
          : <span>+ Aggiungi il logo</span>}
        <input
          className="sr-only"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(event) => { pick(event.target.files?.[0]); event.target.value = ''; }}
        />
      </label>
      {logo ? <button type="button" onClick={() => onChange('')}>Rimuovi logo</button> : null}
    </div>
  );
}

type AreaProps = ComponentProps<'textarea'>;

// A textarea as tall as its text.
export function AutoArea(props: AreaProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const area = ref.current!;
    const fit = () => {
      area.style.height = 'auto';
      area.style.height = `${area.scrollHeight}px`;
    };
    fit();
    const watcher = new ResizeObserver(() => { if (area.offsetWidth !== width) { width = area.offsetWidth; fit(); } });
    let width = area.offsetWidth;
    watcher.observe(area);
    return () => watcher.disconnect();
  }, [props.value]);
  return <textarea ref={ref} rows={1} {...props} />;
}

interface SuggestProps<T> {
  value: string;
  onChange: (value: string) => void;
  options: T[];
  label: (option: T) => string;
  hint?: (option: T) => string;
  onPick: (option: T) => void;
  ariaLabel: string;
  placeholder?: string;
  className?: string;
  multiline?: boolean;
}

// A text field that offers saved records while typing (clients, price list).
export function Suggest<T>({ value, onChange, options, label, hint, onPick, ariaLabel, placeholder, className, multiline }: SuggestProps<T>) {
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(0);
  const listId = useId();
  const shown = open && options.length > 0;

  const choose = (option: T) => { onPick(option); setOpen(false); };
  const onKeyDown = (event: KeyboardEvent) => {
    if (!shown) return;
    if (event.key === 'ArrowDown') { event.preventDefault(); setCursor((cursor + 1) % options.length); }
    else if (event.key === 'ArrowUp') { event.preventDefault(); setCursor((cursor - 1 + options.length) % options.length); }
    else if (event.key === 'Enter') { event.preventDefault(); choose(options[Math.min(cursor, options.length - 1)]); }
    else if (event.key === 'Escape') setOpen(false);
  };

  const shared = {
    'aria-label': ariaLabel,
    'aria-autocomplete': 'list' as const,
    'aria-controls': listId,
    autoComplete: 'off',
    className,
    placeholder,
    value,
    onKeyDown,
    onBlur: () => setOpen(false),
  };
  const typed = (next: string) => { onChange(next); setOpen(true); setCursor(0); };

  return (
    <div className="suggest">
      {multiline
        ? <AutoArea {...shared} onChange={(event) => typed(event.target.value)} />
        : <input {...shared} onChange={(event) => typed(event.target.value)} />}
      {shown ? (
        <ul id={listId} role="listbox">
          {options.map((option, index) => (
            <li
              key={index}
              role="option"
              aria-selected={index === cursor}
              onMouseDown={(event) => { event.preventDefault(); choose(option); }}
              onMouseEnter={() => setCursor(index)}
            >
              <strong>{label(option)}</strong>{hint ? <span>{hint(option)}</span> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function Toast() {
  const notice = useNotice();
  return (
    <div className="toast-area" role="status" aria-live="polite">
      <AnimatePresence>
        {notice ? (
          <motion.p
            key={notice.id}
            className={notice.error ? 'toast error' : 'toast'}
            initial={{ opacity: 0, y: 30, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20 }}
          >
            {notice.text}
          </motion.p>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export function PageHead({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="page-head">
      <h1>{title}</h1>
      <div>{children}</div>
    </header>
  );
}

export function Loading() {
  return <div className="loading"><span className="spinner" /> Carico i tuoi dati…</div>;
}
