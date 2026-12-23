// Serves the built site on this computer with the same security headers as vercel.json.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const root = join(import.meta.dirname, '..', 'out');
const vercel = JSON.parse(await readFile(join(import.meta.dirname, '..', 'vercel.json'), 'utf8'));
const headers = Object.fromEntries(vercel.headers[0].headers.map((header) => [header.key, header.value]));
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8', '.png': 'image/png',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2',
};
const port = Number(process.argv[2] || process.env.PORT) || 3000;

createServer(async (request, response) => {
  try {
    let path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (path.endsWith('/')) path += 'index.html';
    const file = join(root, normalize(path));
    if (!file.startsWith(root)) throw new Error('outside the site');
    const body = await readFile(file);
    response.writeHead(200, { ...headers, 'Content-Type': types[extname(file)] || 'application/octet-stream' });
    response.end(body);
  } catch {
    response.writeHead(404, headers);
    response.end('Non trovato');
  }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
