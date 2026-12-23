'use client';

// The features, each shown working: small live demos instead of a list of claims.
import { motion, useInView, useMotionValue, useSpring } from 'motion/react';
import type { PointerEvent, ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';

// Counts 0, 1, 2… while the card is on screen.
function useTick(ms: number) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { amount: 0.3 });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!seen) return;
    const timer = setInterval(() => setTick((value) => value + 1), ms);
    return () => clearInterval(timer);
  }, [seen, ms]);
  return { ref, tick };
}

// A card that leans towards the pointer and lights up under it.
function Card({ className, title, text, children }: { className: string; title: string; text: string; children: ReactNode }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateX = useSpring(x, { stiffness: 150, damping: 18 });
  const rotateY = useSpring(y, { stiffness: 150, damping: 18 });

  const move = (event: PointerEvent<HTMLElement>) => {
    const node = event.currentTarget;
    const box = node.getBoundingClientRect();
    const across = (event.clientX - box.left) / box.width;
    const down = (event.clientY - box.top) / box.height;
    node.style.setProperty('--mx', `${across * 100}%`);
    node.style.setProperty('--my', `${down * 100}%`);
    x.set((0.5 - down) * 7);
    y.set((across - 0.5) * 7);
  };

  return (
    <motion.article
      className={`card ${className}`}
      onPointerMove={move}
      onPointerLeave={() => { x.set(0); y.set(0); }}
      initial={{ opacity: 0, y: 70, scale: 0.94 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
      style={{ rotateX, rotateY, transformPerspective: 1100 }}
    >
      <div className="demo" aria-hidden="true">{children}</div>
      <h3>{title}</h3>
      <p>{text}</p>
    </motion.article>
  );
}

const LINES = [['Rifacimento del sito', '1.800,00 €'], ['Servizio fotografico', '450,00 €'], ['Assistenza di un anno', '600,00 €']];

function TypingDemo() {
  const { ref, tick } = useTick(70);
  const hold = 28;
  const cycle = LINES.reduce((sum, [name]) => sum + name.length, 0) + hold;
  let left = tick % cycle;
  return (
    <div className="mini-sheet" ref={ref}>
      <div className="mini-head"><b>PREVENTIVO</b><span>n. 2026/015</span></div>
      {LINES.map(([name, price]) => {
        const shown = name.slice(0, Math.max(0, left));
        const writing = left >= 0 && left < name.length;
        const done = left >= name.length;
        left -= name.length;
        return (
          <div className="mini-row" key={name}>
            <span>{shown}{writing ? <i className="caret" /> : null}</span>
            <motion.b animate={{ opacity: done ? 1 : 0, scale: done ? 1 : 0.6 }}>{price}</motion.b>
          </div>
        );
      })}
    </div>
  );
}

const STATES = [['Bozza', 'bozza'], ['Inviato', 'inviato'], ['Accettato', 'accettato']];

function StatusDemo() {
  const { ref, tick } = useTick(1300);
  const now = tick % STATES.length;
  return (
    <div className="mini-status" ref={ref}>
      {STATES.map(([label, tone], index) => (
        <motion.div key={label} className={`pill ${tone}`} animate={{ opacity: index <= now ? 1 : 0.3, x: index === now ? 16 : 0, scale: index === now ? 1.1 : 1 }} transition={{ type: 'spring', stiffness: 220, damping: 16 }}>
          {index <= now ? '✓ ' : ''}{label}
        </motion.div>
      ))}
    </div>
  );
}

const MONTHS = [34, 52, 41, 68, 57, 92];

function ChartDemo() {
  return (
    <div className="mini-chart">
      {MONTHS.map((height, index) => (
        <motion.i
          key={height}
          initial={{ height: '6%' }}
          whileInView={{ height: `${height}%` }}
          viewport={{ once: false, amount: 0.6 }}
          transition={{ delay: index * 0.09, type: 'spring', stiffness: 130, damping: 14 }}
          className={index === MONTHS.length - 1 ? 'last' : ''}
        />
      ))}
    </div>
  );
}

const TINTS = ['#f97316', '#2563eb', '#059669', '#7c3aed', '#e11d48'];

function StylesDemo() {
  const { ref, tick } = useTick(1500);
  return (
    <div className="mini-styles" ref={ref} style={{ '--tint': TINTS[tick % TINTS.length] } as never}>
      {['moderno', 'classico', 'minimo'].map((style) => (
        <div key={style} className={`page ${style}`}><b /><i /><i /><i /><em /></div>
      ))}
    </div>
  );
}

function ListDemo() {
  const { ref, tick } = useTick(220);
  const step = tick % 20;
  const typed = 'svil'.slice(0, Math.min(4, step));
  return (
    <div className="mini-list" ref={ref}>
      <div className="mini-input">{step > 9 ? 'Sviluppo sito (5 pagine)' : typed}<i className="caret" /></div>
      <motion.div className="mini-option" animate={{ opacity: step >= 2 && step <= 9 ? 1 : 0, y: step >= 2 && step <= 9 ? 0 : -12 }}>
        <span>Sviluppo sito (5 pagine)</span><b>1.400 €</b>
      </motion.div>
    </div>
  );
}

// A quote that turns into an invoice and gets its XML.
function InvoiceDemo() {
  const { ref, tick } = useTick(1800);
  const invoiced = tick % 2 === 1;
  return (
    <div className="mini-flip" ref={ref}>
      <motion.div className="face" animate={{ rotateY: invoiced ? 180 : 0 }} transition={{ duration: 0.7, ease: [0.3, 0.8, 0.3, 1] }}>
        <div className="front"><b>PREVENTIVO</b><i /><i /><em>✓ accettato</em></div>
        <div className="back"><b>FATTURA</b><i /><i /><em>2.604,70 €</em></div>
      </motion.div>
      <motion.span className="xml" animate={{ opacity: invoiced ? 1 : 0, x: invoiced ? 0 : -24, scale: invoiced ? 1 : 0.7 }} transition={{ delay: invoiced ? 0.45 : 0 }}>XML ✓</motion.span>
    </div>
  );
}

function PrivacyDemo() {
  return (
    <div className="mini-privacy">
      {[0, 1, 2].map((ring) => (
        <motion.i key={ring} animate={{ scale: [0.6, 1.9], opacity: [0.7, 0] }} transition={{ duration: 3, repeat: Infinity, delay: ring, ease: 'easeOut' }} />
      ))}
      <motion.span animate={{ rotateY: [0, 360] }} transition={{ duration: 7, repeat: Infinity, ease: 'linear' }}>
        <svg viewBox="0 0 24 24" width="66" height="66" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <rect x="4" y="10" width="16" height="11" rx="3" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14.5v2" />
        </svg>
      </motion.span>
    </div>
  );
}

export function Bento() {
  return (
    <div className="bento">
      <Card className="wide tall" title="Il foglio è l’editor" text="Clicchi e scrivi. Importi e totale si aggiornano mentre digiti."><TypingDemo /></Card>
      <Card className="" title="Stati sempre chiari" text="Bozza, inviato, accettato o rifiutato: sai a che punto è ogni preventivo."><StatusDemo /></Card>
      <Card className="" title="Quanto è in ballo" text="La panoramica somma accettati e in attesa e calcola il tasso di accettazione."><ChartDemo /></Card>
      <Card className="" title="Tre stili, ogni colore" text="Moderno, classico o minimo, con il tuo logo in testa."><StylesDemo /></Card>
      <Card className="" title="Listino e rubrica" text="Scrivi le prime lettere e il resto si compila da solo."><ListDemo /></Card>
      <Card className="" title="Dal sì alla fattura" text="Un clic trasforma il preventivo in fattura, con scadenza, stato del pagamento e l’XML per lo SdI."><InvoiceDemo /></Card>
      <Card className="" title="Resta tutto da te" text="Nessun account e nessun server che riceve i tuoi dati. Per cambiare computer esporti un backup in un file."><PrivacyDemo /></Card>
    </div>
  );
}
