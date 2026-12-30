/**
 * 輕量零相依靜態檔伺服器（專供 Playwright E2E 測試 ./out 正式靜態匯出檔）
 * 預設監聽 127.0.0.1:3100，避免與本地開發常用之 localhost:3000 衝突。
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const PORT = Number(process.env.PW_STATIC_PORT || 3100);
const HOST = '127.0.0.1';
const OUT_DIR = path.resolve(process.cwd(), 'out');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.pdf': 'application/pdf',
};

function resolveFilePath(rawUrl) {
  const urlPath = (rawUrl || '/').split('?')[0].split('#')[0];
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }

  const normalized = path.posix.normalize(decoded);
  const rel = normalized.replace(/^\/+/, '');
  const candidate = path.resolve(OUT_DIR, rel);

  if (!candidate.startsWith(OUT_DIR)) {
    return null;
  }

  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    return candidate;
  }

  const indexInDir = path.join(candidate, 'index.html');
  if (fs.existsSync(indexInDir) && fs.statSync(indexInDir).isFile()) {
    return indexInDir;
  }

  return null;
}

if (!fs.existsSync(path.join(OUT_DIR, 'index.html'))) {
  console.error('[e2e/staticServer] 找不到 ./out/index.html，請先執行 npm run build');
  process.exit(1);
}

const server = http.createServer((req, res) => {
  const filePath = resolveFilePath(req.url);
  if (!filePath) {
    const notFound = path.join(OUT_DIR, '404.html');
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    if (fs.existsSync(notFound)) {
      fs.createReadStream(notFound).pipe(res);
    } else {
      res.end('Not Found');
    }
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    'Cache-Control': 'no-cache',
  });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, HOST, () => {
  console.log(`[e2e/staticServer] Serving ./out at http://${HOST}:${PORT}`);
});
