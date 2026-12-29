import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const port = Number(process.env.PORT || 3000);
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8' };

function send(res, status, body, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'content-type': type, 'x-content-type-options': 'nosniff', 'cache-control': 'no-store' });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  if (req.method === 'GET' && url.pathname === '/api/health') {
    return send(res, 200, { ok: true, service: 'tiktok-mx-dashboard', mode: 'scaffold', market: 'MX', shopConnection: 'not-configured' });
  }
  if (url.pathname === '/api/auth/tiktok/start') {
    return send(res, 501, { error: 'oauth_not_configured', message: 'OAuth initiation is not implemented. Do not register this URL as a production redirect URI.' });
  }
  if (url.pathname === '/api/auth/tiktok/callback') {
    // Deliberately do not accept or log auth codes/tokens until the official flow is implemented.
    return send(res, 501, { error: 'oauth_callback_not_implemented', message: 'No authorization code was exchanged or stored. This route is not ready for Partner Center.' });
  }
  if (req.method !== 'GET') return send(res, 405, { error: 'method_not_allowed' });

  const requested = url.pathname === '/' ? '/index.html' : url.pathname;
  const safePath = normalize(requested).replace(/^([/\\]*\.\.[/\\])+/, '').replace(/^[/\\]+/, '');
  try {
    const content = await readFile(join(root, safePath));
    return send(res, 200, content.toString(), mime[extname(safePath)] || 'application/octet-stream');
  } catch {
    return send(res, 404, { error: 'not_found' });
  }
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Dashboard scaffold listening at http://127.0.0.1:${port}`);
  console.log('OAuth routes are intentionally unimplemented; do not register them with TikTok yet.');
});
