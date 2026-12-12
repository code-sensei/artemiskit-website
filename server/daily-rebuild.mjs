import { timingSafeEqual } from 'node:crypto';

const REQUEST_TIMEOUT_MS = 10_000;

function isAuthorised(header, secret) {
  const given = Buffer.from(header ?? '');
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

const reply = (status, body) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

/**
 * Starts a production build so that blog posts dated today go live.
 * Vercel Cron calls this once a day with the CRON_SECRET bearer token.
 */
export function createDailyRebuildHandler({ env = process.env, fetchImpl = fetch } = {}) {
  return async (request) => {
    if (!env.CRON_SECRET || !env.BLOG_DEPLOY_HOOK_URL) return reply(503, { error: 'Not configured' });
    if (!isAuthorised(request.headers.get('authorization'), env.CRON_SECRET)) return reply(401, { error: 'Unauthorised' });
    try {
      const response = await fetchImpl(env.BLOG_DEPLOY_HOOK_URL, { method: 'POST', signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
      if (!response.ok) throw new Error(`Deploy hook returned ${response.status}`);
      return reply(202, { status: 'Build started' });
    } catch (error) {
      console.error('Daily rebuild failed:', error instanceof Error ? error.name + ': ' + error.message.replace(/https?:\/\/\S+/g, '[url]') : 'unknown error');
      return reply(502, { error: 'Build could not be started' });
    }
  };
}
