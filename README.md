<div align="center">

<img src="https://readme-typing-svg.demolab.com?font=JetBrains+Mono&weight=600&size=30&duration=3000&pause=1100&color=F97316&center=true&vCenter=true&width=760&lines=preventivi.;Preventivi+e+fatture%2C+gratis.;Niente+account.+Niente+da+installare." alt="preventivi. Preventivi e fatture, gratis. Niente account, niente da installare." />

<br />

<a href="https://preventivi-sooty.vercel.app/">
  <img src="https://img.shields.io/badge/%E2%96%B6%20USALO%20SUBITO-preventivi--sooty.vercel.app-F97316?style=for-the-badge&labelColor=181818" height="46" alt="Usalo subito su preventivi-sooty.vercel.app" />
</a>

<p>
  <img src="https://img.shields.io/badge/Prezzo-gratis-F97316?style=flat-square" alt="Gratis" />
  <img src="https://img.shields.io/badge/Account-non%20serve-181818?style=flat-square" alt="Senza account" />
  <img src="https://img.shields.io/badge/Next.js%20%7C%20TypeScript%20%7C%20Three.js-181818?style=flat-square" alt="Next.js, TypeScript, Three.js" />
  <img src="https://img.shields.io/badge/License-MIT-5865F2?style=flat-square" alt="Licenza MIT" />
</p>

<br />

<a href="https://preventivi-sooty.vercel.app/">
  <img src="docs/demo.webp" width="100%" alt="La home: scorrendo, il preventivo si costruisce in 3D fino al timbro Accettato" />
</a>

<sub>La home è un film 3D che avanza mentre scorri. <a href="https://preventivi-sooty.vercel.app/">Provalo dal vivo →</a></sub>

</div>

<br />

## Dal foglio bianco al cliente in tre mosse

| 1 · Apri il link | 2 · Scrivi sul foglio | 3 · Invia |
|:---:|:---:|:---:|
| Niente download, niente registrazione, niente carta di credito | Clicchi dove serve e scrivi: importi, IVA e totale si fanno da soli | Scarichi il **PDF** per il cliente, e per le fatture l'**XML** per lo SdI |

<div align="center">
<br />
<b><a href="https://preventivi-sooty.vercel.app/app/editor/">✎ Crea adesso il tuo primo preventivo</a></b>
&nbsp;&nbsp;·&nbsp;&nbsp;
<a href="https://preventivi-sooty.vercel.app/app/">Apri il gestionale</a>
</div>

<br />

## Perché usarlo

| | |
|---|---|
| **💸 Gratis davvero** | Nessun piano a pagamento e nessun limite di documenti. Il codice è aperto. |
| **🔒 I dati restano tuoi** | Quello che scrivi rimane nel tuo browser: non c'è un database che lo riceva. |
| **🤝 Dal sì alla fattura** | Il preventivo accettato diventa fattura con un clic, con scadenza e stato del pagamento. |
| **🧾 XML per lo SdI** | Il file della fattura elettronica, con l'elenco di quello che manca prima di scaricarlo. |
| **📇 Clienti e listino** | Scrivi due lettere e il resto si compila da solo. |
| **🎨 A tua immagine** | Il tuo logo, tre stili e il colore che preferisci. |

<br />

## Guarda dentro

<table>
  <tr>
    <td width="50%"><img src="docs/editor.png" alt="L'editor di un preventivo" /><br /><sub><b>Editor:</b> si scrive direttamente sul foglio</sub></td>
    <td width="50%"><img src="docs/fattura.png" alt="Una fattura con il pulsante per scaricare l'XML" /><br /><sub><b>Fattura:</b> PDF e XML per lo SdI</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/panoramica.png" alt="La panoramica con gli importi accettati e da incassare" /><br /><sub><b>Panoramica:</b> accettato, in attesa, incassato e scaduto</sub></td>
    <td width="50%"><img src="docs/accettato.png" alt="Il preventivo timbrato nella home 3D" /><br /><sub><b>Home:</b> il finale del film 3D</sub></td>
  </tr>
