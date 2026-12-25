#!/usr/bin/env node
// Tiny static server for the browser app (module workers do not run from file://).
//   node serve.js        then open http://localhost:8080/
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join, normalize, extname, sep } from 'node:path';

const root = fileURLToPath(new URL('.', import.meta.url));
const port = Number(process.env.PORT) || 8080;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json' };

createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/') { res.writeHead(302, { Location: '/app/' }); return res.end(); }
  if (p.endsWith('/')) p += 'index.html';
  const file = normalize(join(root, p));
  const ok = (file.startsWith(join(root, 'app') + sep) || file.startsWith(join(root, 'engine') + sep)) && types[extname(file)];
  if (!ok) { res.writeHead(404); return res.end('Not found'); }
  try {
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[extname(file)], 'Cache-Control': 'no-store' });
    res.end(data);
  } catch { res.writeHead(404); res.end('Not found'); }
}).listen(port, '127.0.0.1', () => console.log(`Solar Aeolia app: http://localhost:${port}/`));
