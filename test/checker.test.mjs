// Runs the real checkers against canned HTTP responses: `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { existsSync, readFileSync } from 'node:fs';

const stub = {
  name: 'obsidian-stub',
  setup(b) {
    b.onResolve({ filter: /^obsidian$/ }, () => ({ path: 'obsidian', namespace: 'stub' }));
    b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
      contents: 'export const Platform = {}; export const requestUrl = (r) => globalThis.mockRequest(r);',
    }));
  },
};
const out = await build({ stdin: { contents: "export * from './src/checker'; export * from './src/compat';", resolveDir: '.', loader: 'ts' }, bundle: true, write: false, format: 'esm', plugins: [stub] });
const { checkKey, COMPAT_PROVIDERS, PROVIDERS, exchangeClaudeCodeCode } = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));

/** Answers each request with the first route whose key is part of the URL: [status, body, headers]. */
async function run(provider, routes, ...args) {
  globalThis.mockRequest = async ({ url }) => {
    const hit = Object.entries(routes).find(([part]) => url.includes(part));
    assert.ok(hit, 'unexpected request: ' + url);
    const [status, body, headers = {}] = hit[1];
    return { status, text: typeof body === 'string' ? body : JSON.stringify(body), headers };
  };
  return checkKey(provider, 'k', ...args);
}

globalThis.window = globalThis;

const free = (remaining, limit = 50) => ({ used: limit - remaining, limit, remaining });
const openRouter = (key, credits = [200, { data: { total_credits: 10, total_usage: 4 } }]) =>
  run('OpenRouter', { '/v1/key': [200, { data: { usage: 1, expires_at: null, ...key } }], '/credits': credits });

test('OpenRouter: balance is the account credit, quota is the key limit', async () => {
  const r = await openRouter({ limit: 100, limit_remaining: 99, free_model_daily_requests: free(37) });
  assert.equal(r.status, 'Valid');
  assert.deepEqual([r.balance, r.quota, r.used, r.display, r.expiresAt], [6, 100, 1, '37/50', null]);
});
test('OpenRouter: a spent key limit blocks even with money on the account', async () => {
  const r = await openRouter({ limit: 5, limit_remaining: 0, limit_reset: 'monthly' });
  assert.deepEqual([r.status, r.balance], ['No balance', 6]);
  assert.ok(r.resetAt);
});
test('OpenRouter: zero balance is fine while free requests remain', async () => {
  const zero = [200, { data: { total_credits: 0, total_usage: 0.0003 } }];
  assert.equal((await openRouter({ free_model_daily_requests: free(1) }, zero)).status, 'Valid');
  assert.equal((await openRouter({ free_model_daily_requests: free(0) }, zero)).status, 'No balance');
});
test('OpenRouter: quota falls back to the budget, then to unlimited', async () => {
  const budget = { limit_usd: 50, remaining_usd: 17.5 };
  assert.equal((await openRouter({ limit: null, effective_budget: budget })).quota, 50);
  assert.equal((await openRouter({ limit: null, effective_budget: null })).quota, null);
});
test('OpenRouter: balance stays unknown when /credits is forbidden', async () => {
  assert.equal((await openRouter({ limit: 5, limit_remaining: 5 }, [403, '{}'])).balance, undefined);
});
test('AgentRouter: an unlimited key without a console token shows no balance', async () => {
  const r = await run('AgentRouter', {
    'billing/usage': [200, { total_usage: 500 }],
    'billing/subscription': [200, { soft_limit_usd: 1e8, hard_limit_usd: 1e8, access_until: 0 }],
    '/api/usage/token': [404, '{}'], '/api/status': [200, '{}'], 'chat/completions': [200, '{}'],
  });
  assert.deepEqual([r.status, r.balance, r.used, r.quota], ['Valid', undefined, 5, null]);
});

