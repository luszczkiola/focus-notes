/**
 * Production static file server for the Expo web build.
 * Serves dist/ with base path stripping and SPA fallback.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const DIST = path.resolve(__dirname, '..', 'dist');
const basePath = (process.env.BASE_PATH || '/focus-notes/').replace(/\/+$/, '');
const port = parseInt(process.env.PORT || '3000', 10);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js':   'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif':  'image/gif',
  '.svg':  'image/svg+xml',
  '.ico':  'image/x-icon',
  '.woff': 'font/woff',
  '.woff2':'font/woff2',
  '.ttf':  'font/ttf',
  '.otf':  'font/otf',
  '.map':  'application/json',
  '.webp': 'image/webp',
};

function contentType(filePath) {
  return MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
}

function serveFile(res, filePath) {
  res.writeHead(200, { 'content-type': contentType(filePath) });
  res.end(fs.readFileSync(filePath));
}

const server = http.createServer((req, res) => {
  let urlPath = (req.url || '/').split('?')[0].split('#')[0];

  // Strip base path prefix so /focus-notes/foo -> /foo
  if (basePath && urlPath === basePath) {
    urlPath = '/';
  } else if (basePath && urlPath.startsWith(basePath + '/')) {
    urlPath = urlPath.slice(basePath.length) || '/';
  }

  // Sanitise
  const safe = path.normalize(urlPath).replace(/^(\.\.(\/|\\|$))+/, '');
  const target = path.join(DIST, safe);

  if (!target.startsWith(DIST)) {
    res.writeHead(403); res.end('Forbidden'); return;
  }

  // Exact file match
  if (fs.existsSync(target) && fs.statSync(target).isFile()) {
    return serveFile(res, target);
  }

  // Directory with index.html
  const dirIndex = path.join(target, 'index.html');
  if (fs.existsSync(dirIndex)) {
    return serveFile(res, dirIndex);
  }

  // SPA fallback — all unknown routes get index.html (Expo Router handles them)
  const root = path.join(DIST, 'index.html');
  if (fs.existsSync(root)) {
    return serveFile(res, root);
  }

  res.writeHead(503, { 'content-type': 'text/plain' });
  res.end('App not built yet. Run the build command first.');
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Focus Notes serving from ${DIST} on port ${port}`);
});
