'use client';

// Things that touch files: the PDF, the backup and the logo.
import { describeQuote } from '../lib/doc';
import type { Profile, Quote } from '../lib/types';
import { invoiceXml, xmlFileName } from '../lib/xml';

export function today() {
  const now = new Date();
  const two = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

export function save(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// react-pdf is large, so it is fetched only the first time a PDF is asked for.
export async function downloadPdf(quote: Quote, profile: Profile) {
  const [{ pdf }, { quotePdf }] = await Promise.all([import('@react-pdf/renderer'), import('../lib/pdf')]);
  const blob = await pdf(quotePdf(describeQuote(quote, profile))).toBlob();
  const name = [quote.kind === 'fattura' ? 'Fattura' : 'Preventivo', quote.number.replace(/\//g, '-'), quote.client.name]
    .filter(Boolean)
    .join(' ')
    .replace(/[\\/:*?"<>|]/g, '');
  save(`${name}.pdf`, blob);
}

// The SdI refuses a file name it has already seen, so each download gets a new one.
export function downloadXml(invoice: Quote, profile: Profile) {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const progressive = Array.from(crypto.getRandomValues(new Uint8Array(5)), (n) => letters[n % letters.length]).join('');
  save(xmlFileName(profile, progressive), new Blob([invoiceXml(invoice, profile, progressive)], { type: 'application/xml' }));
}

// The logo is shrunk and stored as PNG: browser storage is small and the PDF reads PNG.
export async function readLogo(file: File) {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 480 / image.width, 240 / image.height);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/png');
}