const xingchi = (body) => ({ '/v1/usage': [200, { isValid: true, ...body }] });
const agentRouterCapped = (used) => ({
  'billing/usage': [200, { total_usage: used * 100 }],
  'billing/subscription': [200, { soft_limit_usd: 5, hard_limit_usd: 5, access_until: 0 }],
  '/api/usage/token': [404, '{}'], '/api/status': [200, '{}'], 'chat/completions': [200, '{}'],
});
const tokenRouter = (data) => ({ '/usage/token': [200, { code: true, data }], '/api/status': [200, '{}'] });
const chatModels = '{"data":[{"id":"openai/gpt-oss-20b","capabilities":{"completion_chat":true}}]}';
const cases = [
  ['AgentRouter', agentRouterCapped(1), { status: 'Valid', balance: undefined, quota: 5, used: 1 }],
  ['AgentRouter', agentRouterCapped(5), { status: 'No balance', balance: undefined }],
  ['TokenRouter', tokenRouter({ total_granted: 5e6, total_available: 4e6, total_used: 1e6 }), { status: 'Valid', balance: undefined, quota: 10, used: 2 }],
  ['TokenRouter', tokenRouter({ total_granted: 5e6, total_available: 0, user_quota: { total_available: 5e6 } }), { status: 'No balance', balance: 10, display: '$0.00' }],
  ['Groq', { '/models': [200, chatModels], '/chat': [403, '{}'] }, { status: 'Valid' }],
  ['Mistral', { '/models': [200, chatModels], '/chat': [403, '{}'] }, { status: 'Valid' }],
  ['Google', { '/models': [400, '{"error":{"message":"User location is not supported"}}'] }, { status: 'Error' }],
  ['Google', { '/models': [400, '{"error":{"details":[{"reason":"API_KEY_INVALID"}]}}'] }, { status: 'Invalid' }],
  ['Venice AI', { '/rate_limits': [200, { data: { accessPermitted: true } }] }, { status: 'Valid', balance: undefined }],
  ['Ollama', { '/balance': [200, {}] }, { status: 'Valid', balance: undefined }],
  ['XingchiAPI', { '/v1/usage': [200, { isValid: true, balance: null }] }, { status: 'Valid', balance: undefined }],
  ['Exa', { 'admin-api': [200, { credits_usd: 0 }], '/usage': [404, '{}'] }, { status: 'No balance', balance: 0 }],
  ['OpenAI', { '/models': [200, '{"data":[{"id":"gpt-5-nano"}]}'], '/chat': [429, { error: { code: 'api_key_spend_limit_exceeded', message: 'You have reached the API key spend limit.' } }] }, { status: 'No balance' }],
  ['Mistral', { '/models': [200, '{"data":[{"id":"mistral-small-latest","capabilities":{"completion_chat":true}}]}'], '/chat': [402, { message: 'Spending limit reached' }] }, { status: 'No balance' }],
  ['Vercel AI Gateway', { '/credits': [402, { error: { type: 'quota_for_entity_exceeded' } }] }, { status: 'No balance' }],
  ['XingchiAPI', xingchi({ mode: 'unrestricted', balance: 7, remaining: 7 }), { status: 'Valid', balance: 7, quota: null }],
  ['XingchiAPI', xingchi({ mode: 'unrestricted', remaining: -1 }), { status: 'Valid', balance: undefined, quota: undefined }],
  ['XingchiAPI', xingchi({ mode: 'quota_limited', status: 'active', remaining: 3, quota: { limit: 10, remaining: 3 } }), { status: 'Valid', balance: undefined, quota: 10 }],
  ['XingchiAPI', xingchi({ mode: 'quota_limited', status: 'active', remaining: 3, quota: { limit: 10, remaining: 3 }, rate_limits: [{ limit: 2, remaining: 0, reset_at: '2030-01-01T00:00:00Z' }] }), { status: 'No balance', quota: 2, resetAt: '2030-01-01T00:00:00Z' }],
  ['XingchiAPI', xingchi({ mode: 'quota_limited', status: 'expired' }), { status: 'Invalid', details: 'Expired' }],
  ['TokenRouter', { '/usage/token': [200, { code: true, data: { unlimited_quota: true, total_used: 0, expires_at: 0 } }], '/status': [200, '{}'], '': [200, '{}'] }, { quota: null }],
  ['DeepInfra', { '/checklist': [200, { stripe_balance: -1, limit: null }] }, { status: 'Valid', quota: null }],
  ['DeepSeek', { '/user/balance': [200, { is_available: true, balance_infos: [{ currency: 'USD', total_balance: '1.50' }] }] }, { status: 'Valid', balance: 1.5 }],
  ['DeepSeek', { '/user/balance': [200, { is_available: false, balance_infos: [{ currency: 'CNY', total_balance: '0.00' }] }] }, { status: 'No balance', display: '¥0.00' }],
  ['Moonshot AI', { '/balance': [200, { data: { available_balance: 0 } }] }, { status: 'No balance', balance: 0 }],
  ['Vercel AI Gateway', { '/credits': [200, { balance: '95.50', total_used: '4.50' }] }, { status: 'Valid', balance: 95.5, used: 4.5 }],
  ['Novita AI', { '/balance': [200, { availableBalance: '1000000' }] }, { status: 'Valid', balance: 100 }],
  ['DeepInfra', { '/checklist': [200, { stripe_balance: -10, recent: 4, limit: 20, suspend_reason: null }] }, { status: 'Valid', balance: 6, used: 4, quota: 20 }],
  ['DeepInfra', { '/checklist': [200, { stripe_balance: 0, recent: 0, limit: null, suspend_reason: 'balance' }] }, { status: 'No balance' }],
  ['Venice AI', { '/rate_limits': [200, { data: { accessPermitted: true, balances: { USD: 2, DIEM: 0, BUNDLED_CREDITS: 3 }, keyExpiration: null } }] }, { status: 'Valid', balance: 5, expiresAt: null }],
  ['Poe', { '/current_balance': [200, { current_point_balance: 1500 }] }, { status: 'Valid', display: '1,500' }],
  ['Tavily', { '/usage': [200, { key: { usage: 10, limit: 100 }, account: { plan_usage: 500, plan_limit: 15000 } }] }, { status: 'Valid', display: '90/100' }],
  ['Tavily', { '/usage': [200, { key: { usage: 10, limit: null }, account: { plan_usage: 1000, plan_limit: 1000 } }] }, { status: 'No balance', display: '0/1,000' }],
  ['Supermemory', { '/billing/usage': [200, { features: { usd_credits: { usage: 2, included_usage: 5, balance: 3, unlimited: false, next_reset_at: 1799137675003 } } }] }, { status: 'Valid', balance: 3, used: 2, quota: 5, resetAt: '2027-01-05T08:27:55.003Z' }],
  ['Supermemory', { '/billing/usage': [200, { features: { usd_credits: { usage: 5, included_usage: 5, balance: 0 } } }] }, { status: 'No balance', balance: 0 }],
  ['Supermemory', { '/billing/usage': [403, '{}'] }, { status: 'Valid', balance: undefined }],
  ['Firecrawl', { '/credit-usage': [200, { data: { remainingCredits: 1000, planCredits: 5000, billingPeriodEnd: null } }] }, { status: 'Valid', display: '1,000/5,000' }],
  ['xAI', { '/api-key': [400, { error: 'Incorrect API key provided' }] }, { status: 'Invalid' }],
  ['xAI', { '/api-key': [200, { api_key_blocked: true }] }, { status: 'Invalid', details: 'Blocked' }],
  ['MiniMax', { '/models': [200, '{}'], '/chat': [200, '{"base_resp":{"status_code":1008,"status_msg":"insufficient balance"}}'] }, { status: 'No balance' }],
  ['Together AI', { '/models': [200, '[]'], '/chat': [402, '{}'] }, { status: 'No balance' }],
  ['Cerebras', { '/models': [200, '{}'], '/chat': [404, '{}'] }, { status: 'Valid' }],
  ['Fireworks', { '/models': [200, '{}'], '/chat': [429, '{}', { 'Retry-After': '30' }] }, { status: 'Error', details: 'Rate limited' }],
];
for (const [provider, routes, want] of cases) {
  test(provider + ': ' + JSON.stringify(want), async () => {
    const r = await run(provider, routes);
    for (const [field, value] of Object.entries(want)) assert.deepEqual(r[field], value, field);
  });
}