</table>

<br />

## Domande veloci

<details>
<summary><b>Devo installare o compilare qualcosa?</b></summary>
<br />
No. Apri <a href="https://preventivi-sooty.vercel.app/">preventivi-sooty.vercel.app</a> e lo usi. Le istruzioni più sotto servono solo a chi vuole modificare il codice.
</details>

<details>
<summary><b>Dove finiscono i miei dati?</b></summary>
<br />
Nella memoria del browser che stai usando. Se cancelli i dati di navigazione li perdi, quindi ogni tanto vai in <i>La tua attività</i> e premi <b>Esporta backup</b>. Lo stesso file serve per passare a un altro computer.
</details>

<details>
<summary><b>Funziona dal telefono?</b></summary>
<br />
Sì, le pagine si adattano allo schermo. I dati però non si sincronizzano tra telefono e computer: si spostano con il backup.
</details>

<details>
<summary><b>La fattura che creo è valida?</b></summary>
<br />
Vale quando il file XML passa dal Sistema di Interscambio. Il sito lo crea, l'invio lo fai tu. Leggi la sezione qui sotto.
</details>

<br />

## Fattura elettronica: cosa sapere

Il file XML va inviato allo **SdI** dal portale *Fatture e Corrispettivi* dell'Agenzia delle Entrate, via PEC o tramite un intermediario. Il PDF è solo una copia di cortesia.

I file di prova sono stati validati contro gli schemi ufficiali `v1.2.3` e `v1.2.4` (in vigore dall'11 gennaio 2027). I controlli che lo SdI fa dopo lo schema **non sono stati provati con un invio reale**: controlla l'esito delle prime fatture.

Non sono gestiti: fatture alla Pubblica Amministrazione, note di credito, cassa previdenziale, rivalsa INPS, pagamenti a rate, bollo addebitato al cliente e firma digitale. La conservazione delle fatture per i termini di legge non la fa il sito. Per IVA, ritenute, nature e diciture verifica con il tuo commercialista.

<br />

## Per sviluppatori

Vuoi una copia tutta tua online? Un clic:

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fhatingnights%2Fpreventivi)

Secondo i [termini di Vercel](https://vercel.com/legal/terms) il piano Hobby è riservato all'uso personale o non commerciale.

In locale serve [Node.js](https://nodejs.org) 22.18 o successivo:

```bash
npm install
npm run dev      # http://localhost:3000
npm test
npm run build    # sito statico nella cartella out
npm run preview  # la build, con le stesse intestazioni di sicurezza di Vercel
```

```
app/              le pagine: home e gestionale (app/app/)
components/       editor sul foglio, liste, menu, controlli, salvataggio
components/film/  la scena 3D della home
lib/              calcoli, dati, contenuto del documento, PDF, XML e regia del film
test/             test di lib/
```

Three.js è fermo alla versione 0.187 perché `postprocessing` non supporta ancora la 0.188.

<br />

## Limiti da conoscere

- Il PDF e l'XML usano i caratteri dell'Europa occidentale: emoji e altri alfabeti non compaiono.
- La home ha bisogno di WebGL. Scarica circa 230 KB di codice all'apertura e altri 310 KB per il 3D; sugli schermi piccoli gli effetti sono ridotti.
- Le animazioni sono sempre attive, anche se il sistema chiede di ridurre il movimento.

<br />

<div align="center">

### Ti è utile?

Lascia una ⭐ al repository e manda il link a chi fa ancora i preventivi a mano.

<a href="https://preventivi-sooty.vercel.app/">
  <img src="https://img.shields.io/badge/%E2%96%B6%20PROVA%20PREVENTIVI-F97316?style=for-the-badge" alt="Prova preventivi" />
</a>

<br />
<br />

<sub>Designed & developed by hatingnights · Rage Studios · MIT License</sub>

</div>
