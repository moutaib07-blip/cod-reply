// Rules that hold whatever the model answers.
const PRICE_QUESTION = /(prix|combien|c'?est combien|how much|price|cost|بشحال|بشحال\?|الثمن|كم سعر|سعر)/i;
const HUMAN_WANTED = /(agent|humain|human|responsable|مسؤول|بشري)/i;

export const asksForPrice = (text = '') => PRICE_QUESTION.test(text);
export const asksForHuman = (text = '') => HUMAN_WANTED.test(text);

// A public comment is read by every other shopper and by competitors, so the
// price goes to the private thread and the comment only points there.
export function routeComment(text, lang) {
  if (asksForPrice(text)) {
    return { publicReply: PRICE_REDIRECT[lang] || PRICE_REDIRECT.en, privateReply: true };
  }
  return { publicReply: null, privateReply: true };
}

const PRICE_REDIRECT = {
  fr: 'Bonjour 👋 Je vous ai envoyé tous les détails en message privé.',
  en: 'Hi 👋 I just sent you all the details in a private message.',
  ar: 'مرحبا 👋 صيفطت ليك كاع التفاصيل ف رسالة خاصة.',
};

export function stripPrices(text = '') {
  // Last line of defence: never let a figure with a currency reach a comment.
  return text.replace(/\d[\d .,]*\s?(dh|mad|dhs|درهم|fcfa|xof|cfa|€|\$|usd|eur|tzs|kes)\b/gi, '').trim();
}
