const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const port = Number(process.env.PORT || 3000);
const root = path.join(__dirname, 'dist');
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

const server = http.createServer((request, response) => {
  const url = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);

  if (url.pathname === '/api/health') {
    response.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    response.end(JSON.stringify({ status: 'ok', app: 'savora', offlineReady: true }));
    return;
  }

  const safePath = path.normalize(decodeURIComponent(url.pathname)).replace(/^([.][.][\/\\])+/, '');
  let filePath = path.join(root, safePath === '/' ? 'index.html' : safePath);

  if (!filePath.startsWith(root)) {
    response.writeHead(403);
    response.end('Forbidden');
    return;
  }

  fs.stat(filePath, (statError, stat) => {
    if (statError || !stat.isFile()) {
      filePath = path.join(root, 'index.html');
    }

    fs.readFile(filePath, (readError, content) => {
      if (readError) {
        response.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
        response.end('Savora static server could not read the requested file.');
        return;
      }

      response.writeHead(200, {
        'content-type': mime[path.extname(filePath)] || 'application/octet-stream',
        'cache-control': filePath.endsWith('index.html') ? 'no-cache' : 'public, max-age=31536000, immutable',
      });
      response.end(content);
    });
  });
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Savora static preview running on http://0.0.0.0:${port}`);
});
