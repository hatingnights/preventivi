'use client';

// The film section: a tall strip whose scroll drives the 3D scene and the captions over it.
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { motion, useMotionValueEvent, useScroll, useTransform, type MotionValue } from 'motion/react';
import type { ReactNode } from 'react';
import { Component, Fragment, useEffect, useRef, useState } from 'react';
import { CHAPTERS, chapterAt } from '../../lib/film';

const Scene = dynamic(() => import('./Scene'), { ssr: false, loading: () => <div className="film-loading" /> });

// Without WebGL the captions still tell the story.
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}

const NAMES = ['Inizio', 'Scrivi', 'Aggiungi', 'Conta', 'Chiudi'];
// Where each chapter is at its best, used by the dots on the side.
const STOPS = [0, 0.34, 0.57, 0.73, 0.94];

interface CaptionProps { progress: MotionValue<number>; at: number[]; show: number[]; place: string; children: ReactNode }

function Caption({ progress, at, show, place, children }: CaptionProps) {
  const opacity = useTransform(progress, at, show);
  const y = useTransform(progress, at, show.map((value, index) => (value ? 0 : index ? -50 : 50)));
  const visibility = useTransform(opacity, (value) => (value > 0.02 ? 'visible' : 'hidden'));
  return (
    <motion.div className={`caption ${place}`} style={{ opacity, y, visibility }}>
      {children}
    </motion.div>
  );
}

const rise = {
  hidden: { opacity: 0, y: '0.6em', rotateX: -80 },
  shown: (index: number) => ({ opacity: 1, y: 0, rotateX: 0, transition: { delay: 0.25 + index * 0.09, duration: 0.8, ease: [0.2, 0.8, 0.2, 1] as const } }),
};

export function Film({ font }: { font: string }) {
  const section = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const [chapter, setChapter] = useState(0);
  const [active, setActive] = useState(true);
  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end end'] });
  const hint = useTransform(scrollYProgress, [0, 0.05], [1, 0]);
  const bar = useTransform(scrollYProgress, [0, 1], [0, 1]);

  useMotionValueEvent(scrollYProgress, 'change', (value) => {
    progress.current = value;
    setChapter(chapterAt(value));
  });

  // The scene stops drawing once the film is out of sight.
  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting));
    watcher.observe(section.current!);
    return () => watcher.disconnect();
  }, []);

  const go = (index: number) => {
    const node = section.current!;
    window.scrollTo({ top: node.offsetTop + STOPS[index] * (node.offsetHeight - window.innerHeight), behavior: 'smooth' });
  };

  return (
    <section className="film" ref={section} id="inizio">
      <div className="film-view">
        <SceneBoundary><Scene progress={progress} font={font} active={active} /></SceneBoundary>

        <Caption progress={scrollYProgress} at={[0, 0.09, 0.14]} show={[1, 1, 0]} place="left hero-caption">
          <p className="eyebrow">Gratis · Senza account · Codice aperto</p>
          <h1>
            {['Preventivi', 'che', 'fanno', 'dire', 'sì.'].map((word, index) => (
              <Fragment key={word}>
                <span className="word">
                  <motion.span className={index > 2 ? 'accent' : ''} variants={rise} custom={index} initial="hidden" animate="shown">{word}</motion.span>
                </span>{' '}
              </Fragment>
            ))}
          </h1>
          <p className="lead">Scrivi sul foglio, manda il PDF e quando dicono sì trasformalo in fattura. Tutto nel tuo browser.</p>
          <p className="actions">
            <Link className="button large" href="/app/editor/">Crea il tuo preventivo <span aria-hidden="true">→</span></Link>
            <Link className="button large ghost" href="/app/">Apri il gestionale</Link>
          </p>
        </Caption>

        <Caption progress={scrollYProgress} at={[0.19, 0.25, 0.37, 0.41]} show={[0, 1, 1, 0]} place="left">
          <p className="step">01 — Scrivi</p>
          <h2>Scrivi dove leggerai.</h2>
          <p className="lead">Niente moduli: clicchi sul foglio e scrivi. Quello che vedi è quello che il cliente riceve.</p>
        </Caption>

        <Caption progress={scrollYProgress} at={[0.42, 0.47, 0.57, 0.61]} show={[0, 1, 1, 0]} place="right">
          <p className="step">02 — Aggiungi</p>
          <h2>Le voci atterrano.</h2>
          <p className="lead">Dal listino con un clic, o scritte al momento. Le riordini trascinandole.</p>
        </Caption>

        <Caption progress={scrollYProgress} at={[0.62, 0.67, 0.74, 0.78]} show={[0, 1, 1, 0]} place="left">
          <p className="step">03 — Conta</p>
          <h2>Sai quanto è in ballo.</h2>
          <p className="lead">Totale, IVA e ritenuta calcolati da soli. La panoramica somma quello accettato e quello in attesa.</p>
        </Caption>

        <Caption progress={scrollYProgress} at={[0.89, 0.93, 1]} show={[0, 1, 1]} place="bottom">
          <h2>Accettato.</h2>
          <p className="lead">E con un clic diventa fattura.</p>
          <p className="actions">
            <Link className="button large" href="/app/editor/">Crea il preventivo <span aria-hidden="true">→</span></Link>
          </p>
        </Caption>

        <nav className="rail" aria-label="Capitoli">
          {NAMES.map((name, index) => (
            <button key={CHAPTERS[index]} type="button" className={index === chapter ? 'on' : ''} aria-current={index === chapter} onClick={() => go(index)}>
              <span>{name}</span><i />
            </button>
          ))}
        </nav>
        <motion.p className="scroll-hint" style={{ opacity: hint }} aria-hidden="true">
          Scorri<motion.i animate={{ y: [0, 10, 0] }} transition={{ duration: 1.6, repeat: Infinity }}>↓</motion.i>
        </motion.p>
        <motion.div className="film-bar" style={{ scaleX: bar }} aria-hidden="true" />
      </div>
    </section>
  );
}
