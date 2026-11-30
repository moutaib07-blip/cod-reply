const num = (v, d) => (v === undefined || v === '' ? d : Number(v));

export const config = {
  port: num(process.env.PORT, 3000),
  verifyToken: process.env.VERIFY_TOKEN || '',
  appSecret: process.env.APP_SECRET || '',
  pageToken: process.env.PAGE_ACCESS_TOKEN || '',
  igToken: process.env.IG_ACCESS_TOKEN || process.env.PAGE_ACCESS_TOKEN || '',
  graphVersion: process.env.GRAPH_VERSION || 'v21.0',
  catalogFile: process.env.CATALOG_FILE || './catalog.json',
  timezone: process.env.TIMEZONE || 'UTC',
  openHour: num(process.env.OPEN_HOUR, 8),
  closeHour: num(process.env.CLOSE_HOUR, 18),
  defaultLanguage: process.env.DEFAULT_LANGUAGE || 'en',
  llm: {
    provider: process.env.LLM_PROVIDER || 'none',
    apiKey: process.env.LLM_API_KEY || '',
    model: process.env.LLM_MODEL || 'claude-sonnet-4-5',
  },
};

export function missingRequired() {
  const missing = [];
  if (!config.verifyToken) missing.push('VERIFY_TOKEN');
  if (!config.pageToken) missing.push('PAGE_ACCESS_TOKEN');
  return missing;
}
