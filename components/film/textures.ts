// Everything written on the 3D objects is painted on 2D canvases, so no font or image is downloaded.
import * as THREE from 'three';

export const PAPER = { width: 3, height: 4.24, px: 1024, py: 1448 };
const BODY = 'system-ui, -apple-system, "Segoe UI", sans-serif';
const INK = '#1c1917';
const ORANGE = '#f97316';

// A point of the painted sheet, in the sheet's own 3D units.
export const onSheet = (x: number, y: number): [number, number] =>
  [(x / PAPER.px - 0.5) * PAPER.width, (0.5 - y / PAPER.py) * PAPER.height];

function canvas(width: number, height: number) {
  const element = document.createElement('canvas');
  element.width = width;
  element.height = height;
  return [element, element.getContext('2d')!] as const;
}

function texture(source: HTMLCanvasElement) {
  const result = new THREE.CanvasTexture(source);
  result.colorSpace = THREE.SRGBColorSpace;
  result.anisotropy = 8;
  return result;
}

function box(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

interface Typed { text: string; x: number; y: number; size: number; weight: number; color?: string; right?: boolean; display?: boolean }

const TYPED: Typed[] = [
  { text: 'n. 2026/014', x: 952, y: 222, size: 34, weight: 700, right: true },
  { text: '23 dicembre 2026', x: 952, y: 266, size: 28, weight: 400, color: '#78716c', right: true },
  { text: 'Studio Esempio', x: 72, y: 268, size: 40, weight: 800, display: true },
  { text: 'Via dei Tigli 12, Milano', x: 72, y: 312, size: 28, weight: 400, color: '#57534e' },
  { text: 'CLIENTE', x: 72, y: 418, size: 22, weight: 700, color: '#a8a29e' },
  { text: 'Bar Centrale', x: 72, y: 470, size: 46, weight: 800, display: true },
  { text: 'Piazza Duomo 3, Lodi', x: 72, y: 514, size: 28, weight: 400, color: '#57534e' },
  { text: 'Oggetto: Nuovo sito web', x: 72, y: 598, size: 34, weight: 700 },
  { text: 'Pagamento: 50% alla conferma', x: 72, y: 1290, size: 27, weight: 400, color: '#57534e' },
];
const LETTERS = TYPED.reduce((sum, item) => sum + item.text.length, 0);

// The paper itself. Its text can be shown up to a point, as if someone were typing it.
function createPaper(display: string) {
  const [element, ctx] = canvas(PAPER.px, PAPER.py);
  const map = texture(element);
  const caret = { x: 72, y: 250 };
  let shown = -1;

  function paint(reveal: number) {
    const letters = Math.round(reveal * LETTERS);
    if (letters === shown) return caret;
    shown = letters;

    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fbf9f5';
    ctx.fillRect(0, 0, PAPER.px, PAPER.py);
    ctx.fillStyle = ORANGE;
    ctx.fillRect(0, 0, PAPER.px, 28);

    const logo = ctx.createLinearGradient(72, 90, 182, 200);
    logo.addColorStop(0, ORANGE);
    logo.addColorStop(1, '#fdba74');
    box(ctx, 72, 90, 112, 112, 28, logo);
    ctx.fillStyle = '#fff';
    ctx.font = `800 56px ${display}`;
    ctx.fillText('SE', 94, 166);

    ctx.fillStyle = ORANGE;
    ctx.font = `800 74px ${display}`;
    ctx.textAlign = 'right';
    ctx.fillText('PREVENTIVO', 952, 164);
    ctx.textAlign = 'left';

    ctx.font = `700 22px ${BODY}`;
    ctx.fillStyle = '#a8a29e';
    ctx.fillText('DESCRIZIONE', 72, 672);
    ctx.textAlign = 'right';
    ctx.fillText('IMPORTO', 952, 672);
    ctx.textAlign = 'left';
    ctx.fillStyle = ORANGE;
    ctx.fillRect(72, 690, 880, 4);

    ctx.fillStyle = INK;
    ctx.fillRect(610, 1350, 342, 3);
    ctx.fillStyle = '#a8a29e';
    ctx.font = `400 24px ${BODY}`;
    ctx.fillText('Per accettazione', 610, 1388);

    let left = letters;
    for (const item of TYPED) {
      ctx.font = `${item.weight} ${item.size}px ${item.display ? display : BODY}`;
      const full = ctx.measureText(item.text).width;
      const start = item.right ? item.x - full : item.x;
      const part = item.text.slice(0, Math.max(0, left));
      if (part) {
        ctx.fillStyle = item.color ?? INK;
        ctx.fillText(part, start, item.y);
        if (part.length < item.text.length || left === item.text.length) {
          caret.x = start + ctx.measureText(part).width;
          caret.y = item.y - item.size * 0.3;
          if (reveal < 1) {
            ctx.fillStyle = ORANGE;
            ctx.fillRect(caret.x + 3, item.y - item.size * 0.85, 5, item.size);
          }
        }
      } else {
        box(ctx, start, item.y - item.size * 0.62, full, item.size * 0.55, item.size * 0.25, '#ebe6de');
      }
      left -= item.text.length;
    }
    map.needsUpdate = true;
    return caret;
  }

  paint(1);
  return { map, paint };
}

function createRow(name: string, price: string, display: string) {
  const [element, ctx] = canvas(1032, 128);
  box(ctx, 0, 0, 1032, 128, 18, '#ffffff');
  box(ctx, 26, 44, 14, 40, 7, ORANGE);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = INK;
  ctx.font = `600 42px ${BODY}`;
  ctx.fillText(name, 66, 66);
  ctx.textAlign = 'right';
  ctx.font = `800 46px ${display}`;
  ctx.fillText(price, 1000, 66);
  return texture(element);
}

function createTotal(display: string) {
  const [element, ctx] = canvas(620, 168);
  const fill = ctx.createLinearGradient(0, 0, 620, 168);
  fill.addColorStop(0, '#ea580c');
  fill.addColorStop(1, '#fb923c');
  box(ctx, 0, 0, 620, 168, 26, fill);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.font = `600 34px ${BODY}`;
  ctx.fillText('Totale', 34, 86);
  ctx.textAlign = 'right';
  ctx.font = `800 72px ${display}`;
  ctx.fillText('2.604,70 €', 590, 90);
  return texture(element);
}

// The mark the stamp leaves: a frame and a word, with a few gaps in the ink.
function createImprint(display: string) {
  const [element, ctx] = canvas(760, 300);
  ctx.strokeStyle = '#15803d';
  ctx.fillStyle = '#15803d';
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.roundRect(20, 20, 720, 260, 34);
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(46, 46, 668, 208, 20);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 112px ${display}`;
  ctx.fillText('ACCETTATO', 380, 138, 620);
  ctx.font = `700 34px ${BODY}`;
  ctx.fillText('23 · 12 · 2026', 380, 218);
  ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 1400; i += 1) {
    ctx.globalAlpha = Math.random() * 0.8;
    ctx.beginPath();
    ctx.arc(Math.random() * 760, Math.random() * 300, Math.random() * 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  return texture(element);
}

function createCoin(display: string) {
  const [element, ctx] = canvas(256, 256);
  const fill = ctx.createRadialGradient(90, 80, 10, 128, 128, 150);
  fill.addColorStop(0, '#ffe3b0');
  fill.addColorStop(0.55, '#f7a43c');
  fill.addColorStop(1, '#c2660c');
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#ffd596';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(128, 128, 102, 0, Math.PI * 2);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 138px ${display}`;
  ctx.fillStyle = '#a8530a';
  ctx.fillText('€', 133, 141);
  ctx.fillStyle = '#ffe9c4';
  ctx.fillText('€', 126, 134);
  return texture(element);
}

function createChip(label: string, background: string, color: string, display: string) {
  const [element, ctx] = canvas(420, 140);
  box(ctx, 4, 4, 412, 132, 66, background);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 58px ${display}`;
  ctx.fillStyle = color;
  ctx.fillText(label, 210, 74, 370);
  return texture(element);
}

function createGlow() {
  const [element, ctx] = canvas(256, 256);
  const fill = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  fill.addColorStop(0, 'rgba(249,115,22,0.85)');
  fill.addColorStop(0.45, 'rgba(249,115,22,0.22)');
  fill.addColorStop(1, 'rgba(249,115,22,0)');
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, 256, 256);
  return texture(element);
}

export function createArt(display: string) {
  return {
    paper: createPaper(display),
    rows: [
      createRow('Progettazione grafica', '600,00 €', display),
      createRow('Sviluppo del sito', '1.400,00 €', display),
      createRow('3 ore di formazione', '135,00 €', display),
    ],
    total: createTotal(display),
    imprint: createImprint(display),
    coin: createCoin(display),
    pdf: createChip('PDF', ORANGE, '#1c0f05', display),
    number: createChip('n. 2026/014', '#26221e', '#f4f1ec', display),
    glow: createGlow(),
  };
}

export type Art = ReturnType<typeof createArt>;