test('every listed provider has a checker and rejects a 401', async () => {
  for (const p of PROVIDERS.filter((n) => n !== 'Claude Code Plan')) {
    const r = await run(p, { '': [401, '{}'] });
    assert.equal(r.status, 'Invalid', p);
  }
});

test('Claude sign-in refuses a code from another attempt without sending it', async () => {
  globalThis.mockRequest = async () => assert.fail('must not send');
  assert.ok((await exchangeClaudeCodeCode('code#other', 'verifier', 'state')).error);
});

const denied = [401, { error: { message: 'Invalid API key' } }];
const models = [200, { data: [{ id: 'text-embedding-1' }, { id: 'new-chat' }] }];
const reply = [200, { choices: [] }];
const fields = (r, ...names) => [r.status, ...names.map((n) => r[n])];

test('compat: every provider is reachable over https and rejects a bad key', async () => {
  for (const [name, { base }] of Object.entries(COMPAT_PROVIDERS)) {
    assert.match(base, /^https:\/\/[^$]+[^/]$/, name);
    assert.equal((await run(name, { '': denied })).status, 'Invalid', name);
  }
});
test('compat: the key is sent only to its own provider', async () => {
  const site = (url) => new URL(url).hostname.split('.').slice(-2).join('.');
  for (const [name, { base }] of Object.entries(COMPAT_PROVIDERS)) {
    globalThis.mockRequest = async ({ url, headers }) => {
      if (Object.values(headers).some((v) => v.includes('k'))) assert.equal(site(url), site(base), name);
      return { status: 401, text: '{}', headers: {} };
    };
    await checkKey(name, 'k');
  }
});
test('compat: a private model list proves the key, the probe finds empty credit', async () => {
  assert.equal((await run('Baseten', { '/models': models, '/chat': reply })).status, 'Valid');
  assert.equal((await run('Baseten', { '/models': models, '/chat': [404, 'no such model'] })).status, 'Valid');
  assert.equal((await run('Baseten', { '/models': models, '/chat': [402, '{}'] })).status, 'No balance');
  assert.equal((await run('Baseten', { '/models': models, '/chat': [502, '<h1>load balancer: no credit</h1>'] })).status, 'Valid');
});
test('compat: a public model list proves nothing, only the probe does', async () => {
  const helicone = (chat) => run('Helicone', { '/models': models, '/chat': chat });
  assert.equal((await helicone(reply)).status, 'Valid');
  assert.equal((await helicone(denied)).status, 'Invalid');
  assert.equal((await helicone([403, { error: 'Insufficient credits' }])).status, 'No balance');
  assert.deepEqual(fields(await helicone([403, '<html>Just a moment</html>']), 'details'), ['Error', 'HTTP 403']);
  assert.deepEqual(fields(await helicone([404, '{}']), 'details'), ['Error', 'HTTP 404']);
});
test('compat: a refusal that is not about the key does not make it Invalid', async () => {
  const chat = (provider, res) => run(provider, { '/usage': [403, '<html>'], '/models': models, '/chat': res });
  assert.equal((await chat('302.AI', reply)).status, 'Valid');
  assert.equal((await chat('302.AI', denied)).status, 'Invalid');
  assert.equal((await chat('Baseten', [401, { error: { type: 'CreditsError', message: 'Insufficient balance' } }])).status, 'No balance');
  assert.equal((await chat('Helicone', [401, { error: 'insufficient_quota' }])).status, 'No balance');
  assert.equal((await chat('Helicone', [403, { error: 'Not available in your region' }])).status, 'Error');
  assert.equal((await chat('Helicone', [403, { error: 'forbidden' }])).status, 'Invalid');
});
test('providers of release 1.0.1 still resolve after the rename migration', () => {
  const renames = Object.fromEntries([...readFileSync('src/main.ts', 'utf8').match(/const renames[^{]*\{([\s\S]*?)\};/)[1].matchAll(/'(.+?)': '(.+?)'/g)].map((m) => [m[1], m[2]]));
  const old = ['OpenAI', 'Anthropic', 'Google', 'Groq', 'Grok', 'FreeModel', 'OpenRouter', 'Kimchi', 'OpenCode Zen', 'Xiaomi MiMo', 'Z.ai', 'InferAll', 'Inception', 'Fireworks', 'Abliteration', 'Anyapi', 'Auriko'];
  assert.deepEqual(old.filter((name) => !PROVIDERS.includes(renames[name] ?? name)), []);
});
test('compat: no probe model is an embedding, OCR or media model', () => {
  for (const [name, { model }] of Object.entries(COMPAT_PROVIDERS)) assert.doesNotMatch(model, /embed|rerank|ocr|gliner|lyria|safety|whisper|tts|image|translate|minilm/i, name);
});
test('compat: a retired probe model is replaced by a text model from the list', async () => {
  let asked;
  globalThis.mockRequest = async ({ url, body }) => {
    if (url.endsWith('/chat/completions')) asked = JSON.parse(body).model;
    return { status: 200, text: JSON.stringify(models[1]), headers: {} };
  };
  await checkKey('Helicone', 'k');
  assert.equal(asked, 'new-chat');
});
test('compat: a broken account endpoint falls back to the key check', async () => {
  const r = await run('Hopper', { '/balance': [500, 'oops'], '/models': models, '/chat': reply });
  assert.deepEqual(fields(r, 'balance'), ['Valid', undefined]);
});
test('compat: new-api limits use the unit of the gateway', async () => {
  const status = [200, { data: { quota_per_unit: 10_000_000 } }];
  const token = (data) => ({ '/usage/token': [200, { data }], '/api/status': status, '/models': models, '/chat': [402, '{}'] });
  const capped = await run('TokenGo', token({ total_granted: 50e6, total_used: 20e6, total_available: 30e6, expires_at: 0 }));
  assert.deepEqual(fields(capped, 'quota', 'used', 'balance', 'expiresAt'), ['Valid', 5, 2, undefined, null]);
  const open = await run('TokenGo', token({ total_granted: 0, total_used: 20e6, total_available: 0, unlimited_quota: true, expires_at: 1900000000 }));
  assert.deepEqual(fields(open, 'quota', 'used', 'expiresAt'), ['No balance', null, 2, 1900000000]);
});
test('compat: one-api and LiteLLM limits', async () => {
  const oneApi = (limit) => run('APIKO', { '/subscription': [200, { hard_limit_usd: limit, access_until: 0 }], '/usage': [200, { total_usage: 500 }], '/models': models, '/chat': reply });
  assert.deepEqual(fields(await oneApi(20), 'quota', 'used', 'balance'), ['Valid', 20, 5, undefined]);
  assert.equal((await oneApi(5)).status, 'No balance');
  assert.deepEqual(fields(await oneApi(100_000_000), 'quota'), ['Valid', null]);
  const info = { spend: 3, max_budget: 3, budget_reset_at: '2030-01-01T00:00:00Z', expires: null };
  assert.deepEqual(fields(await run('DInference', { '/key/info': [200, { info }] }), 'quota', 'used', 'expiresAt', 'resetAt'), ['No balance', 3, 3, null, '2030-01-01T00:00:00.000Z']);
});
test('compat: documented balance endpoints', async () => {
  const cases = [
    ['ai&', { balance: '42.75' }, ['Valid', 42.75, undefined, undefined, undefined]],
    ['Hopper', { credits_remaining_usd: 0, grace_limit_usd: 0 }, ['No balance', 0, undefined, undefined, undefined]],
    ['AbliteratedLLM', { available_usd: '12.3', key_daily_cap_usd: '10', key_daily_remaining_usd: '4.5', key_daily_spent_usd: '5.5', key_lifetime_cap_usd: '50', key_lifetime_remaining_usd: '0', key_lifetime_spent_usd: '50' }, ['No balance', 12.3, 50, 50, undefined]],
    ['Boundless', { balance: 18.5, key: { spent: 12, limit: null } }, ['Valid', 18.5, null, 12, undefined]],
    ['Eden AI', { expires_at: null, budgets: [{ limit: 50, spent: 12, remaining: 38 }, { limit: 500, spent: 480, remaining: 20 }] }, ['Valid', undefined, 500, 480, undefined]],
    ['Kunavo', { available_usd: 9.44, api_key: { monthly_limit: { limit_usd: 50, spent_usd: 50, remaining_usd: 0 } } }, ['No balance', 9.44, 50, 50, undefined]],
    ['CrossModel', { currency: 'USD', balance_micro: 12340000 }, ['Valid', 12.34, undefined, undefined, undefined]],
    ['SayGM', { balance: { usd: '12.345678901' } }, ['Valid', 12.345678901, undefined, undefined, undefined]],
    ['Powerspring', { available: '41.27' }, ['Valid', undefined, undefined, undefined, '€41.27']],
    ['Kenari', { available_micro_idr: 25_000_000_000 }, ['Valid', undefined, undefined, undefined, 'Rp 25,000.00']],
    ['AIGROW', { total: 5, used: 1, remaining: 4 }, ['Valid', undefined, 5, 1, undefined]],
    ['Impossibl', { data: { total_credits: 10, total_usage: 4 } }, ['Valid', 6, undefined, undefined, undefined]],
    ['Neuralwatt', { balance: { credits_remaining_usd: 32.5, credits_used_usd: 19 }, subscription: null }, ['Valid', 32.5, undefined, 19, undefined]],
    ['DevPass (LLM Gateway)', { data: { usage: '31', limit: null, periodLimit: '10', periodUsage: '10', devPlanCreditsRemaining: '133' } }, ['No balance', 133, 10, 10, undefined]],
    ['Moonshot AI (China)', { data: { available_balance: 49.588 } }, ['Valid', undefined, undefined, undefined, '¥49.59']],
    ['StepFun (Global)', { balance: 3 }, ['Valid', 3, undefined, undefined, undefined]],
    ['NanoGPT', { usd_balance: '129.4' }, ['Valid', 129.4, undefined, undefined, undefined]],
    ['Synthetic', { subscription: { limit: 135, requests: 135, renewsAt: '2030-01-01T00:00:00Z' } }, ['No balance', undefined, undefined, undefined, '0/135']],
    ['Kimi For Coding (kimi.com)', { usage: { limit: '100', remaining: '80' }, limits: [{ detail: { limit: '100', used: '70' } }] }, ['Valid', undefined, undefined, undefined, '30/100']],
    ['Z.AI Coding Plan', { data: { limits: [{ percentage: 18 }, { percentage: 40, nextResetTime: 1900000000000 }] } }, ['Valid', undefined, undefined, undefined, '60%']],
  ];
  for (const [name, body, expected] of cases) {
    assert.deepEqual(fields(await run(name, { '': [200, body] }), 'balance', 'quota', 'used', 'display'), expected, name);
  }
});
test('README lists every provider with an icon that exists', () => {
  const rows = [...readFileSync('README.md', 'utf8').matchAll(/^\| <img src="([^"]+)"[^>]*> \*\*(.+?)\*\*/gm)];
  assert.deepEqual(rows.map((r) => r[2]).sort(), [...PROVIDERS].sort());
  for (const [, icon] of rows) assert.ok(existsSync(icon), icon);
  const readme = readFileSync('README.md', 'utf8');
  const groups = [...readme.matchAll(/<summary><b>.+?<\/b> \((\d+)\)<\/summary>([\s\S]*?)<\/details>/g)];
  for (const [, count, body] of groups) assert.equal(body.match(/^\| <img/gm).length, Number(count));
  assert.equal(groups.reduce((sum, g) => sum + Number(g[1]), 0), PROVIDERS.length);
  assert.ok(readme.includes(`badge/providers-${PROVIDERS.length}-`));
});
