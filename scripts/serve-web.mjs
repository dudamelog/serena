import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import { networkInterfaces } from 'node:os';

const port = Number(process.argv[2] || process.env.PORT || 8083);
const root = resolve('dist');

const types = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

function localIp() {
  for (const items of Object.values(networkInterfaces())) {
    for (const item of items || []) {
      if (item.family === 'IPv4' && !item.internal) return item.address;
    }
  }
  return 'localhost';
}

function safePath(url = '/') {
  const pathname = decodeURIComponent(url.split('?')[0] || '/');
  const requested = normalize(pathname).replace(/^(\.\.[/\\])+/, '');
  const file = join(root, requested === '/' ? 'index.html' : requested);
  if (!file.startsWith(root)) return join(root, 'index.html');
  if (existsSync(file) && statSync(file).isFile()) return file;
  return join(root, 'index.html');
}

createServer((req, res) => {
  const file = safePath(req.url);
  const type = types[extname(file)] || 'application/octet-stream';
  res.writeHead(200, {
    'content-type': type,
    'cache-control': type.includes('html') ? 'no-store' : 'public, max-age=31536000, immutable',
  });
  createReadStream(file).pipe(res);
}).listen(port, '0.0.0.0', () => {
  const ip = localIp();
  console.log(`Serena MVP pronto: http://${ip}:${port}`);
});
