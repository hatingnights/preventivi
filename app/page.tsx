import { Bricolage_Grotesque } from 'next/font/google';
import Link from 'next/link';
import { Bento } from '../components/Bento';
import { Film } from '../components/film/Film';
import { Marquee, Reveal, TopBar } from '../components/landing';
import './landing.css';

// Downloaded when the site is built and served with it: visitors make no request to Google.
const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--display' });

const QUESTIONS = [
  ['È davvero gratis?', 'Sì. Non ci sono piani a pagamento né registrazione, e il codice è pubblicato con licenza MIT.'],
  ['Dove finiscono i miei dati?', 'Nella memoria del browser che stai usando. Se cancelli i dati di navigazione li perdi, quindi ogni tanto esporta un backup.'],
  ['La fattura che creo qui è valida?', 'Il sito genera il file XML nel formato dello SdI, controllato sullo schema ufficiale. La fattura vale quando quel file passa dal Sistema di Interscambio: lo invii tu dal portale Fatture e Corrispettivi, via PEC o con un intermediario. Il PDF è solo una copia di cortesia.'],
  ['Il preventivo vale come fattura?', 'No, non è un documento fiscale. Lo trasformi in fattura con un clic quando il cliente accetta. Per IVA, ritenute e diciture chiedi conferma al tuo commercialista.'],
  ['Funziona da telefono?', 'Sì, la pagina si adatta allo schermo e il PDF si scarica direttamente.'],
];

export default function Home() {
  return (
    <div className={`${display.variable} landing`}>
      <TopBar />
      <main>
        <Film font={display.style.fontFamily} />

        <Marquee />

        <section className="block" id="funzioni">
          <Reveal className="block-head">
            <p className="step">Il gestionale</p>
            <h2>Dal preventivo alla fattura.</h2>
          </Reveal>
          <Bento />
        </section>

        <section className="block faq" id="domande">
          <Reveal className="block-head">
            <p className="step">Domande</p>
            <h2>Prima di iniziare.</h2>
          </Reveal>
          <div>
            {QUESTIONS.map(([question, answer], index) => (
              <Reveal key={question} delay={index * 0.08}>
                <details>
                  <summary>{question}<i aria-hidden="true">+</i></summary>
                  <p>{answer}</p>
                </details>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="closing">
          <div className="orbit" aria-hidden="true"><i /><i /><i /></div>
          <Reveal><h2>Il prossimo <em>sì</em><br />comincia da qui.</h2></Reveal>
          <Reveal delay={0.15}>
            <Link className="button large" href="/app/editor/">Crea il tuo preventivo <span aria-hidden="true">→</span></Link>
          </Reveal>
        </section>
      </main>

      <footer className="foot">
        <p><span className="brand">preventivi<span>.</span></span> Designed &amp; developed by hatingnights · Rage Studios · MIT License</p>
        <p><a href="https://github.com/hatingnights/preventivi" target="_blank" rel="noopener">Codice sorgente</a></p>
      </footer>
    </div>
  );
}
