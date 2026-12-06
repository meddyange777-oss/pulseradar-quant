const crypto = require('crypto');
const path = require('path');
const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

const BRIDGE_TOKEN = process.env.MT5_BRIDGE_TOKEN || crypto.randomBytes(24).toString('hex');
if (!process.env.MT5_BRIDGE_TOKEN) {
  console.log(`[PulseRadar Quant] MT5_BRIDGE_TOKEN non défini. Jeton temporaire généré : ${BRIDGE_TOKEN}`);
}

const ALLOWED_SYMBOLS = new Set([
  'GainX 400',
  'GainX 800',
  'GainX 999',
  'GainX 1200',
  'PainX 400',
  'PainX 800',
  'PainX 999',
  'PainX 1200'
]);

const sseClients = new Set();
const recentTicks = [];
const MAX_BUFFER = 500;

app.use(express.json({ limit: '256kb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, clients: sseClients.size, bufferedTicks: recentTicks.length });
});

app.get('/api/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  sseClients.add(res);
  res.write(`data: ${JSON.stringify({ type: 'connected', buffered: recentTicks.slice(-50) })}\n\n`);

  const keepAlive = setInterval(() => {
    res.write(': ping\n\n');
  }, 25000);

  req.on('close', () => {
    clearInterval(keepAlive);
    sseClients.delete(res);
  });
});

app.post('/api/ticks', (req, res) => {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token || token !== BRIDGE_TOKEN) {
    return res.status(401).json({ error: 'Jeton Bearer invalide ou manquant.' });
  }

  const incoming = Array.isArray(req.body?.ticks) ? req.body.ticks : [req.body];
  const accepted = [];

  for (const item of incoming) {
    if (!item || typeof item.symbol !== 'string' || !ALLOWED_SYMBOLS.has(item.symbol)) continue;
    const price = Number(item.bid ?? item.price);
    if (!Number.isFinite(price) || price <= 0) continue;

    const tick = {
      symbol: item.symbol,
      price,
      time: Number.isFinite(Number(item.time)) ? Number(item.time) : Date.now()
    };
    accepted.push(tick);
    recentTicks.push(tick);
    if (recentTicks.length > MAX_BUFFER) recentTicks.shift();
  }

  if (!accepted.length) {
    return res.status(400).json({ error: 'Aucun tick valide dans la requête.' });
  }

  const payload = `data: ${JSON.stringify({ type: 'ticks', ticks: accepted })}\n\n`;
  for (const client of sseClients) {
    client.write(payload);
  }

  return res.json({ accepted: accepted.length });
});

app.listen(PORT, () => {
  console.log(`PulseRadar Quant démarré sur le port ${PORT}`);
});
