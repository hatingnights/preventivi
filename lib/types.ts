export type Status = 'bozza' | 'inviato' | 'accettato' | 'rifiutato';
export type Template = 'moderno' | 'classico' | 'minimo';
export type Regime = 'ordinario' | 'forfettario';

export interface Item { id: string; description: string; quantity: string; price: string; vat: string; discount: string }
export interface Party { name: string; address: string; vatId: string; email: string; phone: string }
export interface Client extends Party { id: string }
export interface Service { id: string; description: string; price: string; vat: string }
export interface Profile extends Party { iban: string; logo: string }

export interface Quote {
  id: string;
  number: string;
  date: string;
  validDays: string;
  status: Status;
  client: Party;
  subject: string;
  items: Item[];
  regime: Regime;
  discount: string;
  withholding: string;
  payment: string;
  notes: string;
  template: Template;
  color: string;
  updatedAt: number;
}

export interface State { profile: Profile; clients: Client[]; services: Service[]; quotes: Quote[] }
