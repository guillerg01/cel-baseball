import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';

const root = resolve('dist');
const port = Number(process.env.PORT || 3067);
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2' };

if (!existsSync(resolve(root, 'index.html'))) throw new Error('Run npm run build:web before starting the preview.');

createServer((request, response) => {
  const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  const requested = resolve(root, `.${path}`);
  if (requested !== root && !requested.startsWith(root + sep)) { response.writeHead(403); response.end(); return; }
  const file = existsSync(requested) && statSync(requested).isFile() ? requested : resolve(root, 'index.html');
  response.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' });
  createReadStream(file).pipe(response);
}).listen(port, '127.0.0.1', () => console.log(`CEL web preview: http://localhost:${port}`));
