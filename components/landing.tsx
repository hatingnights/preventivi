'use client';

// The moving parts of the home page, outside the 3D film.
import Link from 'next/link';
import { motion, useMotionValueEvent, useScroll, useSpring, useTransform, useVelocity } from 'motion/react';
import type { ReactNode } from 'react';
import { useRef, useState } from 'react';

export function TopBar() {
  const { scrollY } = useScroll();
  const [solid, setSolid] = useState(false);
  useMotionValueEvent(scrollY, 'change', (y) => setSolid(y > 20));

  return (
    <motion.header className={solid ? 'top solid' : 'top'} initial={{ y: -80 }} animate={{ y: 0 }} transition={{ delay: 0.2, type: 'spring', stiffness: 130, damping: 18 }}>
      <a className="brand" href="#inizio">preventivi<span>.</span></a>
      <nav aria-label="Sezioni">
        <a href="#funzioni">Funzioni</a>
        <a href="#domande">Domande</a>
        <a href="https://github.com/hatingnights/preventivi" target="_blank" rel="noopener">Codice</a>
      </nav>
      <Link className="button small" href="/app/">Apri il gestionale</Link>
    </motion.header>
  );
}

export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 60, rotateX: 25 }}
      whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.8, delay, ease: [0.2, 0.8, 0.2, 1] }}
      style={{ transformPerspective: 900 }}
    >
      {children}
    </motion.div>
  );
}

const WORDS = ['Scrivi', 'Invia', 'Accettato', 'Fattura'];

function Track({ reverse }: { reverse?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const x = useTransform(scrollYProgress, [0, 1], reverse ? ['-32%', '-6%'] : ['-6%', '-32%']);
  return (
    <div className="track" ref={ref}>
      <motion.div style={{ x }}>
        {[0, 1, 2].map((copy) => (reverse ? [...WORDS.slice(2), ...WORDS.slice(0, 2)] : WORDS).map((word) => (
          <span key={`${copy}-${word}`} className={word === 'Accettato' ? 'hot' : ''}>{word}<i>✦</i></span>
        )))}
      </motion.div>
    </div>
  );
}

// Two bands of words that slide with the scroll and bend with its speed.
export function Marquee() {
  const { scrollY } = useScroll();
  const speed = useSpring(useVelocity(scrollY), { stiffness: 200, damping: 40 });
  const skewX = useTransform(speed, [-2500, 0, 2500], [10, 0, -10]);
  return (
    <motion.div className="marquee" style={{ skewX }} aria-hidden="true">
      <Track />
      <Track reverse />
    </motion.div>
  );
}
