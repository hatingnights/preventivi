import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Providers } from './providers';
import './globals.css';

export const metadata: Metadata = {
  title: 'preventivi · preventivi e fatture senza account',
  description: 'Preventivi e fatture scrivendo direttamente sul foglio: PDF e XML per lo SdI, clienti, listino e scadenze. I dati restano nel tuo browser.',
};

export const viewport: Viewport = { themeColor: '#0d0c0b' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="it" data-scroll-behavior="smooth">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
