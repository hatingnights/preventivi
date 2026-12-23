<div align="center">

<img src="https://readme-typing-svg.demolab.com?font=JetBrains+Mono&weight=500&size=28&duration=3500&pause=1200&color=F97316&center=true&vCenter=true&width=700&lines=preventivi.;Scrivi+sul+foglio%2C+scarica+il+PDF.;I+dati+restano+nel+tuo+browser." />

<p>
  <img src="https://img.shields.io/badge/Next.js-16-F97316?style=flat-square" />
  <img src="https://img.shields.io/badge/React%20%7C%20TypeScript%20%7C%20Three.js-181818?style=flat-square" />
  <img src="https://img.shields.io/badge/License-MIT-5865F2?style=flat-square" />
</p>

</div>

<br />

## Panoramica

**preventivi** è un gestionale di preventivi che gira tutto nel browser. La home è un film 3D che avanza mentre scorri; dietro c'è un'applicazione con editor, archivio, rubrica clienti e listino. Non c'è registrazione, non c'è database e la pagina non invia i tuoi dati a nessuno.

![La home](docs/home.png)

![Il finale del film 3D: il preventivo timbrato](docs/accettato.png)

![L'editor: si scrive direttamente sul foglio](docs/editor.png)

![La panoramica](docs/panoramica.png)

<br />

## Funzioni

- **Editor sul foglio:** clicchi e scrivi dove serve, le voci si riordinano trascinandole
- **PDF con un clic**, con testo selezionabile, in tre stili e con il colore che vuoi
- **Stati** (bozza, inviato, accettato, rifiutato) e totali nella panoramica
- **Rubrica clienti** e **listino** con completamento mentre scrivi
- IVA ordinaria (aliquote diverse sulla stessa offerta) o regime forfettario
- Sconto per voce e sul totale, ritenuta d'acconto
- Numerazione automatica per anno (`2026/001`) e data di validità
- Esporta e importa un backup in un file `.json`
- **Home in 3D** con Three.js: tutti gli oggetti e le immagini sono disegnati dal codice, senza file da scaricare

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
- Il PDF usa i font standard, pensati per le lingue dell'Europa occidentale: emoji e altri alfabeti non compaiono correttamente.
- La home ha bisogno di WebGL. Scarica circa 230 KB di codice all'apertura e altri 310 KB per il 3D; sugli schermi piccoli gli effetti sono ridotti.
- Le animazioni sono sempre attive, anche se il sistema chiede di ridurre il movimento.
- Un preventivo non è un documento fiscale. Per IVA, ritenute e diciture verifica con il tuo commercialista. Cassa previdenziale e rivalsa INPS non sono gestite.

<br />

## Sviluppo

```
app/              le pagine: home e gestionale (app/app/)
components/       editor sul foglio, menu, controlli, salvataggio
components/film/  la scena 3D della home
lib/              calcoli, dati, contenuto del preventivo, PDF e regia del film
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
