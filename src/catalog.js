import { readFile } from 'node:fs/promises';

let cache = { products: [], loadedAt: 0 };

export async function loadCatalog(file) {
  const raw = await readFile(file, 'utf8');
  const data = JSON.parse(raw);
  const products = Array.isArray(data) ? data : data.products || [];
  cache = { products, loadedAt: Date.now() };
  return products;
}

export const getCatalog = () => cache.products;

const norm = (s = '') =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// Small keyword score: enough to pick the product a buyer is asking about
// without shipping an embedding model with the package.
export function findProduct(text, products = cache.products) {
  const q = norm(text);
  if (!q) return null;
  let best = null;
  let bestScore = 0;
  for (const p of products) {
    const terms = [p.name, ...(p.keywords || [])].filter(Boolean).map(norm);
    let score = 0;
    for (const t of terms) {
      if (!t) continue;
      if (q.includes(t)) score += t.split(' ').length * 2;
      else if (t.split(' ').some((w) => w.length > 3 && q.includes(w))) score += 1;
    }
    if (score > bestScore) { best = p; bestScore = score; }
  }
  return bestScore > 0 ? best : null;
}

export function productSheet(p) {
  if (!p) return '';
  const lines = [
    `Product: ${p.name}`,
    p.price != null ? `Price: ${p.price} ${p.currency || ''}`.trim() : null,
    p.old_price != null ? `Old price: ${p.old_price} ${p.currency || ''}`.trim() : null,
    p.delivery ? `Delivery: ${p.delivery}` : null,
    p.payment ? `Payment: ${p.payment}` : 'Payment: cash on delivery',
    p.stock === false ? 'Stock: out of stock' : null,
    p.variants?.length ? `Variants: ${p.variants.join(', ')}` : null,
    p.benefits?.length ? `Benefits: ${p.benefits.join('; ')}` : null,
    p.url ? `Order page: ${p.url}` : null,
  ].filter(Boolean);
  return lines.join('\n');
}
