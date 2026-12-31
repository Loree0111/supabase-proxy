const http = require('http');
const https = require('https');

const DEFAULT_TARGET = process.env.SUPABASE_URL || 'https://umqalkiflovihcevbft.supabase.co';
const PORT = process.env.PORT || 3000;

const server = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': '*',
      'Access-Control-Max-Age': '86400',
    });
    res.end();
    return;
  }

  try {
    const targetBase = new URL(DEFAULT_TARGET);
    const targetUrl = new URL(req.url, targetBase);

    const headers = { ...req.headers };
    headers.host = targetBase.host;

    const proxyReq = https.request(
      {
        hostname: targetUrl.hostname,
        port: targetUrl.port || 443,
        path: targetUrl.pathname + targetUrl.search,
        method: req.method,
        headers: headers,
      },
      (proxyRes) => {
        const resHeaders = { ...proxyRes.headers };
        resHeaders['access-control-allow-origin'] = '*';
        resHeaders['access-control-allow-headers'] = '*';
        res.writeHead(proxyRes.statusCode || 502, resHeaders);
        proxyRes.pipe(res);
      }
    );

    proxyReq.on('error', (err) => {
      res.writeHead(502, {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      });
      res.end(JSON.stringify({ error: 'Proxy error', message: err.message }));
    });

    req.pipe(proxyReq);
  } catch (err) {
    res.writeHead(500, {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
    });
    res.end(JSON.stringify({ error: 'Invalid request', message: err.message }));
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Supabase proxy running on port ${PORT}, target: ${DEFAULT_TARGET}`);
});
