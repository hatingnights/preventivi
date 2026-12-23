export type DocKind = 'preventivo' | 'fattura';
export type Status = 'bozza' | 'inviato' | 'accettato' | 'rifiutato' | 'pagato';
export type Template = 'moderno' | 'classico' | 'minimo';
export type Regime = 'ordinario' | 'forfettario';

export interface Item { id: string; description: string; quantity: string; price: string; vat: string; discount: string }

export interface Party {
  name: string;
  address: string;
  zip: string;
  city: string;
  province: string;
  country: string;
  vatId: string;
  taxCode: string;
  // How the electronic invoice reaches this party.
  sdiCode: string;
  pec: string;
  email: string;
  phone: string;
}

export interface Client extends Party { id: string }
export interface Service { id: string; description: string; price: string; vat: string }
export interface Profile extends Party { iban: string; logo: string }

// A quote or an invoice: they share everything but a few fields.
export interface Quote {
  id: string;
  kind: DocKind;
  number: string;
  date: string;
  validDays: string;
  dueDate: string;
  status: Status;
  client: Party;
  subject: string;
  items: Item[];
  regime: Regime;
  discount: string;
  withholding: string;
  // VAT nature of the lines at 0%, needed by the electronic invoice.
  zeroNature: string;
  paymentMethod: string;
  payment: string;
  notes: string;
  template: Template;
  color: string;
  updatedAt: number;
}

export interface State { profile: Profile; clients: Client[]; services: Service[]; quotes: Quote[] }
