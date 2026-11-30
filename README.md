# cod-reply

A small, self-hosted auto-reply agent for Facebook and Instagram, written for
**cash-on-delivery sellers**.

Most chat bots are built for shops where the buyer pays online. COD is a
different conversation: people ask the price in a public comment, they want to
know when the parcel arrives, and the order is closed by collecting a name, a
phone number and a city. `cod-reply` is built around that conversation.

## What it does

- Answers **messages** on Messenger and Instagram Direct.
- Answers **comments** on posts and ads.
- Grounds every answer in a `catalog.json` you control — no invented prices,
  no invented delivery times.
- **Keeps the price out of public comments.** A price question gets a short
  public reply pointing to the DM, and the details go to the private thread.
  Competitors read your comments; your buyers read their inbox.
- Replies in the buyer's language: French, English or Arabic (including
  Moroccan Darija written in Arabic script).
- Respects business hours in *your* timezone, with a different message when
  you are closed.
- Falls back to a sensible scripted reply when no model is configured, the API
  key fails, or you are closed. A shop that always answers beats a shop that
  answers cleverly.

## Quick start

```bash
git clone https://github.com/<you>/cod-reply
cd cod-reply
npm install
cp .env.example .env            # fill in your tokens
cp catalog.example.json catalog.json
npm start
```

Then point your Meta app's webhook at `https://your-host/webhook`, using the
same `VERIFY_TOKEN`, and subscribe to `messages`, `messaging_postbacks`,
`feed` and `comments`.

`GET /` is a health check.

## Configuration

| Variable | What it is |
|---|---|
| `PAGE_ACCESS_TOKEN` | Page token for the Facebook page |
| `IG_ACCESS_TOKEN` | Instagram token (defaults to the page token) |
| `VERIFY_TOKEN` | Any random string; must match the one in the Meta dashboard |
| `APP_SECRET` | Used to verify `X-Hub-Signature-256`. Leave empty to skip (not advised) |
| `LLM_PROVIDER` | `anthropic`, `openai` or `none` |
| `LLM_API_KEY` / `LLM_MODEL` | Credentials for that provider |
| `CATALOG_FILE` | Path to your catalog, default `./catalog.json` |
| `TIMEZONE`, `OPEN_HOUR`, `CLOSE_HOUR` | Business hours, e.g. `Africa/Casablanca`, 8, 18 |
| `DEFAULT_LANGUAGE` | `fr`, `en` or `ar`, used when the guess is unclear |

## The catalog

```json
{
  "business": { "name": "Your store", "order_page": "https://…", "payment": "Cash on delivery" },
  "products": [
    {
      "id": "steam-brush",
      "name": "Steam brush",
      "keywords": ["brosse", "vapeur", "فرشاة"],
      "price": 199, "currency": "MAD",
      "variants": ["black", "white"],
      "delivery": "24-72h",
      "url": "https://…"
    }
  ]
}
```

Keywords are what buyers actually type, in every language your page gets,
including misspellings. The matcher is plain keyword scoring — no embeddings,
no vector database, no extra service to run.

## Design notes

- **Ack first, work after.** The webhook answers `200` immediately; Meta
  retries anything slower.
- **Idempotent.** Message and comment ids are remembered for ten minutes, so a
  retried delivery does not produce a second reply.
- **Two layers on price.** The comment router decides what may be said in
  public, and `stripPrices()` removes any figure with a currency that slips
  through the model.
- **No framework beyond Express.** Four small modules you can read in one
  sitting and change for your own shop.

## Tests

```bash
npm test
```

## Status

Early but running in production on a COD store. Issues and pull requests are
welcome — especially catalog matchers for other languages and markets
(Swahili, Hausa, Wolof, Darija variants).

## License

MIT
