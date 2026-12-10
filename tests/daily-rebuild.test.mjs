import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createDailyRebuildHandler } from '../server/daily-rebuild.mjs';

const env = { CRON_SECRET: 'test-secret', BLOG_DEPLOY_HOOK_URL: 'https://hooks.invalid/deploy' };
const request = (authorization) => new Request('https://www.artemiskit.dev/api/daily-rebuild', { headers: authorization ? { authorization } : {} });

test('starts a build when the cron secret matches', async () => {
  const calls = [];
  const handle = createDailyRebuildHandler({ env, fetchImpl: async (url, init) => { calls.push([url, init.method]); return new Response(null, { status: 201 }); } });
  const response = await handle(request('Bearer test-secret'));
  assert.equal(response.status, 202);
  assert.deepEqual(calls, [[env.BLOG_DEPLOY_HOOK_URL, 'POST']]);
});

test('refuses a missing or wrong secret without calling the hook', async () => {
  const handle = createDailyRebuildHandler({ env, fetchImpl: async () => assert.fail('hook must not be called') });
  for (const value of [undefined, 'Bearer wrong', 'Bearer test-secreT', 'test-secret']) assert.equal((await handle(request(value))).status, 401);
});

test('does nothing until both variables are set', async () => {
  const handle = createDailyRebuildHandler({ env: {}, fetchImpl: async () => assert.fail('hook must not be called') });
  assert.equal((await handle(request('Bearer undefined'))).status, 503);
});

test('reports a hook failure without exposing the hook address', async (t) => {
  const logged = t.mock.method(console, 'error', () => {});
  const handle = createDailyRebuildHandler({ env, fetchImpl: async () => { throw new Error(`failed ${env.BLOG_DEPLOY_HOOK_URL}`); } });
  const response = await handle(request('Bearer test-secret'));
  assert.equal(response.status, 502);
  assert.doesNotMatch(JSON.stringify(logged.mock.calls[0].arguments) + await response.text(), /hooks\.invalid/);
});

test('is scheduled once a day, just after midnight UTC', () => {
  const { crons } = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  assert.deepEqual(crons, [{ path: '/api/daily-rebuild', schedule: '5 0 * * *' }]);
});
