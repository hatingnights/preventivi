'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { Toast } from './ui';

const LINKS = [
  ['/app/', '◧', 'Panoramica'],
  ['/app/preventivi/', '▤', 'Preventivi'],
  ['/app/fatture/', '€', 'Fatture'],
  ['/app/clienti/', '☺', 'Clienti'],
  ['/app/listino/', '≡', 'Listino'],
  ['/app/impostazioni/', '⚙', 'La tua attività'],
];

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const current = path.endsWith('/') ? path : `${path}/`;

  return (
    <div className="shell">
      <aside className="side">
        <Link className="brand" href="/">preventivi<span>.</span></Link>
        <Link className="button new" href="/app/editor/"><span>+ Nuovo<span className="wide-only"> preventivo</span></span></Link>
        <nav aria-label="Gestionale">
          {LINKS.map(([href, icon, label]) => (
            <Link key={href} href={href} className={current === href ? 'active' : ''} aria-current={current === href ? 'page' : undefined}>
              {current === href ? <motion.span layoutId="here" className="here" transition={{ type: 'spring', stiffness: 380, damping: 32 }} /> : null}
              <i aria-hidden="true">{icon}</i>
              <span>{label}</span>
            </Link>
          ))}
        </nav>
        <p className="side-note">I dati restano in questo browser.</p>
      </aside>
      <main className="content">{children}</main>
      <Toast />
    </div>
  );
}
