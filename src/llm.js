import { productSheet } from './catalog.js';

const SYSTEM = `You answer buyers for a cash-on-delivery shop on Facebook and Instagram.
Rules:
- Reply in the buyer's language: {{LANG}}.
- Two or three short sentences, the way a shop owner types on a phone. No bullet lists.
- Use ONLY the product sheet below. If something is not in it, say you will check and ask the buyer to leave their number.
- Cash on delivery: the buyer pays when the parcel arrives. Say it when it helps.
- Ask for the one missing thing you need to take the order: full name, phone, city.
- Never invent a price, a discount, a delivery time or a medical claim.`;

export function buildPrompt({ text, product, business, lang }) {
  const sheet = productSheet(product) || 'No product matched.';
  const shop = business
    ? `Shop: ${business.name || ''}\nDelivery: ${business.delivery || ''}\nPayment: ${business.payment || 'Cash on delivery'}\nOrder page: ${business.order_page || ''}`
    : '';
  return {
    system: SYSTEM.replace('{{LANG}}', lang),
    user: `${shop}\n\n--- product sheet ---\n${sheet}\n\n--- buyer wrote ---\n${text}`,
  };
}

export async function complete({ provider, apiKey, model }, { system, user }) {
  if (provider === 'none' || !apiKey) return null;

  if (provider === 'anthropic') {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: 300,
        system,
        messages: [{ role: 'user', content: user }],
      }),
    });
    if (!r.ok) throw new Error(`anthropic ${r.status}: ${await r.text()}`);
    const data = await r.json();
    return data.content?.map((c) => c.text).join('').trim() || null;
  }

  if (provider === 'openai') {
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        max_tokens: 300,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }),
    });
    if (!r.ok) throw new Error(`openai ${r.status}: ${await r.text()}`);
    const data = await r.json();
    return data.choices?.[0]?.message?.content?.trim() || null;
  }

  throw new Error(`unknown LLM_PROVIDER: ${provider}`);
}

// Used when no model is configured, when the key fails, or outside business
// hours. A shop that always answers beats a shop that answers cleverly.
export function fallbackReply({ product, business, lang, open }) {
  const page = product?.url || business?.order_page || '';
  const t = {
    fr: {
      open: product
        ? `Bonjour 👋 Oui, ${product.name} est disponible. Paiement à la livraison. Laissez-moi votre nom, votre téléphone et votre ville et on vous rappelle.`
        : 'Bonjour 👋 Dites-moi quel produit vous intéresse et je vous donne tous les détails.',
      closed: 'Bonjour 👋 Message bien reçu. On vous répond dès l’ouverture. Laissez votre nom, téléphone et ville pour aller plus vite.',
      page: page ? ` Commande ici : ${page}` : '',
    },
    en: {
      open: product
        ? `Hi 👋 Yes, the ${product.name} is available. You pay on delivery. Send me your name, phone and city and we will call you back.`
        : 'Hi 👋 Tell me which product you mean and I will send you the details.',
      closed: 'Hi 👋 Got your message. We reply as soon as we open. Leave your name, phone and city to speed things up.',
      page: page ? ` Order here: ${page}` : '',
    },
    ar: {
      open: product
        ? `مرحبا 👋 إيه، ${product.name} متوفر. الخلاص عند التوصيل. صيفط لينا السمية، التيليفون والمدينة ونعيطو ليك.`
        : 'مرحبا 👋 قول لينا أشمن منتوج بغيتي ونعطيوك كاع التفاصيل.',
      closed: 'مرحبا 👋 وصلاتنا الرسالة ديالك. غنجاوبوك ملي نحلو. خلي السمية، التيليفون والمدينة باش نسرعو.',
      page: page ? ` تقدر تطلب من هنا: ${page}` : '',
    },
  };
  const L = t[lang] || t.en;
  return (open ? L.open : L.closed) + L.page;
}
