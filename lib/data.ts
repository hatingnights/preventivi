// The saved data and the changes made to it. Everything read from storage or from a backup
// goes through normalizeState, so the app only ever sees known fields of the right type.
import { addDays, computeTotals, nextNumber, parseNumber } from './calc.ts';
import type { Client, DocKind, Item, Party, Profile, Quote, Service, State, Status, Template } from './types.ts';

export const COLORS = ['#f97316', '#2563eb', '#059669', '#7c3aed', '#e11d48', '#27272a'];
export const STATUSES: Record<DocKind, Status[]> = {
  preventivo: ['bozza', 'inviato', 'accettato', 'rifiutato'],
  fattura: ['bozza', 'inviato', 'pagato'],
};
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
export const emptyParty = (): Party => ({
  name: '', address: '', zip: '', city: '', province: '', country: 'IT', vatId: '', taxCode: '', sdiCode: '', pec: '', email: '', phone: '',
});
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
  const empty = emptyParty();
  return Object.fromEntries(Object.entries(empty).map(([key, fallback]) => [key, text(party[key]) || fallback])) as unknown as Party;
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
  const kind: DocKind = quote.kind === 'fattura' ? 'fattura' : 'preventivo';
  return {
    id: text(quote.id) || newId(),
    kind,
    number: text(quote.number),
    date: text(quote.date),
    validDays: quote.validDays === undefined ? '30' : text(quote.validDays),
    dueDate: text(quote.dueDate),
    status: oneOf(quote.status, STATUSES[kind], 'bozza'),
    client: normalizeParty(quote.client),
    subject: text(quote.subject),
    items: items.length ? items : [emptyItem()],
    regime: quote.regime === 'forfettario' ? 'forfettario' : 'ordinario',
    discount: text(quote.discount),
    withholding: text(quote.withholding),
    zeroNature: text(quote.zeroNature),
    paymentMethod: text(quote.paymentMethod) || 'MP05',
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

// Quotes and invoices are numbered separately.
const freeNumber = (state: State, today: string, kind: DocKind) =>
  nextNumber(state.quotes.filter((doc) => doc.kind === kind).map((doc) => doc.number), Number(today.slice(0, 4)));

// A new document starts from the habits of the one changed last.
export function newQuote(state: State, today: string, kind: DocKind = 'preventivo'): Quote {
  const last = [...state.quotes].sort((a, b) => b.updatedAt - a.updatedAt)[0];
  return normalizeQuote({
    kind,
    number: freeNumber(state, today, kind),
    date: today,
    dueDate: kind === 'fattura' ? addDays(today, 30) : '',
    regime: last?.regime,
    withholding: last?.withholding,
    zeroNature: last?.zeroNature,
    paymentMethod: last?.paymentMethod,
    payment: last?.payment,
    template: last?.template,
    color: last?.color,
  });
}

function copyAs(state: State, source: Quote, today: string, kind: DocKind): Quote {
  return {
    ...source,
    id: newId(),
    kind,
    number: freeNumber(state, today, kind),
    date: today,
    dueDate: kind === 'fattura' ? addDays(today, 30) : '',
    status: 'bozza',
    client: { ...source.client },
    items: source.items.map((item) => ({ ...item, id: newId() })),
    updatedAt: 0,
  };
}

export const duplicateQuote = (state: State, source: Quote, today: string) => copyAs(state, source, today, source.kind);
export const invoiceFromQuote = (state: State, quote: Quote, today: string) => copyAs(state, quote, today, 'fattura');

export const hasContent = (quote: Quote) => Boolean(quote.client.name.trim() || quote.subject.trim()
  || quote.items.some((item) => item.description.trim() || parseNumber(item.price) > 0));

export function upsert<T extends { id: string }>(list: T[], record: T): T[] {
  return list.some((other) => other.id === record.id)
    ? list.map((other) => (other.id === record.id ? record : other))
    : [...list, record];
}

export const removeById = <T extends { id: string }>(list: T[], id: string): T[] => list.filter((other) => other.id !== id);

export const makeBackup = (state: State) => JSON.stringify({ app: 'preventivi', version: 3, ...state }, null, 2);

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
    profile: Object.entries(theirs.profile).some(([key, value]) => key !== 'country' && value) ? theirs.profile : mine.profile,
    clients: theirs.clients.reduce(upsert, mine.clients),
    services: theirs.services.reduce(upsert, mine.services),
    quotes: theirs.quotes.reduce(upsert, mine.quotes),
  };
}

export const isOverdue = (doc: Quote, today: string) =>
  doc.kind === 'fattura' && doc.status === 'inviato' && doc.dueDate !== '' && doc.dueDate < today;

export function stats(docs: Quote[], today: string) {
  const of = (kind: DocKind, status: Status) => docs.filter((doc) => doc.kind === kind && doc.status === status);
  const sum = (list: Quote[], amount: 'total' | 'due') => list.reduce((total, doc) => total + computeTotals(doc)[amount], 0);
  const accepted = of('preventivo', 'accettato');
  const decided = accepted.length + of('preventivo', 'rifiutato').length;
  return {
    accepted: sum(accepted, 'total'),
    pending: sum(of('preventivo', 'inviato'), 'total'),
    drafts: docs.filter((doc) => doc.status === 'bozza').length,
    rate: decided ? Math.round((accepted.length / decided) * 100) : null,
    // For invoices what matters is the money that comes in: net of withholding.
    paid: sum(of('fattura', 'pagato'), 'due'),
    toCollect: sum(of('fattura', 'inviato'), 'due'),
    overdue: docs.filter((doc) => isOverdue(doc, today)).length,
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
