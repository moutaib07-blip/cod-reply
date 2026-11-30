// Very small language guess for the three languages COD pages in North and
// West Africa actually get written in. No dependency, no model call.
const FRENCH_HINTS = /\b(bonjour|salut|prix|combien|livraison|commande|disponible|merci|svp|taille|couleur)\b/i;
const ENGLISH_HINTS = /\b(hello|hi|price|how much|delivery|order|available|thanks|size|colour|color)\b/i;

export function detectLanguage(text, fallback = 'en') {
  if (!text) return fallback;
  const arabicChars = (text.match(/[؀-ۿ]/g) || []).length;
  if (arabicChars >= 2) return 'ar';
  if (FRENCH_HINTS.test(text)) return 'fr';
  if (ENGLISH_HINTS.test(text)) return 'en';
  return fallback;
}
