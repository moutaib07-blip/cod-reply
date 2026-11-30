#!/usr/bin/env node
import crypto from 'node:crypto';
import express from 'express';
import { config, missingRequired } from './config.js';
import { loadCatalog } from './catalog.js';
import { alreadyHandled, handleComment, handleMessage, setBusiness } from './handler.js';
import * as io from './meta.js';

const app = express();
app.use(express.json({ verify: (req, _res, buf) => { req.rawBody = buf; } }));

// Meta calls this once, when you add the webhook in the app dashboard.
app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  if (mode === 'subscribe' && token === config.verifyToken) {
    return res.status(200).send(req.query['hub.challenge']);
  }
  res.sendStatus(403);
});

function signatureOk(req) {
  if (!config.appSecret) return true;                 // not configured: skip
  const header = req.get('x-hub-signature-256') || '';
  const expected =
    'sha256=' + crypto.createHmac('sha256', config.appSecret).update(req.rawBody).digest('hex');
  const a = Buffer.from(header);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

app.post('/webhook', async (req, res) => {
  if (!signatureOk(req)) return res.sendStatus(401);
  res.sendStatus(200);                                 // ack first, work after

  const body = req.body || {};
  const platform = body.object === 'instagram' ? 'instagram' : 'facebook';

  for (const entry of body.entry || []) {
    for (const event of entry.messaging || []) {
      const text = event.message?.text;
      if (!text || event.message?.is_echo) continue;
      if (alreadyHandled(event.message.mid)) continue;
      try { await handleMessage({ senderId: event.sender.id, text }, io); }
      catch (err) { console.error('[message]', err.message); }
    }
    for (const change of entry.changes || []) {
      if (change.field !== 'feed' && change.field !== 'comments') continue;
      const v = change.value || {};
      if (v.item && v.item !== 'comment') continue;
      if (v.verb && v.verb !== 'add') continue;
      const text = v.message || v.text;
      const commentId = v.comment_id || v.id;
      if (!text || !commentId) continue;
      if (v.from?.id && v.from.id === entry.id) continue;   // our own comment
      if (alreadyHandled(commentId)) continue;
      try { await handleComment({ commentId, text, platform }, io); }
      catch (err) { console.error('[comment]', err.message); }
    }
  }
});

app.get('/', (_req, res) => res.json({ ok: true, service: 'cod-reply' }));

export async function start() {
  const missing = missingRequired();
  if (missing.length) {
    console.error(`Missing env: ${missing.join(', ')}. Copy .env.example and fill it in.`);
    process.exit(1);
  }
  try {
    const products = await loadCatalog(config.catalogFile);
    const raw = JSON.parse(await (await import('node:fs/promises')).readFile(config.catalogFile, 'utf8'));
    setBusiness(raw.business);
    console.log(`Catalog: ${products.length} product(s) from ${config.catalogFile}`);
  } catch (err) {
    console.error(`Could not read ${config.catalogFile}: ${err.message}`);
    process.exit(1);
  }
  app.listen(config.port, () => console.log(`cod-reply listening on :${config.port}`));
}

if (import.meta.url === `file://${process.argv[1]}`) start();
export { app };
