<div align="center">

<img src="https://readme-typing-svg.demolab.com?font=JetBrains+Mono&weight=500&size=28&duration=3500&pause=1200&color=F97316&center=true&vCenter=true&width=700&lines=preventivi.;Dal+preventivo+alla+fattura.;I+dati+restano+nel+tuo+browser." />

<p>
  <img src="https://img.shields.io/badge/Next.js-16-F97316?style=flat-square" />
  <img src="https://img.shields.io/badge/React%20%7C%20TypeScript%20%7C%20Three.js-181818?style=flat-square" />
  <img src="https://img.shields.io/badge/License-MIT-5865F2?style=flat-square" />
</p>

</div>

<br />

## Panoramica

**preventivi** è un gestionale di preventivi e fatture che gira tutto nel browser. La home è un film 3D che avanza mentre scorri; dietro c'è un'applicazione con editor, fatture, rubrica clienti e listino. Non c'è registrazione, non c'è database e la pagina non invia i tuoi dati a nessuno.

![La home](docs/home.png)

![Il finale del film 3D: il preventivo timbrato](docs/accettato.png)

![L'editor: si scrive direttamente sul foglio](docs/editor.png)

![Una fattura, con il suo XML per lo SdI](docs/fattura.png)

![La panoramica](docs/panoramica.png)

<br />

## Funzioni

**Preventivi e fatture**
- Editor sul foglio: clicchi e scrivi dove serve, le voci si riordinano trascinandole
- Da preventivo accettato a fattura con un clic
- PDF con testo selezionabile, in tre stili e con il colore che vuoi
- IVA ordinaria (aliquote diverse sullo stesso documento) o regime forfettario
- Sconto per voce e sul totale, ritenuta d'acconto
- Numerazione separata per preventivi e fatture, che riparte ogni anno

**Fattura elettronica**
- File XML in formato FatturaPA (`FPR12`), per clienti con partita IVA, privati ed esteri
- Elenco di quello che manca prima di poter scaricare il file
- Bollo virtuale da 2 € sopra 77,47 € non soggetti a IVA

**Gestione**
- Stati (bozza, inviato, accettato, pagato), scadenze e fatture scadute
- Totali accettati, in attesa, incassati e da incassare
- Rubrica clienti e listino con completamento mentre scrivi
- Esporta e importa un backup in un file `.json`

<br />

## Fattura elettronica: cosa sapere

In Italia la fattura vale quando il file XML passa dal **Sistema di Interscambio (SdI)**. Il sito crea il file, **l'invio resta a te**: dal portale *Fatture e Corrispettivi* dell'Agenzia delle Entrate, via PEC o tramite un intermediario. Il PDF è solo una copia di cortesia.

I file di prova sono stati validati contro gli schemi ufficiali `v1.2.3` e `v1.2.4` (in vigore dall'11 gennaio 2027). I controlli che lo SdI fa dopo lo schema **non sono stati provati con un invio reale**: controlla l'esito delle prime fatture.

Non sono gestiti: fatture alla Pubblica Amministrazione, note di credito, cassa previdenziale, rivalsa INPS, pagamenti a rate, bollo addebitato al cliente e firma digitale. La conservazione delle fatture per i termini di legge non la fa il sito.

<br />

## Avvio in locale

Serve [Node.js](https://nodejs.org) 22.18 o successivo.

```bash
npm install
npm run dev
```

Poi apri `http://localhost:3000`.

Per provare la versione da pubblicare, con le stesse intestazioni di sicurezza di Vercel:

```bash
npm run build
npm run preview
```

<br />

## Pubblicazione

Su **Vercel**: *Add New → Project*, importa il repository e premi *Deploy*. Next.js viene riconosciuto da solo e le intestazioni di sicurezza sono in `vercel.json`. Secondo i [termini di Vercel](https://vercel.com/legal/terms) il piano Hobby è riservato all'uso personale o non commerciale.

È un sito statico: dopo la build si può pubblicare anche la sola cartella `out`.

<br />

## Privacy e limiti

- I dati sono salvati nel `localStorage` di quel browser. Se cancelli i dati di navigazione li perdi: **esporta un backup** ogni tanto.
- Non c'è sincronizzazione tra dispositivi: per spostarti usa esporta e importa.
- Il file di backup contiene i dati tuoi e dei tuoi clienti: conservalo con cura.
- Il PDF e l'XML usano i caratteri dell'Europa occidentale: emoji e altri alfabeti non compaiono.
- La home ha bisogno di WebGL. Scarica circa 230 KB di codice all'apertura e altri 310 KB per il 3D; sugli schermi piccoli gli effetti sono ridotti.
- Le animazioni sono sempre attive, anche se il sistema chiede di ridurre il movimento.
- Per IVA, ritenute, nature e diciture verifica con il tuo commercialista.

<br />

## Sviluppo

```
app/              le pagine: home e gestionale (app/app/)
components/       editor sul foglio, liste, menu, controlli, salvataggio
components/film/  la scena 3D della home
lib/              calcoli, dati, contenuto del documento, PDF, XML e regia del film
test/             test di lib/
```

```bash
npm test
```

Three.js è fermo alla versione 0.187 perché `postprocessing` non supporta ancora la 0.188.

<br />

<div align="center">
<sub>Designed & developed by hatingnights · Rage Studios · MIT License</sub>
</div>
