import { config } from './config.js';

const graph = (path) => `https://graph.facebook.com/${config.graphVersion}/${path}`;

async function post(url, body, token) {
  const r = await fetch(`${url}?access_token=${encodeURIComponent(token)}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const text = await r.text();
  if (!r.ok) throw new Error(`graph ${r.status}: ${text}`);
  return text ? JSON.parse(text) : {};
}

export const sendMessage = (recipientId, text, token = config.pageToken) =>
  post(graph('me/messages'), {
    recipient: { id: recipientId },
    messaging_type: 'RESPONSE',
    message: { text },
  }, token);

// Facebook: one private reply per comment is allowed, within 7 days.
export const privateReplyToComment = (commentId, text, token = config.pageToken) =>
  post(graph(`${commentId}/private_replies`), { message: text }, token);

export const replyToFacebookComment = (commentId, text, token = config.pageToken) =>
  post(graph(`${commentId}/comments`), { message: text }, token);

export const replyToInstagramComment = (commentId, text, token = config.igToken) =>
  post(graph(`${commentId}/replies`), { message: text }, token);
