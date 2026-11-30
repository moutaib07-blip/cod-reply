import assert from 'node:assert/strict';
import test from 'node:test';
import { detectLanguage } from '../src/language.js';
import { isOpen } from '../src/hours.js';
import { asksForPrice, stripPrices, routeComment } from '../src/policy.js';
import { findProduct, loadCatalog } from '../src/catalog.js';

test('detects the three languages', () => {
  assert.equal(detectLanguage('combien ça coûte ?'), 'fr');
  assert.equal(detectLanguage('how much is it'), 'en');
  assert.equal(detectLanguage('بشحال هادي'), 'ar');
});

test('business hours respect the configured timezone', () => {
  const cfg = { timezone: 'UTC', openHour: 8, closeHour: 18 };
  assert.equal(isOpen(cfg, new Date('2026-01-01T09:00:00Z')), true);
  assert.equal(isOpen(cfg, new Date('2026-01-01T22:00:00Z')), false);
  const night = { timezone: 'UTC', openHour: 20, closeHour: 4 };
  assert.equal(isOpen(night, new Date('2026-01-01T23:00:00Z')), true);
});

test('price questions never get a public price', () => {
  assert.equal(asksForPrice('cv, combien ?'), true);
  assert.equal(stripPrices('199 DH livré'), 'livré');
  const { publicReply, privateReply } = routeComment('combien ?', 'fr');
  assert.ok(publicReply && !/\d/.test(publicReply));
  assert.equal(privateReply, true);
});

test('matches a product from a loose sentence', async () => {
  await loadCatalog(new URL('../catalog.example.json', import.meta.url).pathname);
  assert.equal(findProduct('slm, la brosse vapeur dispo ?').id, 'steam-brush');
  assert.equal(findProduct('bonjour'), null);
});
