'use client';

// The sender's details and the backup of all the data.
import { save, today } from '../../../components/files';
import { notify, update, useStore } from '../../../components/store';
import { Loading, LogoPicker, PageHead } from '../../../components/ui';
import { quoteCount } from '../../../lib/calc';
import { makeBackup, mergeStates, parseBackup } from '../../../lib/data';
import type { Profile } from '../../../lib/types';

const FIELDS = [
  ['name', 'Nome o ragione sociale'],
  ['address', 'Via e numero'],
  ['zip', 'CAP'],
  ['city', 'Comune'],
  ['province', 'Provincia'],
  ['country', 'Nazione'],
  ['vatId', 'Partita IVA'],
  ['taxCode', 'Codice fiscale'],
  ['email', 'Email'],
  ['phone', 'Telefono'],
  ['iban', 'IBAN'],
] as const;

export default function Settings() {
  const state = useStore();
  if (!state) return <Loading />;

  const change = (patch: Partial<Profile>) => update((s) => ({ ...s, profile: { ...s.profile, ...patch } }));

  const restore = async (file: File | undefined) => {
    if (!file) return;
    try {
      const backup = parseBackup(await file.text());
      update((s) => mergeStates(s, backup));
      notify(`Backup importato: ${quoteCount(backup.quotes.length)}.`);
    } catch (error) {
      notify((error as Error).message, true);
    }
  };

  return (
    <>
      <PageHead title="La tua attività" />

      <section className="panel form">
        {FIELDS.map(([key, label]) => (
          <label key={key} className="field">
            <span>{label}</span>
            {key === 'address'
              ? <textarea rows={2} value={state.profile[key]} onChange={(event) => change({ [key]: event.target.value })} />
              : <input value={state.profile[key]} onChange={(event) => change({ [key]: event.target.value })} />}
          </label>
        ))}
        <LogoPicker logo={state.profile.logo} onChange={(logo) => change({ logo })} />
      </section>

      <section className="panel">
        <h2>Backup</h2>
        <p className="muted">Preventivi, clienti, listino e dati dell’attività in un solo file. Contiene dati tuoi e dei tuoi clienti: conservalo con cura.</p>
        <div className="actions">
          <button type="button" className="button" onClick={() => save(`preventivi-backup-${today()}.json`, new Blob([makeBackup(state)], { type: 'application/json' }))}>Esporta backup</button>
          <label className="button ghost">
            Importa backup
            <input className="sr-only" type="file" accept=".json,application/json" onChange={(event) => { restore(event.target.files?.[0]); event.target.value = ''; }} />
          </label>
        </div>
      </section>
    </>
  );
}
