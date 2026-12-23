// The saved data and the changes made to it. Everything read from storage or from a backup
// goes through normalizeState, so the app only ever sees known fields of the right type.
import { computeTotals, nextNumber, parseNumber } from './calc.ts';
import type { Client, Item, Party, Profile, Quote, Service, State, Status, Template } from './types.ts';

export const COLORS = ['#f97316', '#2563eb', '#059669', '#7c3aed', '#e11d48', '#27272a'];
export const STATUSES: Status[] = ['bozza', 'inviato', 'accettato', 'rifiutato'];
export const TEMPLATES: Template[] = ['moderno', 'classico', 'minimo'];

const LOGO = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+=*$/;
const BAD_BACKUP = 'Il file non è un backup di Preventivi.';

type Raw = Record<string, unknown>;
const object = (value: unknown): Raw => (value && typeof value === 'object' && !Array.isArray(value) ? (value as Raw) : {});
const array = (value: unknown, max: number): unknown[] => (Array.isArray(value) ? value.slice(0, max) : []);
const text = (value: unknown): string => {
  if (typeof value === 'string') return value.slice(0, 5000);
  return Number.isFinite(value) ? String(value) : '';
};
const oneOf = <T extends string>(value: unknown, allowed: T[], fallback: T): T =>
  (allowed.includes(value as T) ? (value as T) : fallback);

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const emptyItem = (): Item => ({ id: newId(), description: '', quantity: '1', price: '', vat: '22', discount: '' });
export const emptyParty = (): Party => ({ name: '', address: '', vatId: '', email: '', phone: '' });
export const emptyState = (): State => ({ profile: { ...emptyParty(), iban: '', logo: '' }, clients: [], services: [], quotes: [] });

function normalizeItem(raw: unknown): Item {
  const item = object(raw);
  return {
    id: text(item.id) || newId(),
    description: text(item.description),
    quantity: text(item.quantity),
    price: text(item.price),
    vat: text(item.vat) || '22',
    discount: text(item.discount),
  };
}

function normalizeParty(raw: unknown): Party {
  const party = object(raw);
  return {
    name: text(party.name),
    address: text(party.address),
    vatId: text(party.vatId),
    email: text(party.email),
    phone: text(party.phone),
  };
}

function normalizeProfile(raw: unknown): Profile {
  const profile = object(raw);
  const logo = typeof profile.logo === 'string' && profile.logo.length < 1_500_000 && LOGO.test(profile.logo)
    ? profile.logo
    : '';
  return { ...normalizeParty(profile), iban: text(profile.iban), logo };
}

const normalizeClient = (raw: unknown): Client => ({ id: text(object(raw).id) || newId(), ...normalizeParty(raw) });

function normalizeService(raw: unknown): Service {
  const service = object(raw);
  return {
    id: text(service.id) || newId(),
    description: text(service.description),
    price: text(service.price),
    vat: text(service.vat) || '22',
  };
}

function normalizeQuote(raw: unknown): Quote {
  const quote = object(raw);
  const items = array(quote.items, 500).map(normalizeItem);
  const color = text(quote.color);
  return {
    id: text(quote.id) || newId(),
    number: text(quote.number),
    date: text(quote.date),
    validDays: quote.validDays === undefined ? '30' : text(quote.validDays),
    status: oneOf(quote.status, STATUSES, 'bozza'),
    client: normalizeParty(quote.client),
    subject: text(quote.subject),
    items: items.length ? items : [emptyItem()],
    regime: quote.regime === 'forfettario' ? 'forfettario' : 'ordinario',
    discount: text(quote.discount),
    withholding: text(quote.withholding),
    payment: text(quote.payment),
    notes: text(quote.notes),
    template: oneOf(quote.template, TEMPLATES, 'moderno'),
    color: /^#[0-9a-f]{6}$/i.test(color) ? color : COLORS[0],
    updatedAt: Number.isFinite(quote.updatedAt) ? (quote.updatedAt as number) : 0,
  };
}

export function normalizeState(raw: unknown): State {
  const state = object(raw);
  return {
    profile: normalizeProfile(state.profile),
    clients: array(state.clients, 5000).map(normalizeClient),
    services: array(state.services, 5000).map(normalizeService),
    quotes: array(state.quotes, 5000).map(normalizeQuote),
  };
}

const freeNumber = (state: State, today: string) =>
  nextNumber(state.quotes.map((quote) => quote.number), Number(today.slice(0, 4)));

// A new quote starts from the habits of the one changed last.
export function newQuote(state: State, today: string): Quote {
  const last = [...state.quotes].sort((a, b) => b.updatedAt - a.updatedAt)[0];
  return normalizeQuote({
    number: freeNumber(state, today),
    date: today,
    regime: last?.regime,
    withholding: last?.withholding,
    payment: last?.payment,
    template: last?.template,
    color: last?.color,
  });
}

export function duplicateQuote(state: State, source: Quote, today: string): Quote {
  return {
    ...source,
    id: newId(),
    number: freeNumber(state, today),
    date: today,
    status: 'bozza',
    client: { ...source.client },
    items: source.items.map((item) => ({ ...item, id: newId() })),
    updatedAt: 0,
  };
}

export const hasContent = (quote: Quote) => Boolean(quote.client.name.trim() || quote.subject.trim()
  || quote.items.some((item) => item.description.trim() || parseNumber(item.price) > 0));

export function upsert<T extends { id: string }>(list: T[], record: T): T[] {
  return list.some((other) => other.id === record.id)
    ? list.map((other) => (other.id === record.id ? record : other))
    : [...list, record];
}

export const removeById = <T extends { id: string }>(list: T[], id: string): T[] => list.filter((other) => other.id !== id);

export const makeBackup = (state: State) => JSON.stringify({ app: 'preventivi', version: 2, ...state }, null, 2);

export function parseBackup(source: string): State {
  let data: unknown;
  try {
    data = JSON.parse(source);
  } catch {
    throw new Error(BAD_BACKUP);
  }
  if (object(data).app !== 'preventivi' || !Array.isArray(object(data).quotes)) throw new Error(BAD_BACKUP);
  return normalizeState(data);
}

export function mergeStates(mine: State, theirs: State): State {
  return {
    profile: Object.values(theirs.profile).some(Boolean) ? theirs.profile : mine.profile,
    clients: theirs.clients.reduce(upsert, mine.clients),
    services: theirs.services.reduce(upsert, mine.services),
    quotes: theirs.quotes.reduce(upsert, mine.quotes),
  };
}

export function stats(quotes: Quote[]) {
  const of = (status: Status) => quotes.filter((quote) => quote.status === status);
  const value = (status: Status) => of(status).reduce((total, quote) => total + computeTotals(quote).total, 0);
  const decided = of('accettato').length + of('rifiutato').length;
  return {
    accepted: value('accettato'),
    pending: value('inviato'),
    drafts: of('bozza').length,
    rate: decided ? Math.round((of('accettato').length / decided) * 100) : null,
  };
}

// Records whose label contains what is being typed, for the autocomplete lists.
export function suggest<T>(list: T[], query: string, label: (record: T) => string): T[] {
  const wanted = query.trim().toLowerCase();
  if (!wanted) return [];
  return list
    .filter((record) => label(record).toLowerCase().includes(wanted) && label(record).toLowerCase() !== wanted)
    .slice(0, 6);
}
