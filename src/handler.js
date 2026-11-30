import { config } from './config.js';
import { findProduct, getCatalog } from './catalog.js';
import { detectLanguage } from './language.js';
import { isOpen } from './hours.js';
import { asksForHuman, routeComment, stripPrices } from './policy.js';
import { buildPrompt, complete, fallbackReply } from './llm.js';

let business = {};
export const setBusiness = (b) => { business = b || {}; };

const seen = new Map();                       // id -> timestamp
const SEEN_TTL = 10 * 60 * 1000;
export function alreadyHandled(id) {
  const now = Date.now();
  for (const [k, t] of seen) if (now - t > SEEN_TTL) seen.delete(k);
  if (seen.has(id)) return true;
  seen.set(id, now);
  return false;
}

export async function answer(text, { lang } = {}) {
  const language = lang || detectLanguage(text, config.defaultLanguage);
  const product = findProduct(text, getCatalog());
  const open = isOpen(config);

  if (!open || asksForHuman(text)) {
    return { text: fallbackReply({ product, business, lang: language, open: false }), language, product };
  }
  try {
    const reply = await complete(config.llm, buildPrompt({ text, product, business, lang: language }));
    if (reply) return { text: reply, language, product };
  } catch (err) {
    console.error('[llm]', err.message);
  }
  return { text: fallbackReply({ product, business, lang: language, open }), language, product };
}

export async function handleMessage({ senderId, text }, io) {
  const { text: reply } = await answer(text);
  await io.sendMessage(senderId, reply);
  return reply;
}

export async function handleComment({ commentId, text, platform }, io) {
  const lang = detectLanguage(text, config.defaultLanguage);
  const { publicReply, privateReply } = routeComment(text, lang);
  const { text: full } = await answer(text, { lang });

  if (privateReply) {
    try { await io.privateReplyToComment(commentId, full); }
    catch (err) { console.error('[private-reply]', err.message); }
  }
  const visible = publicReply ?? stripPrices(full).slice(0, 300);
  if (visible) {
    const reply = platform === 'instagram' ? io.replyToInstagramComment : io.replyToFacebookComment;
    try { await reply(commentId, visible); }
    catch (err) { console.error('[comment-reply]', err.message); }
  }
  return { visible, full };
}
