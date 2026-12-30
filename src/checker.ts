import { Platform, requestUrl } from 'obsidian';
import { COMPAT_PROVIDERS, CompatProvider } from './compat';

// ============================================================
// Types
// ============================================================

/** Stored API key entry with provider association. */
export interface APIKey {
  /** Unique identifier: `provider:key` */
  id: string;
  /** Provider name (must match PROVIDERS constant) */
  provider: string;
  /** Raw API key string */
  key: string;
  /** Optional console access token (AgentRouter `/api/user/self` balance) */
  consoleToken?: string;
  /** Optional console user id (New-Api-User header for `/api/user/self`) */
  consoleUserId?: string;
}

/** Result of a provider key validation check. */
/** One rate-limit window with its own percent and reset time (e.g. Claude Code 5h / 7d). */
export interface LimitWindow {
  /** Short label shown in the table, e.g. "5h" or "7d" */
  label: string;
  /** Used percentage of the window (0–100+) */
  percent: number;
  /** ISO timestamp when this window resets */
  resetsAt?: string;
  /** Provider-reported severity, e.g. "critical" */
  severity?: string;
}

export interface CheckResult {
  /** Unique identifier: `provider:key` */
  id: string;
  /** Provider name */
  provider: string;
  /** Check outcome */
  status: 'Valid' | 'Invalid' | 'Error' | 'No balance';
  /** Human-readable detail (usage, error message, etc.) */
  details: string;
  /** Account balance in USD (only for providers that expose it) */
  balance?: number;
  /** ISO timestamp when the exhausted limit resets (only when relevant) */
  resetAt?: string;
  /** Optional short text rendered instead of the status label (e.g. free-request count) */
  display?: string;
  /** Amount spent in USD (shown in the Used column) */
  used?: number;
  /** Spending cap in USD; null means the provider confirmed there is no cap, undefined means unknown */
  quota?: number | null;
  /** Key expiration as unix seconds; null means unlimited/no expiration, undefined means unknown */
  expiresAt?: number | null;
  /** Subscription plan name (e.g. Claude Code "Pro"/"Max") */
  plan?: string;
  /** Per-window rate limits rendered as their own block instead of the plain status text */
  windows?: LimitWindow[];
}

// ============================================================
// Constants
// ============================================================

/** All supported AI provider names. */
export const PROVIDERS: readonly string[] = [
  'OpenRouter',
  'AgentRouter',
  'TokenHarbor',
  'SandBase',
  'TokenRouter',
  'Inferway',
  'NVIDIA',
  'XingchiAPI',
  'Z.AI',
  'Google',
  'OpenCode',
  'Ollama',
  'Claude Code API',
  'Claude Code Plan',
  'Groq',
  'Mistral',
  'Exa',
  'ElevenLabs',
  'Context7',
  'OpenAI',
  'DeepSeek',
  'xAI',
  'Moonshot AI',
  'Together AI',
  'Fireworks',
  'Cerebras',
  'Perplexity',
  'Cohere',
  'Hugging Face',
  'Vercel AI Gateway',
  'Venice AI',
  'Novita AI',
  'DeepInfra',
  'MiniMax',
  'Xiaomi MiMo',
  'Poe',
  'Tavily',
  'Firecrawl',
  'Supermemory',
  ...Object.keys(COMPAT_PROVIDERS),
];

/** Union type of all supported provider names. */
export type Provider = typeof PROVIDERS[number];

/** User-Agent required by AgentRouter's API gateway. */
const AGENTROUTER_USER_AGENT: string = 'opencode/0.15.0';

/** Model used for the AgentRouter one-token probe request. */
const AGENTROUTER_PROBE_MODEL: string = 'deepseek-v4.1-flash';

/** Remaining AgentRouter balance at or below this is flagged as LIMIT. */
const LOW_BALANCE_USD: number = 1;

// ============================================================
// HTTP Helpers
// ============================================================

/** HTTP response with status code, body text, and (optionally) response headers. */
interface HttpResponse {
  status: number;
  text: string;
  headers?: Record<string, string>;
}

/** Response shape from AgentRouter's `/v1/dashboard/billing/usage` endpoint (cents). */
interface AgentRouterUsageBody {
  total_usage?: number;
}

/** Response shape from AgentRouter's `/v1/dashboard/billing/subscription` endpoint. */
interface AgentRouterSubscriptionBody {
  soft_limit_usd?: number;
  hard_limit_usd?: number;
  access_until?: number;
}

/** Response shape from AgentRouter's new-api `/api/usage/token/` endpoint. */
interface AgentRouterTokenUsageBody {
  data?: {
    total_granted?: number;
    total_used?: number;
    total_available?: number;
    unlimited_quota?: boolean;
    expires_at?: number;
    user_quota?: {
      total_available?: number;
      total_used?: number;
    };
  };
}

/** Response shape from AgentRouter's `/api/status` endpoint (quota unit). */
interface AgentRouterStatusBody {
  data?: {
    quota_per_unit?: number;
  };
}

/** Response shape from AgentRouter's `/api/user/self` console endpoint. */
interface AgentRouterAccountBody {
  success?: boolean;
  message?: string;
  data?: {
    quota?: number;
    used_quota?: number;
    username?: string;
  };
}

/** Response shape from TokenHarbor's `/api/cli/free-tier` endpoint. */
interface TokenHarborAllowanceBody {
  plan_name?: string | null;
  on_plan?: boolean;
  plan_used_pct?: number;
  plan_exhausted?: boolean;
  used_pct?: number;
  exhausted?: boolean;
  free_unavailable?: boolean;
  free_unavailable_note?: string;
  reset_at?: string;
  activated?: boolean;
  models_enabled?: boolean;
  models?: string[];
}

/** Response shape from TokenRouter's new-api `/api/usage/token/` endpoint. */
interface TokenRouterTokenUsageBody {
  code?: boolean;
  data?: {
    total_granted?: number;
    total_used?: number;
    total_available?: number;
    unlimited_quota?: boolean;
    expires_at?: number;
    user_quota?: {
      total_available?: number;
      total_used?: number;
    };
  };
}

/** Response shape from TokenRouter's `/api/status` endpoint (quota unit). */
interface TokenRouterStatusBody {
  data?: {
    quota_per_unit?: number;
  };
}

/** One spending cap on a XingchiAPI key: its total quota, or a 5h/1d/7d window. */
interface XingchiCap {
  limit?: number;
  remaining?: number;
  reset_at?: string;
}

/** Response shape from XingchiAPI's `/v1/usage` endpoint. */
interface XingchiUsageBody {
  status?: string;
  quota?: XingchiCap;
  rate_limits?: XingchiCap[];
  expires_at?: string;
  balance?: number | null;
  remaining?: number;
  isValid?: boolean;
  unit?: string;
  usage?: {
    total?: {
      actual_cost?: number;
      cost?: number;
    };
  };
}

/** Response shape from Ollama's `/api/balance` endpoint. */
interface OllamaBalanceBody {
  included?: {
    balance_usd?: number;
    allowance_usd?: number;
    period?: {
      from?: string;
      until?: string;
    };
    session?: {
      remaining_percent?: number;
      resets_at?: string;
    };
    weekly?: {
      remaining_percent?: number;
      resets_at?: string;
    };
  };
  purchased?: {
    balance_usd?: number;
  };
}

/** Response shape from Anthropic's OAuth usage endpoint (Claude Code limits). */
interface ClaudeUsageBody {
  five_hour?: {
    utilization?: number;
    utilization_precise?: number;
    resets_at?: string;
  };
  seven_day?: {
    utilization?: number;
    utilization_precise?: number;
    resets_at?: string;
  };
  limits?: Array<{
    kind?: string;
    group?: string;
    percent?: number;
    severity?: string;
    resets_at?: string;
    is_active?: boolean;
  }>;
}

/** Response shape from Anthropic's OAuth profile endpoint (subscription plan). */
interface ClaudeProfileBody {
  account?: {
    has_claude_max?: boolean;
    has_claude_pro?: boolean;
    email?: string;
  };
  organization?: {
    organization_type?: string;
    subscription_status?: string;
  };
}

/** Response shape from Google's API error bodies. */
interface GoogleErrorBody {
  error?: {
    code?: number;
    message?: string;
    status?: string;
    details?: Array<{
      '@type'?: string;
      retryDelay?: string;
      violations?: Array<{ quotaId?: string }>;
    }>;
  };
}

/** Response shape from OpenRouter's `/api/v1/key` endpoint. */
interface OpenRouterKeyBody {
  data?: {
    limit?: number | null;
    limit_reset?: string | null;
    limit_remaining?: number | null;
    usage?: number;
    expires_at?: string | null;
    effective_budget?: {
      limit_usd?: number;
      remaining_usd?: number;
      reset_interval?: string | null;
      resets_at?: string | null;
    } | null;
    free_model_daily_requests?: {
      used?: number;
      limit?: number;
      remaining?: number;
    } | null;
  };
}

/** Response shape from OpenRouter's `/api/v1/credits` endpoint. */
interface OpenRouterCreditsBody {
  data?: {
    total_credits?: number;
    total_usage?: number;
  } | null;
}

/** Parses a JSON response body into the requested shape, returning null on invalid JSON. */
function parseJsonAs<T>(text: string): T | null {
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

/** Returns the next UTC midnight as an ISO timestamp (free-model daily quota reset). */
function nextUtcMidnight(): string {
  const now: Date = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)).toISOString();
}

/** Computes the next rollover for a "daily" / "weekly" / "monthly" reset interval. */
function nextResetForInterval(interval: string | null | undefined): string | undefined {
  if (!interval) return undefined;
  const low: string = interval.toLowerCase();
  const now: Date = new Date();
  if (low === 'daily') return nextUtcMidnight();
  if (low === 'weekly') {
    const daysSinceMonday: number = (now.getUTCDay() + 6) % 7;
    const daysToNextMonday: number = 7 - daysSinceMonday;
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + daysToNextMonday)).toISOString();
  }
  if (low === 'monthly') {
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)).toISOString();
  }
  return undefined;
}

/**
 * Sends a GET request via Obsidian's `requestUrl` with `throw: false`,
 * keeping the response body available on non-2xx statuses.
 */
async function httpsGet(url: string, headers: Record<string, string>): Promise<HttpResponse> {
  const res = await requestUrl({ url, method: 'GET', headers, throw: false });
  return { status: res.status, text: res.text, headers: res.headers };
}

/**
 * Sends a POST request via Obsidian's `requestUrl` with `throw: false`,
 * keeping the response body available on non-2xx statuses.
 */
async function httpsPost(url: string, headers: Record<string, string>, body: string): Promise<HttpResponse> {
  const res = await requestUrl({ url, method: 'POST', headers, body, throw: false });
  return { status: res.status, text: res.text, headers: res.headers };
}

/** Case-insensitive lookup of a response header. */
function headerValue(headers: Record<string, string> | undefined, name: string): string | undefined {
  if (!headers) return undefined;
  const low: string = name.toLowerCase();
  for (const key of Object.keys(headers)) {
    if (key.toLowerCase() === low) return headers[key];
  }
  return undefined;
}

/** Returns the next midnight in America/Los_Angeles as an ISO timestamp (Google free-tier daily quota). */
function nextPacificMidnight(): string {
  const now: Date = new Date();
  const pt: Date = new Date(now.toLocaleString('en-US', { timeZone: 'America/Los_Angeles' }));
  const resetPt: Date = new Date(pt);
  resetPt.setHours(24, 0, 0, 0);
  const offset: number = pt.getTime() - now.getTime();
  return new Date(resetPt.getTime() - offset).toISOString();
}

/** Extracts the reset time from a Google 429 error (RetryInfo delay or free-tier PerDay quota). */
function googleResetAt(text: string): string | undefined {
  const body: GoogleErrorBody | null = parseJsonAs<GoogleErrorBody>(text);
  const details = body?.error?.details ?? [];
  const retry: string | undefined = details.find((d) => d['@type']?.includes('RetryInfo'))?.retryDelay;
  if (retry) {
    const secs: number = parseFloat(retry.replace(/s$/i, ''));
    if (!isNaN(secs)) return new Date(Date.now() + secs * 1000).toISOString();
  }
  const perDay: boolean = details.some((d) => d['@type']?.includes('QuotaFailure') &&
    (d.violations ?? []).some((v) => (v.quotaId ?? '').includes('PerDay')));
  return perDay ? nextPacificMidnight() : undefined;
}

/** Converts an X-RateLimit-Reset header (unix seconds or ISO 8601) to an ISO timestamp. */
function parseResetHeader(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const trimmed: string = value.trim();
  if (/^\d+$/.test(trimmed)) {
    const secs: number = parseInt(trimmed, 10);
    return secs > 0 ? new Date(secs * 1000).toISOString() : undefined;
  }
  const d: Date = new Date(trimmed);
  return isNaN(d.getTime()) ? undefined : d.toISOString();
}

/** Converts a Groq duration header ("2m59.56s", "7.66s", "1d2h") to an ISO timestamp from now. */
function groqResetAt(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const trimmed: string = value.trim();
  if (/^\d+(\.\d+)?$/.test(trimmed)) return new Date(Date.now() + parseFloat(trimmed) * 1000).toISOString();
  const units: RegExp = /(\d+(?:\.\d+)?)(ms|h|m|s|d)/gi;
  let total: number = 0;
  let matched: boolean = false;
  let part: RegExpExecArray | null;
  while ((part = units.exec(trimmed)) !== null) {
    matched = true;
    const amount: number = parseFloat(part[1]);
    const unit: string = part[2].toLowerCase();
    if (unit === 'ms') total += amount / 1000;
    else if (unit === 's') total += amount;
    else if (unit === 'm') total += amount * 60;
    else if (unit === 'h') total += amount * 3600;
    else total += amount * 86400;
  }
  return matched ? new Date(Date.now() + total * 1000).toISOString() : undefined;
}

/** Shape of a provider JSON error body. */
interface ApiErrorBody {
  error?: string | { message?: string };
  message?: string;
}

/** Extracts a human-readable error message from a response body. */
function errorText(text: string): string {
  const body: ApiErrorBody | null = parseJsonAs<ApiErrorBody>(text);
  if (!body) return text;
  if (typeof body.error === 'string') return body.error;
  if (body.error && typeof body.error.message === 'string') return body.error.message;
  return typeof body.message === 'string' ? body.message : text;
}

/** Parsed balance info from an "insufficient balance" error message. */
interface ParsedBalance {
  balance?: number;
  required?: number;
}

/** Extracts the current balance (and required minimum) from an AgentRouter error message. */
function parseBalanceFromError(message: string): ParsedBalance {
  const out: ParsedBalance = {};
  const amounts: number[] = [];
  const currencyRe = /(?:\$|¥|￥|USD\s*)\s*([0-9]+(?:\.[0-9]+)?)/gi;
  let m: RegExpExecArray | null;
  while ((m = currencyRe.exec(message)) !== null) {
    const v: number = parseFloat(m[1]);
    if (!isNaN(v)) amounts.push(v);
  }
  if (amounts.length > 0) {
    out.balance = amounts[0];
    if (amounts.length > 1) out.required = amounts[1];
    return out;
  }
  const balMatch: RegExpMatchArray | null = message.match(/(?:当前余额|余额|balance)[^0-9]{0,24}([0-9]+(?:\.[0-9]+)?)/i);
  if (balMatch) {
    const v: number = parseFloat(balMatch[1]);
    if (!isNaN(v)) out.balance = v;
  }
  const reqMatch: RegExpMatchArray | null = message.match(/(?:至少需要|需要|at least|required|need)[^0-9]{0,24}([0-9]+(?:\.[0-9]+)?)/i);
  if (reqMatch) {
    const v: number = parseFloat(reqMatch[1]);
    if (!isNaN(v)) out.required = v;
  }
  return out;
}

/** Races a promise against a timeout so a slow endpoint cannot stall the whole check. */
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | undefined> {
  return Promise.race([promise, new Promise<undefined>((resolve) => { window.setTimeout(resolve, ms); })]);
}

/** Result of the console `/api/user/self` balance lookup. */
interface AgentRouterAccountResult {
  balance?: number;
  mismatch?: boolean;
}

/** Fetches the real account balance for an AgentRouter key via its console access token. */
async function fetchAgentRouterAccount(consoleToken: string, userId: string | undefined, quotaPerUnit: number): Promise<AgentRouterAccountResult> {
  try {
    const accountHeaders: Record<string, string> = {
      'Authorization': 'Bearer ' + consoleToken,
      'User-Agent': AGENTROUTER_USER_AGENT,
    };
    if (userId) accountHeaders['New-Api-User'] = userId;
    const res: HttpResponse = await httpsGet('https://agentrouter.org/api/user/self', accountHeaders);
    if (res.status !== 200) {
      const msg: string = errorText(res.text);
      if (/不匹配|mismatch/i.test(msg)) return { mismatch: true };
      return {};
    }
    const account: AgentRouterAccountBody | null = parseJsonAs<AgentRouterAccountBody>(res.text);
    const accountQuota: number | undefined = account?.data?.quota;
    if (account?.success === false || typeof accountQuota !== 'number') return {};
    return { balance: accountQuota / quotaPerUnit };
  } catch {
    return {};
  }
}

/** Sends a minimal one-token chat request to confirm AgentRouter accepts real traffic. */
async function probeAgentRouter(key: string): Promise<{ ok: boolean; insufficient: boolean; message: string }> {
  try {
    const res: HttpResponse = await httpsPost('https://agentrouter.org/v1/chat/completions', {
      'Authorization': 'Bearer ' + key,
      'User-Agent': AGENTROUTER_USER_AGENT,
      'content-type': 'application/json',
    }, JSON.stringify({
      model: AGENTROUTER_PROBE_MODEL,
      max_tokens: 1,
      messages: [{ role: 'user', content: 'hi' }],
    }));
    if (res.status === 200) return { ok: true, insufficient: false, message: '' };
    const msg: string = errorText(res.text);
    const insufficient: boolean = res.status === 402 || res.status === 429 ||
      /balance|credit|quota|insufficient|余额|额度|不足/i.test(msg);
    return { ok: false, insufficient, message: msg };
  } catch {
    return { ok: false, insufficient: false, message: '' };
  }
}

// ============================================================
// Result Helpers
// ============================================================

/** Creates a successful check result. */
function ok(id: string, provider: string, details: string = 'OK'): CheckResult {
  return { id, provider, status: 'Valid', details };
}

/** Creates an invalid key check result. */
function invalid(id: string, provider: string, details: string = 'Invalid key'): CheckResult {
  return { id, provider, status: 'Invalid', details };
}

/** Creates a rate-limited / out-of-credits check result. */
function noBalance(id: string, provider: string, details: string = ''): CheckResult {
  return { id, provider, status: 'No balance', details };
}

/** Creates a network/server error check result. */
export function error(id: string, provider: string, details: string = 'Network error'): CheckResult {
  return { id, provider, status: 'Error', details };
}

/** Creates an HTTP error check result with status code. */
function httpError(id: string, provider: string, status: number): CheckResult {
  return { id, provider, status: 'Error', details: 'HTTP ' + status };
}

// ============================================================
// Provider Checkers
// ============================================================

/** Checks AgentRouter key via billing endpoints plus a one-token chat probe (detects balance errors). */
async function checkAgentRouter(id: string, key: string, consoleToken?: string, consoleUserId?: string): Promise<CheckResult> {
  try {
    const headers: Record<string, string> = {
      'Authorization': 'Bearer ' + key,
      'User-Agent': AGENTROUTER_USER_AGENT,
    };
    const [usageRes, subRes, tokenUsageRes, statusRes]: [HttpResponse, HttpResponse, HttpResponse, HttpResponse] = await Promise.all([
      httpsGet('https://agentrouter.org/v1/dashboard/billing/usage', headers),
      httpsGet('https://agentrouter.org/v1/dashboard/billing/subscription', headers),
      httpsGet('https://agentrouter.org/api/usage/token/', headers),
      httpsGet('https://agentrouter.org/api/status', {}),
    ]);
    const failed: HttpResponse = usageRes.status !== 200 ? usageRes : subRes;
    if (failed.status === 401 || failed.status === 403) return invalid(id, 'AgentRouter');
    if (failed.status === 402 || failed.status === 429) return noBalance(id, 'AgentRouter');
    if (failed.status !== 200) return httpError(id, 'AgentRouter', failed.status);

    const usage: AgentRouterUsageBody | null = parseJsonAs<AgentRouterUsageBody>(usageRes.text);
    const sub: AgentRouterSubscriptionBody | null = parseJsonAs<AgentRouterSubscriptionBody>(subRes.text);
    if (!usage || !sub) return error(id, 'AgentRouter', 'Unexpected response');
    const totalUsage: number | undefined = usage.total_usage;
    const softLimit: number | undefined = sub.soft_limit_usd;
    const hardLimit: number | undefined = sub.hard_limit_usd;
    if (typeof totalUsage !== 'number' || typeof softLimit !== 'number' || typeof hardLimit !== 'number') {
      return error(id, 'AgentRouter', 'Unexpected response');
    }

    const usedUsd: number = totalUsage / 100;
    const accessUntil: number = typeof sub.access_until === 'number' ? sub.access_until : 0;
    const expiresAt: number | null = accessUntil > 0 ? accessUntil : null;
    if (accessUntil > 0 && accessUntil * 1000 < Date.now()) {
      const expired: CheckResult = noBalance(id, 'AgentRouter', 'Expired');
      expired.used = usedUsd;
      expired.expiresAt = expiresAt;
      return expired;
    }

    const UNLIMITED_SENTINEL: number = 100_000_000;
    const unlimited: boolean = hardLimit >= UNLIMITED_SENTINEL - 1 || softLimit >= UNLIMITED_SENTINEL - 1;
    const limitUsd: number = unlimited ? 0 : Math.min(hardLimit, softLimit);
    const remaining: number = unlimited ? 0 : limitUsd - usedUsd;

    // Balance from new-api's token-info endpoint (`/api/usage/token/`) when the deployment exposes it.
    // Quota values there are raw quota units; `/api/status` reports quota_per_unit (default 500000).
    const statusBody: AgentRouterStatusBody | null = statusRes.status === 200 ? parseJsonAs<AgentRouterStatusBody>(statusRes.text) : null;
    const quotaPerUnit: number = typeof statusBody?.data?.quota_per_unit === 'number' && statusBody.data.quota_per_unit > 0
      ? statusBody.data.quota_per_unit
      : 500000;
    let walletBalance: number | undefined;
    let insufficient: boolean = false;
    if (tokenUsageRes.status === 200) {
      const tokenUsage: AgentRouterTokenUsageBody | null = parseJsonAs<AgentRouterTokenUsageBody>(tokenUsageRes.text);
      const ud = tokenUsage?.data;
      if (ud?.user_quota && typeof ud.user_quota.total_available === 'number') {
        walletBalance = ud.user_quota.total_available / quotaPerUnit;
      }
    }

    // Real account balance via the console access token (`/api/user/self`), when the user stored one.
    // With a console token the balance is authoritative, so the paid chat probe is skipped.
    if (consoleToken) {
      const account: AgentRouterAccountResult = await fetchAgentRouterAccount(consoleToken, consoleUserId, quotaPerUnit);
      if (account.mismatch) return error(id, 'AgentRouter', 'Console token mismatch');
      if (account.balance !== undefined) walletBalance = account.balance;
    } else {
      const probe = await probeAgentRouter(key);
      insufficient = probe.insufficient;
      if (probe.insufficient) {
        const parsed: ParsedBalance = parseBalanceFromError(probe.message);
        if (parsed.balance !== undefined) walletBalance = parsed.balance;
      }
    }

    // `remaining` is what is left of the key's own limit: it can block the key, but it is not the wallet,
    // so without a wallet figure the Balance column stays empty.
    const balance: number | undefined = walletBalance;
    const result: CheckResult = insufficient || (balance !== undefined && balance <= 0) || (!unlimited && remaining <= 0)
      ? noBalance(id, 'AgentRouter')
      : ok(id, 'AgentRouter');
    result.used = usedUsd;
    result.expiresAt = expiresAt;
    result.quota = unlimited ? null : limitUsd;
    if (balance !== undefined) result.balance = Math.max(0, balance);
    return result;
  } catch { return error(id, 'AgentRouter'); }
}

/** Checks OpenRouter key via its key and credits endpoints (no chat request is sent). */
async function checkOpenRouter(id: string, key: string, _consoleToken?: string, _consoleUserId?: string): Promise<CheckResult> {
  try {
    const headers: Record<string, string> = { 'Authorization': 'Bearer ' + key };
    const keyRes: HttpResponse = await httpsGet('https://openrouter.ai/api/v1/key', headers);
    if (keyRes.status === 401 || keyRes.status === 403) return invalid(id, 'OpenRouter');
    if (keyRes.status === 402 || keyRes.status === 429) return noBalance(id, 'OpenRouter');
    if (keyRes.status !== 200) return httpError(id, 'OpenRouter', keyRes.status);

    const keyBody: OpenRouterKeyBody | null = parseJsonAs<OpenRouterKeyBody>(keyRes.text);
    const data = keyBody?.data;
    if (!data) return error(id, 'OpenRouter', 'Unexpected response');

    // `limit`/`limit_remaining` cap this key only; the money on the account comes from `/credits`,
    // which answers 403 for non-admin organization keys (the balance is then unknown, not zero).
    const creditsRes: HttpResponse = await httpsGet('https://openrouter.ai/api/v1/credits', headers);
    const credits = creditsRes.status === 200 ? parseJsonAs<OpenRouterCreditsBody>(creditsRes.text)?.data : null;
    const balance: number | undefined = typeof credits?.total_credits === 'number' && typeof credits.total_usage === 'number'
      ? credits.total_credits - credits.total_usage
      : undefined;

    const expiresMs: number | null = typeof data.expires_at === 'string' ? new Date(data.expires_at).getTime() : null;
    const withFields = (result: CheckResult): CheckResult => {
      if (balance !== undefined) result.balance = Math.max(0, balance);
      if (typeof data.usage === 'number') result.used = data.usage;
      // A key without its own limit can still be capped by a workspace or member budget.
      if (data.limit !== undefined) result.quota = data.limit ?? data.effective_budget?.limit_usd ?? null;
      if (data.expires_at !== undefined) result.expiresAt = expiresMs !== null && !isNaN(expiresMs) ? expiresMs : null;
      return result;
    };
    if (expiresMs !== null && !isNaN(expiresMs) && expiresMs < Date.now()) return withFields(invalid(id, 'OpenRouter', 'Expired'));

    const budget = data.effective_budget ?? null;
    const keyLimitSpent: boolean = typeof data.limit_remaining === 'number' && data.limit_remaining <= 0;
    const budgetSpent: boolean = typeof budget?.remaining_usd === 'number' && budget.remaining_usd <= 0;
    if (keyLimitSpent || budgetSpent) {
      const result: CheckResult = withFields(noBalance(id, 'OpenRouter', 'Key limit'));
      const resetAt: string | undefined = (budgetSpent ? budget?.resets_at ?? nextResetForInterval(budget?.reset_interval) : undefined)
        ?? nextResetForInterval(data.limit_reset);
      if (resetAt) result.resetAt = resetAt;
      return result;
    }

    // Free models keep working at a zero balance until the daily request allowance runs out.
    const free = data.free_model_daily_requests ?? null;
    const freeLimit: number | undefined = typeof free?.limit === 'number' ? free.limit : undefined;
    const freeRemaining: number | undefined = typeof free?.remaining === 'number'
      ? free.remaining
      : (freeLimit !== undefined && typeof free?.used === 'number' ? freeLimit - free.used : undefined);
    const freeLeft: boolean = freeRemaining !== undefined && freeRemaining > 0;
    const spent: boolean = !freeLeft && balance !== undefined && balance <= 0;
    const result: CheckResult = withFields(spent ? noBalance(id, 'OpenRouter') : ok(id, 'OpenRouter'));
    if (freeRemaining !== undefined && freeLimit !== undefined) {
      result.display = formatCounter(Math.max(0, freeRemaining), freeLimit);
      if (freeRemaining < freeLimit) result.resetAt = nextUtcMidnight();
    }
    return result;
  } catch { return error(id, 'OpenRouter'); }
}

/** Checks TokenHarbor key via its key-scoped allowance endpoint. */
async function checkTokenHarbor(id: string, key: string): Promise<CheckResult> {
  try {
    // Cache-busting query: the endpoint is cacheable per URL, and Obsidian's HTTP cache is keyed by URL,
    // so without a unique value concurrent checks of different keys could reuse the previous key's allowance.
    const nonce: string = Date.now() + '-' + Math.random().toString(36).slice(2);
    const res: HttpResponse = await httpsGet('https://tokenharbor.ai/api/cli/free-tier?t=' + nonce, {
      'Authorization': 'Bearer ' + key,
    });
    if (res.status === 401 || res.status === 403) return invalid(id, 'TokenHarbor');
    if (res.status === 402 || res.status === 429) return noBalance(id, 'TokenHarbor');
    if (res.status !== 200) return httpError(id, 'TokenHarbor', res.status);

    const body: TokenHarborAllowanceBody | null = parseJsonAs<TokenHarborAllowanceBody>(res.text);
    if (!body) return error(id, 'TokenHarbor', 'Unexpected response');

    const freeUnavailable: boolean = body.free_unavailable === true;
    const freeExhausted: boolean = body.exhausted === true || freeUnavailable;
    const planExhausted: boolean = body.on_plan === true && body.plan_exhausted === true;
    const blocked: boolean = freeExhausted && (body.on_plan !== true || planExhausted);
    if (blocked) {
      const result: CheckResult = noBalance(id, 'TokenHarbor');
      if (!freeUnavailable && typeof body.reset_at === 'string') result.resetAt = body.reset_at;
      return result;
    }
    const result: CheckResult = ok(id, 'TokenHarbor');
    const pct: number | undefined = body.on_plan === true && typeof body.plan_used_pct === 'number' && body.plan_used_pct > 0
      ? body.plan_used_pct
      : (typeof body.used_pct === 'number' ? body.used_pct : undefined);
    if (pct !== undefined && pct > 0) result.display = pct + '%';
    if (typeof body.reset_at === 'string') result.resetAt = body.reset_at;
    return result;
  } catch { return error(id, 'TokenHarbor'); }
}

/** Response shape from SandBase's `/v1/account/balance` endpoint. */
interface SandBaseBalanceBody {
  balance?: string | number;
  bonus_balance?: string;
  cash_balance?: string;
  credit_limit?: string | null;
  alert_threshold?: string | null;
}

/** Maps a SandBase 429 response: daily free-model limit → LIMIT with next UTC midnight; other rate limits → Error with Retry-After reset. */
function sandBaseRateLimited(id: string, res: HttpResponse): CheckResult {
  const msg: string = errorText(res.text).toLowerCase();
  const daily: boolean = msg.includes('daily') || msg.includes('free model');
  let resetAt: string | undefined;
  if (daily) {
    resetAt = nextUtcMidnight();
  } else {
    const retryAfter: string | undefined = headerValue(res.headers, 'retry-after');
    if (retryAfter) {
      const secs: number = parseInt(retryAfter, 10);
      if (!isNaN(secs)) resetAt = new Date(Date.now() + secs * 1000).toISOString();
    }
  }
  const result: CheckResult = daily ? noBalance(id, 'SandBase') : error(id, 'SandBase', 'Rate limited');
  if (resetAt) result.resetAt = resetAt;
  return result;
}

/** Checks SandBase key via `/v1/account/balance` (+ a chat probe when balance is healthy). */
async function checkSandBase(id: string, key: string): Promise<CheckResult> {
  try {
    const headers: Record<string, string> = { 'Authorization': 'Bearer ' + key };
    const res: HttpResponse = await httpsGet('https://api.sandbase.ai/v1/account/balance', headers);
    const msg: string = errorText(res.text).toLowerCase();
    if (res.status === 401) {
      if (msg.includes('expired')) return invalid(id, 'SandBase', 'Expired');
      if (msg.includes('revoked')) return invalid(id, 'SandBase', 'Revoked');
      return invalid(id, 'SandBase');
    }
    if (res.status === 402) return noBalance(id, 'SandBase');
    if (res.status === 403) return invalid(id, 'SandBase', 'Insufficient scope');
    if (res.status === 429) return sandBaseRateLimited(id, res);
    if (res.status !== 200) return httpError(id, 'SandBase', res.status);

    const body: SandBaseBalanceBody | null = parseJsonAs<SandBaseBalanceBody>(res.text);
    if (!body) return error(id, 'SandBase', 'Unexpected response');
    const rawBalance: number = typeof body.balance === 'number'
      ? body.balance
      : (typeof body.balance === 'string' ? parseFloat(body.balance) : NaN);
    const balance: number | undefined = isNaN(rawBalance) ? undefined : rawBalance;

    // Probe the free model so a free-model daily limit surfaces as LIMIT with its 00:00 UTC reset.
    const probe: HttpResponse = await httpsPost('https://api.sandbase.ai/v1/chat/completions', {
      ...headers,
      'content-type': 'application/json',
    }, JSON.stringify({
      model: 'deepseek/deepseek-v4.1-flash:free',
      max_tokens: 1,
      messages: [{ role: 'user', content: 'hi' }],
    }));
    if (probe.status === 200) {
      const result: CheckResult = ok(id, 'SandBase');
      if (balance !== undefined) result.balance = balance;
      return result;
    }
    const pmsg: string = errorText(probe.text).toLowerCase();
    if (probe.status === 401) {
      if (pmsg.includes('expired')) return invalid(id, 'SandBase', 'Expired');
      if (pmsg.includes('revoked')) return invalid(id, 'SandBase', 'Revoked');
      return invalid(id, 'SandBase');
    }
    if (probe.status === 402) {
      const result: CheckResult = noBalance(id, 'SandBase');
      if (balance !== undefined) result.balance = balance;
      return result;
    }
    if (probe.status === 429) {
      let result: CheckResult;
      if (pmsg.includes('free model daily limit') || pmsg.includes('daily limit')) {
        result = noBalance(id, 'SandBase');
        result.resetAt = nextUtcMidnight();
      } else {
        result = sandBaseRateLimited(id, probe);
      }
      if (balance !== undefined) result.balance = balance;
      return result;
    }
    if (probe.status === 403) return invalid(id, 'SandBase', 'Insufficient scope');
    // The balance route already proved the key; a probe-side 5xx or 404 is a provider
    // failure, not a key failure, so the key stays Valid without extra details.
    if (probe.status >= 500 || probe.status === 400 || probe.status === 404) {
      const result: CheckResult = ok(id, 'SandBase');
      if (balance !== undefined) result.balance = balance;
      return result;
    }
    return httpError(id, 'SandBase', probe.status);
  } catch { return error(id, 'SandBase'); }
}

/** Checks TokenRouter key via its new-api token-info endpoint. */
async function checkTokenRouter(id: string, key: string): Promise<CheckResult> {
  try {
    const headers: Record<string, string> = { 'Authorization': 'Bearer ' + key };
    const nonce: string = Date.now() + '-' + Math.random().toString(36).slice(2);
    const [infoRes, statusRes]: [HttpResponse, HttpResponse] = await Promise.all([
      httpsGet('https://api.tokenrouter.com/api/usage/token/?t=' + nonce, headers),
      httpsGet('https://api.tokenrouter.com/api/status', {}),
    ]);
    const msg: string = errorText(infoRes.text);
    const lowMsg: string = msg.toLowerCase();
    if (infoRes.status === 401) return invalid(id, 'TokenRouter');
    if (infoRes.status === 403) {
      if (lowMsg.includes('ip_not_allowed') || lowMsg.includes('ip access denied')) {
        return invalid(id, 'TokenRouter', 'IP not allowed');
      }
      return invalid(id, 'TokenRouter');
    }
    if (infoRes.status === 402) return noBalance(id, 'TokenRouter');
    if (infoRes.status === 429) return error(id, 'TokenRouter', 'Rate limited');
    if (infoRes.status !== 200) return httpError(id, 'TokenRouter', infoRes.status);

    const info: TokenRouterTokenUsageBody | null = parseJsonAs<TokenRouterTokenUsageBody>(infoRes.text);
    if (!info || info.code === false) return error(id, 'TokenRouter', 'Unexpected response');
    const data = info.data;
    if (!data) return error(id, 'TokenRouter', 'Unexpected response');

    const statusBody: TokenRouterStatusBody | null = statusRes.status === 200 ? parseJsonAs<TokenRouterStatusBody>(statusRes.text) : null;
    const quotaPerUnit: number = typeof statusBody?.data?.quota_per_unit === 'number' && statusBody.data.quota_per_unit > 0
      ? statusBody.data.quota_per_unit
      : 500000;
    const unlimited: boolean = data.unlimited_quota === true;
    const balance: number | undefined = typeof data.user_quota?.total_available === 'number'
      ? data.user_quota.total_available / quotaPerUnit
      : undefined;
    const keyLeft: number = !unlimited && typeof data.total_available === 'number'
      ? data.total_available / quotaPerUnit
      : Infinity;
    const quota: number | undefined = !unlimited && typeof data.total_granted === 'number'
      ? data.total_granted / quotaPerUnit
      : undefined;
    const used: number | undefined = typeof data.total_used === 'number' ? data.total_used / quotaPerUnit : undefined;
    const expiresRaw: number | undefined = typeof data.expires_at === 'number' ? data.expires_at : undefined;
    const expiresAt: number | null | undefined = expiresRaw === undefined ? undefined : (expiresRaw > 0 ? expiresRaw : null);

    const withFields = (r: CheckResult): CheckResult => {
      if (used !== undefined) r.used = used;
      if (unlimited) r.quota = null;
      else if (quota !== undefined) r.quota = quota;
      if (expiresAt !== undefined) r.expiresAt = expiresAt;
      return r;
    };
    // Whichever runs out first, the wallet or the key's own limit, blocks the key.
    const left: number = Math.max(0, Math.min(balance ?? Infinity, keyLeft));
    const low: boolean = left <= LOW_BALANCE_USD;
    const r: CheckResult = withFields(low ? noBalance(id, 'TokenRouter') : ok(id, 'TokenRouter'));
    if (low) r.display = '$' + left.toFixed(2);
    if (balance !== undefined) r.balance = Math.max(0, balance);
    return r;
  } catch { return error(id, 'TokenRouter'); }
}

/** Checks Inferway key via a one-token chat completion probe (account billing endpoints are not available to API keys). */
async function checkInferway(id: string, key: string): Promise<CheckResult> {
  try {
    const res: HttpResponse = await httpsPost('https://api.inferway.ai/v1/chat/completions', {
      'Authorization': 'Bearer ' + key,
      'content-type': 'application/json',
    }, JSON.stringify({
      model: 'qwen/qwen4-35b-a3b-uncensored',
      max_tokens: 1,
      messages: [{ role: 'user', content: 'hi' }],
    }));
    if (res.status === 200) return ok(id, 'Inferway');
    const msg: string = errorText(res.text).toLowerCase();
    if (res.status === 401) return invalid(id, 'Inferway');
    if (res.status === 402) return noBalance(id, 'Inferway');
    if (res.status === 403) return invalid(id, 'Inferway', 'Access denied');
    if (res.status === 429) {
      const result: CheckResult = noBalance(id, 'Inferway');
      const resetAt: string | undefined = parseResetHeader(headerValue(res.headers, 'x-ratelimit-reset'));
      if (resetAt) result.resetAt = resetAt;
      if (msg.includes('free') || msg.includes('quota') || msg.includes('limit')) result.details = '';
      return result;
    }
    return httpError(id, 'Inferway', res.status);
  } catch { return error(id, 'Inferway'); }
}

/** Checks NVIDIA NIM key via a one-token chat probe (the models list is public and ignores auth). */
async function checkNvidia(id: string, key: string): Promise<CheckResult> {
  try {
    const res: HttpResponse = await httpsPost('https://integrate.api.nvidia.com/v1/chat/completions', {
      'Authorization': 'Bearer ' + key,
      'content-type': 'application/json',
    }, JSON.stringify({
      model: 'qwen/qwen4-35b-a3b',
      max_tokens: 1,
      messages: [{ role: 'user', content: 'hi' }],
    }));
    if (res.status === 200) return ok(id, 'NVIDIA');
    if (res.status === 401 || res.status === 403) return invalid(id, 'NVIDIA');
    if (res.status === 402) return noBalance(id, 'NVIDIA');
    // 404 ("Function not found for account") means the credential authenticated but the probe model is unavailable.
    if (res.status === 404) return ok(id, 'NVIDIA');
    if (res.status === 429) {
      const result: CheckResult = error(id, 'NVIDIA', 'Rate limited');
      const retryAfter: string | undefined = headerValue(res.headers, 'retry-after');
      if (retryAfter) {
        const secs: number = parseInt(retryAfter, 10);
        if (!isNaN(secs)) result.resetAt = new Date(Date.now() + secs * 1000).toISOString();
      }
      return result;
    }
    return httpError(id, 'NVIDIA', res.status);
  } catch { return error(id, 'NVIDIA'); }
}

/** Checks a key of a sub2api gateway (XingchiAPI and others) via `/v1/usage` (balance + total spent). */
async function checkSub2api(id: string, key: string, provider: string, baseUrl: string): Promise<CheckResult> {
  try {
    const res: HttpResponse = await httpsGet(baseUrl + '/usage', {
      'Authorization': 'Bearer ' + key,
    });
    if (res.status === 401 || res.status === 403) return invalid(id, provider);
    if (res.status === 402) return noBalance(id, provider);
    if (res.status === 429) return error(id, provider, 'Rate limited');
    if (res.status !== 200) return httpError(id, provider, res.status);

    const body: XingchiUsageBody | null = parseJsonAs<XingchiUsageBody>(res.text);
    if (!body) return error(id, provider, 'Unexpected response');
    if (body.isValid === false) return invalid(id, provider);
    if (body.status === 'expired') return invalid(id, provider, 'Expired');

    const total = body.usage?.total;
    const used: number | undefined = total && typeof total.actual_cost === 'number'
      ? total.actual_cost
      : (total && typeof total.cost === 'number' ? total.cost : undefined);

    // `remaining` is what the key or plan may still spend (-1 = no cap); only `balance` is the wallet.
    const spent: boolean = body.status === 'quota_exhausted'
      || body.remaining === 0
      || (typeof body.balance === 'number' && body.balance <= 0);
    const caps: XingchiCap[] = [...(body.quota ? [body.quota] : []), ...(body.rate_limits ?? [])];
    // The cap with the least left is the one that blocks first.
    const cap: XingchiCap | undefined = caps.sort((a, b) => (a.remaining ?? Infinity) - (b.remaining ?? Infinity))[0];
    const r: CheckResult = spent || (cap?.remaining !== undefined && cap.remaining <= 0)
      ? noBalance(id, provider)
      : ok(id, provider);
    if (typeof body.balance === 'number') {
      r.balance = Math.max(0, body.balance);
      r.quota = null;
    }
    if (cap?.limit !== undefined) r.quota = cap.limit;
    if (cap?.reset_at) r.resetAt = cap.reset_at;
    if (body.expires_at) r.expiresAt = new Date(body.expires_at).getTime();
    if (used !== undefined) r.used = used;
    return r;
  } catch { return error(id, provider); }
}

/** Checks Z.AI key via the model list (fast, free) plus a short chat probe (free-model limit detection). */
async function checkZai(id: string, key: string): Promise<CheckResult> {
  try {
    const authHeader: Record<string, string> = { 'Authorization': 'Bearer ' + key };
    // The model list proves the key without spending tokens and answers even while chat is overloaded.
    const models: HttpResponse = await httpsGet('https://api.z.ai/api/paas/v4/models', authHeader);
    if (models.status === 401 || models.status === 403) return invalid(id, 'Z.AI');
    if (models.status === 429) {
      const result: CheckResult = error(id, 'Z.AI', 'Rate limited');
      const retryAfter: string | undefined = headerValue(models.headers, 'retry-after');
      if (retryAfter) {
        const secs: number = parseInt(retryAfter, 10);
        if (!isNaN(secs)) result.resetAt = new Date(Date.now() + secs * 1000).toISOString();
      }
      return result;
    }
    if (models.status !== 200) return httpError(id, 'Z.AI', models.status);

    const headers: Record<string, string> = { ...authHeader, 'content-type': 'application/json' };
    const probe = (model: string): Promise<HttpResponse> => httpsPost('https://api.z.ai/api/paas/v4/chat/completions',
      headers, JSON.stringify({ model, max_tokens: 1, messages: [{ role: 'user', content: 'hi' }] }));
    // Z.AI signals model overload (code 1305) in English or Chinese depending on the region.
    const overloaded = (t: string): boolean => {
      const m: string = errorText(t).toLowerCase();
      return m.includes('overloaded') || m.includes('temporarily') || m.includes('访问量过大') || m.includes('稍后再试');
    };
    // The chat probe only detects balance/free-model limits, so a hung probe must not keep the
    // row spinning — the model list already proved the key.
    let res: HttpResponse | undefined = await withTimeout(probe('glm-4.7-flash'), 8000);
    if (res && res.status === 429 && overloaded(res.text)) {
      // A fallback request fired immediately after the first one gets burst-limited
      // with a different 429 message, so wait briefly before probing glm-4.5-flash.
      await new Promise((resolve) => window.setTimeout(resolve, 2500));
      res = await withTimeout(probe('glm-4.5-flash'), 12000);
    }
    if (!res) return ok(id, 'Z.AI');
    if (res.status === 200) return ok(id, 'Z.AI');
    const msg: string = errorText(res.text).toLowerCase();
    if (res.status === 401) return invalid(id, 'Z.AI');
    if (res.status === 402) return noBalance(id, 'Z.AI');
    if (res.status === 403) {
      if (msg.includes('no permission') || msg.includes('model_access_denied') || msg.includes('no access')) {
        return invalid(id, 'Z.AI', 'No model access');
      }
      return invalid(id, 'Z.AI');
    }
    if (res.status === 429) {
      const result: CheckResult = /balance|quota|insufficient|余额|额度|欠费/.test(msg)
        ? noBalance(id, 'Z.AI')
        : error(id, 'Z.AI', overloaded(res.text) ? 'Overloaded' : 'Rate limited');
      const retryAfter: string | undefined = headerValue(res.headers, 'retry-after');
      if (retryAfter) {
        const secs: number = parseInt(retryAfter, 10);
        if (!isNaN(secs)) result.resetAt = new Date(Date.now() + secs * 1000).toISOString();
      }
      return result;
    }
    // The model list proved the key, so a rejected probe (e.g. a retired model) says nothing about it.
    if (res.status === 400 || res.status === 404) return ok(id, 'Z.AI');
    return httpError(id, 'Z.AI', res.status);
  } catch { return error(id, 'Z.AI'); }
}

/** Checks Google AI Studio key via model list + a one-token Gemini probe (detects quota exhaustion). */
async function checkGoogle(id: string, key: string): Promise<CheckResult> {
  try {
    const res: HttpResponse = await httpsGet('https://generativelanguage.googleapis.com/v1beta/models', {
      'x-goog-api-key': key,
    });
    // Google answers 400 both for a bad key and for an unsupported location.
    if (res.status === 400 && !/API_KEY_INVALID|API key not valid|API key expired/i.test(res.text)) return httpError(id, 'Google', res.status);
    if (res.status === 400 || res.status === 401 || res.status === 403) return invalid(id, 'Google');
    if (res.status === 429) {
      const result: CheckResult = noBalance(id, 'Google');
      const resetAt: string | undefined = googleResetAt(res.text);
      if (resetAt) result.resetAt = resetAt;
      return result;
    }
    if (res.status !== 200) return httpError(id, 'Google', res.status);

    const probe: HttpResponse = await httpsPost(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
      { 'x-goog-api-key': key, 'content-type': 'application/json' },
      JSON.stringify({ contents: [{ parts: [{ text: '1' }] }], generationConfig: { maxOutputTokens: 1 } })
    );
    if (probe.status === 200) return ok(id, 'Google');
    if (probe.status === 429) {
      const result: CheckResult = noBalance(id, 'Google');
      const resetAt: string | undefined = googleResetAt(probe.text);
      if (resetAt) result.resetAt = resetAt;
      return result;
    }
    // The model list already confirmed the key; a probe-side 4xx/5xx (e.g. model unavailable) is not a key failure.
    return ok(id, 'Google');
  } catch { return error(id, 'Google'); }
}

/** Response shape from OpenCode Console `/api/v2/me`. */
interface OpenCodeMeBody {
  credential?: { expires_at?: string | null };
}

/** Checks OpenCode Console key/session token: `/me` + free-model probe (detects free limit) + usage export cost. */
async function checkOpenCode(id: string, key: string): Promise<CheckResult> {
  try {
    const headers: Record<string, string> = { 'Authorization': 'Bearer ' + key };
    const me: HttpResponse = await httpsGet('https://opencode.ai/console/api/v2/me', headers);
    if (me.status === 401 || me.status === 403) return invalid(id, 'OpenCode');
    if (me.status === 429) return error(id, 'OpenCode', 'Rate limited');
    if (me.status !== 200) return httpError(id, 'OpenCode', me.status);

    let used: number | undefined;
    const exp: HttpResponse = await httpsGet('https://opencode.ai/console/api/v2/usage/export?range=30d', headers);
    if (exp.status === 200) {
      const lines: string[] = exp.text.trim().split(/\r?\n/);
      const header: string[] = (lines[0] ?? '').split(',');
      const costIdx: number = header.indexOf('cost_usd');
      if (costIdx >= 0) {
        let sum: number = 0;
        for (let i = 1; i < lines.length; i++) {
          const cols: string[] = lines[i].split(',');
          const v: number = parseFloat(cols[costIdx] ?? '');
          if (!isNaN(v)) sum += v;
        }
        used = sum;
      }
    }
    const meta: { expiresAt?: number | null } = {};
    const meBody: OpenCodeMeBody | null = parseJsonAs<OpenCodeMeBody>(me.text);
    const expiresRaw: string | null | undefined = meBody?.credential?.expires_at;
    if (expiresRaw === null) meta.expiresAt = null;
    else if (typeof expiresRaw === 'string') {
      const parsed: number = new Date(expiresRaw).getTime();
      if (!isNaN(parsed)) meta.expiresAt = parsed;
    }

    const probe: HttpResponse = await httpsPost('https://opencode.ai/inference/v1/chat/completions', {
      'Authorization': 'Bearer ' + key,
      'content-type': 'application/json',
    }, JSON.stringify({
      model: 'deepseek-v4.1-flash-free',
      max_tokens: 1,
      messages: [{ role: 'user', content: 'hi' }],
    }));
    if (probe.status === 429) {
      const pmsg: string = errorText(probe.text).toLowerCase();
      const isFreeLimit: boolean = pmsg.includes('free usage limit') || probe.text.includes('FreeUsageLimitError');
      const retryAfter: string | undefined = headerValue(probe.headers, 'retry-after');
      let resetAt: string | undefined;
      if (retryAfter) {
        const secs: number = parseInt(retryAfter, 10);
        if (!isNaN(secs)) resetAt = new Date(Date.now() + secs * 1000).toISOString();
      }
      // A free-model limit means the key cannot use OpenCode's free models until the
      // reported reset, so it is reported as LIMIT (yellow) with that reset time.
      const result: CheckResult = isFreeLimit ? noBalance(id, 'OpenCode') : error(id, 'OpenCode', 'Rate limited');
      if (resetAt) result.resetAt = resetAt;
      if (used !== undefined) result.used = used;
      if (meta.expiresAt !== undefined) result.expiresAt = meta.expiresAt;
      return result;
    }
    if (probe.status === 402) {
      const result: CheckResult = noBalance(id, 'OpenCode');
      if (used !== undefined) result.used = used;
      if (meta.expiresAt !== undefined) result.expiresAt = meta.expiresAt;
      return result;
    }
    if (probe.status === 401) return invalid(id, 'OpenCode');
    if (probe.status === 403) return invalid(id, 'OpenCode', 'Access denied');

    const result: CheckResult = ok(id, 'OpenCode');
    if (used !== undefined) result.used = used;
    if (meta.expiresAt !== undefined) result.expiresAt = meta.expiresAt;
    return result;
  } catch { return error(id, 'OpenCode'); }
}

/** Checks Ollama Cloud key via its balance endpoint (included + purchased credits). */
async function checkOllama(id: string, key: string): Promise<CheckResult> {
  try {
    const res: HttpResponse = await httpsGet('https://ollama.com/api/balance', {
      'Authorization': 'Bearer ' + key,
    });
    if (res.status === 401) return invalid(id, 'Ollama');
    if (res.status === 429) {
      const result: CheckResult = error(id, 'Ollama', 'Rate limited');
      const retryAfter: string | undefined = headerValue(res.headers, 'retry-after');
      if (retryAfter) {
        const secs: number = parseInt(retryAfter, 10);
        if (!isNaN(secs)) result.resetAt = new Date(Date.now() + secs * 1000).toISOString();
      }
      return result;
    }
    if (res.status !== 200) return httpError(id, 'Ollama', res.status);

    const body: OllamaBalanceBody | null = parseJsonAs<OllamaBalanceBody>(res.text);
    if (!body) return error(id, 'Ollama', 'Unexpected response');
    const included = body.included ?? {};
    const purchased = body.purchased ?? {};
    const includedBalance: number = typeof included.balance_usd === 'number' ? included.balance_usd : 0;
    const allowance: number = typeof included.allowance_usd === 'number' ? included.allowance_usd : 0;
    const purchasedBalance: number = typeof purchased.balance_usd === 'number' ? purchased.balance_usd : 0;
    const periodReset: string | undefined = typeof included.period?.until === 'string' ? included.period.until : undefined;

    // Legacy plans report percents instead of USD balances.
    if (included.session || included.weekly) {
      const sessionRemaining: number = typeof included.session?.remaining_percent === 'number' ? included.session.remaining_percent : 100;
      const weeklyRemaining: number = typeof included.weekly?.remaining_percent === 'number' ? included.weekly.remaining_percent : 100;
      if (sessionRemaining <= 0) {
        const r: CheckResult = noBalance(id, 'Ollama');
        r.display = '0%';
        if (included.session?.resets_at) r.resetAt = included.session.resets_at;
        return r;
      }
      if (weeklyRemaining <= 0) {
        const r: CheckResult = noBalance(id, 'Ollama');
        r.display = '0%';
        if (included.weekly?.resets_at) r.resetAt = included.weekly.resets_at;
        return r;
      }
      const r: CheckResult = ok(id, 'Ollama');
      const pct: number = Math.min(sessionRemaining, weeklyRemaining);
      if (pct < 100) r.display = pct + '%';
      return r;
    }

    const total: number = includedBalance + purchasedBalance;
    // Zero credits with no included allowance is the free/no-plan state (free models are not billed),
    // so the key stays Valid; only an exhausted included monthly allowance is a LIMIT.
    if (total <= 0 && allowance > 0) {
      const r: CheckResult = noBalance(id, 'Ollama');
      r.balance = 0;
      r.quota = allowance;
      if (periodReset) r.resetAt = periodReset;
      return r;
    }
    const r: CheckResult = ok(id, 'Ollama');
    if (typeof included.balance_usd === 'number' || typeof purchased.balance_usd === 'number') r.balance = Math.max(0, total);
    if (allowance > 0) r.quota = allowance;
    if (periodReset) r.resetAt = periodReset;
    return r;
  } catch { return error(id, 'Ollama'); }
}

/** Claude Code OAuth client configuration (public client, PKCE public flow). */
const CLAUDE_CODE_CLIENT_ID: string = '9d1c250a-e61b-44d9-88ed-5944d1962f5e';
const CLAUDE_CODE_REDIRECT_URI: string = 'https://platform.claude.com/oauth/code/callback';
const CLAUDE_CODE_TOKEN_URL: string = 'https://platform.claude.com/v1/oauth/token';
const CLAUDE_CODE_AUTH_URL: string = 'https://platform.claude.com/oauth/authorize';
const CLAUDE_CODE_SCOPES: string = 'user:profile';

/** Response shape from Claude Code's OAuth token exchange endpoint. */
interface ClaudeTokenBody {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  token_type?: string;
  error?: string;
  error_description?: string;
}

/** Builds the Claude Code browser authorization URL for a PKCE challenge. */
export function claudeCodeAuthUrl(state: string, challenge: string): string {
  const params = new URLSearchParams({
    code: 'true',
    client_id: CLAUDE_CODE_CLIENT_ID,
    response_type: 'code',
    redirect_uri: CLAUDE_CODE_REDIRECT_URI,
    scope: CLAUDE_CODE_SCOPES,
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
  });
  return CLAUDE_CODE_AUTH_URL + '?' + params.toString();
}

/** Exchanges the pasted `code#state` from Claude's callback page for an OAuth access token. */
export async function exchangeClaudeCodeCode(pasted: string, verifier: string, expectedState?: string): Promise<{ token?: string; error?: string }> {
  try {
    let code: string = pasted.trim();
    let state: string | undefined = expectedState;
    const hash: number = code.indexOf('#');
    if (hash >= 0) {
      state = code.slice(hash + 1);
      if (expectedState && state !== expectedState) return { error: 'The code belongs to another sign-in attempt' };
      code = code.slice(0, hash);
    }
    const res: HttpResponse = await httpsPost(CLAUDE_CODE_TOKEN_URL, {
      'content-type': 'application/json',
    }, JSON.stringify({
      grant_type: 'authorization_code',
      code,
      state,
      client_id: CLAUDE_CODE_CLIENT_ID,
      redirect_uri: CLAUDE_CODE_REDIRECT_URI,
      code_verifier: verifier,
    }));
    const body: ClaudeTokenBody | null = parseJsonAs<ClaudeTokenBody>(res.text);
    if (res.status === 200 && body?.access_token) return { token: body.access_token };
    return { error: errorText(res.text) || 'Authorization failed' };
  } catch {
    return { error: 'Network error' };
  }
}

/** Response shape from Anthropic's `/v1/models` list. */
interface AnthropicModelsBody {
  data?: Array<{ id?: string; display_name?: string }>;
}

/**
 * Checks a plain Anthropic API key (`sk-ant-...`).
 * Anthropic exposes no balance for API keys, so the check reports validity plus
 * the "credit balance too low" case that comes back from a real request.
 */
async function checkClaudeApi(id: string, key: string): Promise<CheckResult> {
  try {
    const headers: Record<string, string> = {
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
    };
    const list: HttpResponse = await httpsGet('https://api.anthropic.com/v1/models?limit=100', headers);
    if (list.status === 401 || list.status === 403) return invalid(id, 'Claude Code API');
    if (list.status === 429) {
      const result: CheckResult = error(id, 'Claude Code API', 'Rate limited');
      const retryAfter: string | undefined = headerValue(list.headers, 'retry-after');
      if (retryAfter) {
        const secs: number = parseInt(retryAfter, 10);
        if (!isNaN(secs)) result.resetAt = new Date(Date.now() + secs * 1000).toISOString();
      }
      return result;
    }
    if (list.status !== 200) return httpError(id, 'Claude Code API', list.status);

    // Probe an available model so a credit-less key is detected; the list already proved the key.
    const body: AnthropicModelsBody | null = parseJsonAs<AnthropicModelsBody>(list.text);
    const models = body?.data ?? [];
    const targetId: string | undefined = (models.find((m) => (m.id ?? '').includes('haiku')) ?? models[0])?.id;
    if (!targetId) return ok(id, 'Claude Code API');

    const probe: HttpResponse = await httpsPost('https://api.anthropic.com/v1/messages', {
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    }, JSON.stringify({
      model: targetId,
      max_tokens: 1,
      messages: [{ role: 'user', content: 'hi' }],
    }));

    if (probe.status === 200) return ok(id, 'Claude Code API');
    if (probe.status === 401) return invalid(id, 'Claude Code API');
    if (probe.status === 429) {
      const result: CheckResult = error(id, 'Claude Code API', 'Rate limited');
      const retryAfter: string | undefined = headerValue(probe.headers, 'retry-after');
      if (retryAfter) {
        const secs: number = parseInt(retryAfter, 10);
        if (!isNaN(secs)) result.resetAt = new Date(Date.now() + secs * 1000).toISOString();
      }
      return result;
    }
    const message: string = errorText(probe.text).toLowerCase();
    if (probe.status === 402 || message.includes('credit balance') || message.includes('insufficient') || message.includes('quota')) {
      return noBalance(id, 'Claude Code API');
    }
    // The key itself is valid (the model list succeeded), so odd probe errors stay Valid.
    return ok(id, 'Claude Code API');
  } catch { return error(id, 'Claude Code API'); }
}

/** Reads the Claude Code OAuth access token from the macOS login keychain (desktop only). */
function readClaudeCodeToken(): string | undefined {
  try {
    if (!Platform.isDesktopApp) return undefined;
    // Electron's renderer exposes Node through window.require; a bare import() does not resolve there.
    // Typed by hand, so that type checks do not depend on @types/node being installed.
    type ChildProcess = { execFileSync(file: string, args: string[], options: { encoding: 'utf8'; timeout: number }): string };
    const nodeRequire = (window as Window & { require?: (id: string) => ChildProcess }).require;
    if (!nodeRequire) return undefined;
    const cp = nodeRequire('child_process');
    const raw: string = cp.execFileSync('security', ['find-generic-password', '-s', 'Claude Code-credentials', '-w'], {
      encoding: 'utf8',
      timeout: 5000,
    }).trim();
    const parsed = JSON.parse(raw) as { claudeAiOauth?: { accessToken?: string } };
    return parsed.claudeAiOauth?.accessToken;
  } catch {
    return undefined;
  }
}

/** Response shape from Groq's OpenAI-compatible model list. */
interface GroqModelsBody {
  data?: Array<{
    id?: string;
    active?: boolean;
  }>;
}

/** Carries Groq's rate-limit headers (RPD counters) onto a result. */
function applyGroqLimits(result: CheckResult, res: HttpResponse): void {
  const reset: string | undefined = groqResetAt(headerValue(res.headers, 'x-ratelimit-reset-requests'))
    ?? groqResetAt(headerValue(res.headers, 'retry-after'));
  if (reset) result.resetAt = reset;
  const remaining: string | undefined = headerValue(res.headers, 'x-ratelimit-remaining-requests');
  const limit: string | undefined = headerValue(res.headers, 'x-ratelimit-limit-requests');
  if (remaining && limit) result.display = formatCounter(Number(remaining), Number(limit));
}

/** Checks Groq keys via the OpenAI-compatible model list plus a one-token chat probe. */
async function checkGroq(id: string, key: string): Promise<CheckResult> {
  try {
    const list: HttpResponse = await httpsGet('https://api.groq.com/openai/v1/models', {
      'Authorization': 'Bearer ' + key,
    });
    if (list.status === 401 || list.status === 403) return invalid(id, 'Groq');
    if (list.status === 429) {
      const result: CheckResult = noBalance(id, 'Groq');
      applyGroqLimits(result, list);
      return result;
    }
    if (list.status !== 200) return httpError(id, 'Groq', list.status);

    // Prefer a cheap chat model; the list also names audio/guard models that cannot chat.
    const body: GroqModelsBody | null = parseJsonAs<GroqModelsBody>(list.text);
    const chatModels = (body?.data ?? []).filter((m) => {
      const modelId: string = (m.id ?? '').toLowerCase();
      if (!modelId || m.active === false) return false;
      return !modelId.includes('whisper') && !modelId.includes('tts') && !modelId.includes('orpheus') && !modelId.includes('guard');
    });
    const targetId: string | undefined = (chatModels.find((m) => (m.id ?? '').includes('gpt-oss-20b'))
      ?? chatModels.find((m) => (m.id ?? '').includes('instant'))
      ?? chatModels[0])?.id;
    if (!targetId) return ok(id, 'Groq');

    const probe: HttpResponse = await httpsPost('https://api.groq.com/openai/v1/chat/completions', {
      'Authorization': 'Bearer ' + key,
      'content-type': 'application/json',
    }, JSON.stringify({
      model: targetId,
      max_tokens: 1,
      messages: [{ role: 'user', content: 'hi' }],
    }));

    if (probe.status === 200) {
      const result: CheckResult = ok(id, 'Groq');
      applyGroqLimits(result, probe);
      return result;
    }
    // A 403 here means the project may not use this model; the model list already proved the key.
    if (probe.status === 401) return invalid(id, 'Groq');
    if (probe.status === 429) {
      const result: CheckResult = noBalance(id, 'Groq');
      applyGroqLimits(result, probe);
      return result;
    }
    // A decommissioned model still proves the key; fall through to Valid.
    if (probe.status === 404) return ok(id, 'Groq');
    const message: string = errorText(probe.text).toLowerCase();
    if (message.includes('rate limit') || message.includes('quota')) {
      return noBalance(id, 'Groq');
    }
    return ok(id, 'Groq');
  } catch { return error(id, 'Groq'); }
}

/** Response shape from Mistral's model list. */
interface MistralModelsBody {
  data?: Array<{
    id?: string;
    capabilities?: { completion_chat?: boolean };
  }>;
}

/** Checks Mistral keys via the model list plus a one-token chat probe. */
async function checkMistral(id: string, key: string): Promise<CheckResult> {
  try {
    const list: HttpResponse = await httpsGet('https://api.mistral.ai/v1/models', {
      'Authorization': 'Bearer ' + key,
    });
    if (list.status === 401 || list.status === 403) return invalid(id, 'Mistral');
    if (list.status === 429) {
      const result: CheckResult = noBalance(id, 'Mistral');
      const retryAfter: string | undefined = headerValue(list.headers, 'retry-after');
      const secs: number = retryAfter ? parseInt(retryAfter, 10) : NaN;
      if (!isNaN(secs)) result.resetAt = new Date(Date.now() + secs * 1000).toISOString();
      return result;
    }
    if (list.status !== 200) return httpError(id, 'Mistral', list.status);

    // Only chat models answer /chat/completions; embeddings and OCR models would 400.
    const body: MistralModelsBody | null = parseJsonAs<MistralModelsBody>(list.text);
    const chatModels = (body?.data ?? []).filter((m) => m.capabilities?.completion_chat === true && !!m.id);
    const targetId: string | undefined = chatModels.find((m) => m.id === 'ministral-3b-latest')?.id
      ?? chatModels.find((m) => m.id === 'mistral-small-latest')?.id
      ?? chatModels[0]?.id;
    if (!targetId) return ok(id, 'Mistral');

    const probe: HttpResponse = await httpsPost('https://api.mistral.ai/v1/chat/completions', {
      'Authorization': 'Bearer ' + key,
      'content-type': 'application/json',
    }, JSON.stringify({
      model: targetId,
      max_tokens: 1,
      messages: [{ role: 'user', content: 'hi' }],
    }));

    if (probe.status === 200) return ok(id, 'Mistral');
    // A 403 here means the project may not use this model; the model list already proved the key.
    if (probe.status === 401) return invalid(id, 'Mistral');
    // 402 covers both "no budget configured" (code 2314) and "monthly limit reached".
    if (probe.status === 402) {
      const low: string = errorText(probe.text).toLowerCase();
      const details: string = low.includes('billing_no_api_budget_configured') || low.includes('subscription')
        ? 'Subscription required' : '';
      return noBalance(id, 'Mistral', details);
    }
    if (probe.status === 429) {
      const result: CheckResult = noBalance(id, 'Mistral');
      const retryAfter: string | undefined = headerValue(probe.headers, 'retry-after');
      const secs: number = retryAfter ? parseInt(retryAfter, 10) : NaN;
      if (!isNaN(secs)) result.resetAt = new Date(Date.now() + secs * 1000).toISOString();
      return result;
    }
    const message: string = errorText(probe.text).toLowerCase();
    if (message.includes('subscription') || message.includes('budget') || message.includes('credit')) {
      return noBalance(id, 'Mistral', message.includes('subscription') ? 'Subscription required' : '');
    }
    return ok(id, 'Mistral');
  } catch { return error(id, 'Mistral'); }
}

/** Checks Claude Code OAuth token via Anthropic's OAuth usage + profile endpoints. */
async function checkClaudeCode(id: string, key: string): Promise<CheckResult> {
  try {
    const token: string | undefined = key === '__claude_code__' ? readClaudeCodeToken() : key;
    if (!token) return error(id, 'Claude Code', 'Claude Code login not found');
    const headers: Record<string, string> = {
      'Authorization': 'Bearer ' + token,
      'anthropic-beta': 'oauth-2025-04-20',
    };
    const [usageRes, profileRes]: [HttpResponse, HttpResponse] = await Promise.all([
      httpsGet('https://api.anthropic.com/api/oauth/usage', headers),
      httpsGet('https://api.anthropic.com/api/oauth/profile', headers),
    ]);
    if (usageRes.status === 401 || usageRes.status === 403) return invalid(id, 'Claude Code');
    if (usageRes.status === 429) return error(id, 'Claude Code', 'Rate limited');
    if (usageRes.status !== 200) return httpError(id, 'Claude Code', usageRes.status);

    const usage: ClaudeUsageBody | null = parseJsonAs<ClaudeUsageBody>(usageRes.text);
    if (!usage) return error(id, 'Claude Code', 'Unexpected response');
    const profile: ClaudeProfileBody | null = profileRes.status === 200 ? parseJsonAs<ClaudeProfileBody>(profileRes.text) : null;

    const plan: string = profile?.account?.has_claude_max ? 'Max' : (profile?.account?.has_claude_pro ? 'Pro' : '');
    const percentOf = (value?: { utilization?: number; utilization_precise?: number }): number =>
      Math.round(value?.utilization_precise ?? value?.utilization ?? 0);

    const limits = usage.limits ?? [];
    const severityOf = (kind: string): string | undefined => limits.find((l) => l.kind === kind)?.severity;
    const windows: LimitWindow[] = [];
    if (usage.five_hour) {
      windows.push({
        label: '5h',
        percent: percentOf(usage.five_hour),
        resetsAt: usage.five_hour.resets_at,
        severity: severityOf('session'),
      });
    }
    if (usage.seven_day) {
      windows.push({
        label: '7d',
        percent: percentOf(usage.seven_day),
        resetsAt: usage.seven_day.resets_at,
        severity: severityOf('weekly_all'),
      });
    }

    const critical = limits.find((l) => l.severity === 'critical' || (typeof l.percent === 'number' && l.percent >= 100));
    const result: CheckResult = critical ? noBalance(id, 'Claude Code') : ok(id, 'Claude Code');
    if (plan) result.plan = plan;
    if (windows.length > 0) result.windows = windows;
    if (critical) {
      const reset: string | undefined = critical.resets_at ?? usage.seven_day?.resets_at;
      if (reset) result.resetAt = reset;
    }
    result.details = plan || 'OK';
    return result;
  } catch { return error(id, 'Claude Code'); }
}

/** Response shape from Exa's admin usage route (only admin keys get a body). */
interface ExaUsageBody {
  credits_usd?: number;
  total_cost_usd?: number;
  requestCostDollars?: number;
}

/** Response shape from Exa's team-management credits route (service keys only). */
interface ExaCreditsBody {
  credits_usd?: number;
}

/**
 * Checks an Exa key via the usage route (401 invalid / 403 valid regular key / 200 admin key)
 * plus a free empty-body `POST /search` probe (400 = authenticated, no cost).
 * Balance is only available to admin keys (`/usage`) or service keys (`/team-management/credits`).
 */
async function checkExa(id: string, key: string): Promise<CheckResult> {
  try {
    const headers: Record<string, string> = { 'x-api-key': key };
    const usage: HttpResponse = await httpsGet('https://api.exa.ai/usage', headers);
    if (usage.status === 429) {
      const result: CheckResult = error(id, 'Exa', 'Rate limited');
      const retryAfter: string | undefined = headerValue(usage.headers, 'retry-after');
      if (retryAfter) {
        const secs: number = parseInt(retryAfter, 10);
        if (!isNaN(secs)) result.resetAt = new Date(Date.now() + secs * 1000).toISOString();
      }
      return result;
    }

    // `/usage` is undocumented and has been removed (404); a 403/404 means the key simply
    // cannot read usage, so authentication is confirmed later by the free search probe.
    // Service account keys (Team Management API, admin-api.exa.ai) are not valid on
    // api.exa.ai, so try the team credits route first — the Team Management API must be
    // enabled per team by Exa support; without it the Service keys tab does not exist.
    if (usage.status === 401 || usage.status === 403 || usage.status === 404) {
      const credits: HttpResponse = await httpsGet('https://admin-api.exa.ai/team-management/credits', headers);
      if (credits.status === 200) {
        const body: ExaCreditsBody | null = parseJsonAs<ExaCreditsBody>(credits.text);
        return typeof body?.credits_usd === 'number' ? balanceResult(id, 'Exa', body.credits_usd) : ok(id, 'Exa');
      }
      if (usage.status === 401) return invalid(id, 'Exa');
    }
    if (usage.status !== 200 && usage.status !== 403 && usage.status !== 404) return httpError(id, 'Exa', usage.status);

    let balance: number | undefined;
    let used: number | undefined;
    if (usage.status === 200) {
      const body: ExaUsageBody | null = parseJsonAs<ExaUsageBody>(usage.text);
      if (typeof body?.credits_usd === 'number') balance = body.credits_usd;
      else if (typeof body?.requestCostDollars === 'number') used = body.requestCostDollars;
      else if (typeof body?.total_cost_usd === 'number') used = body.total_cost_usd;
    }

    // Free authentication probe: an empty body is rejected after auth (400), so no search cost is incurred.
    const res: HttpResponse = await httpsPost('https://api.exa.ai/search', {
      'x-api-key': key,
      'content-type': 'application/json',
    }, JSON.stringify({}));
    if (res.status === 200 || res.status === 400) {
      const result: CheckResult = ok(id, 'Exa');
      if (balance !== undefined) result.balance = balance;
      if (used !== undefined) result.used = used;
      return result;
    }
    if (res.status === 401) return invalid(id, 'Exa');
    if (res.status === 402) {
      const result: CheckResult = noBalance(id, 'Exa');
      const parsed: ParsedBalance = parseBalanceFromError(errorText(res.text));
      if (parsed.balance !== undefined) {
        result.balance = parsed.balance;
        result.display = '$' + parsed.balance.toFixed(2);
      }
      return result;
    }
    if (res.status === 429) {
      const result: CheckResult = error(id, 'Exa', 'Rate limited');
      const retryAfter: string | undefined = headerValue(res.headers, 'retry-after');
      if (retryAfter) {
        const secs: number = parseInt(retryAfter, 10);
        if (!isNaN(secs)) result.resetAt = new Date(Date.now() + secs * 1000).toISOString();
      }
      return result;
    }
    const msg: string = errorText(res.text).toLowerCase();
    if (/balance|credit|quota|insufficient/.test(msg)) return noBalance(id, 'Exa');
    return ok(id, 'Exa');
  } catch { return error(id, 'Exa'); }
}

/** Response shape from ElevenLabs' `/v1/user/subscription` route. */
interface ElevenLabsSubscriptionBody {
  tier?: string;
  status?: string;
  character_count?: number;
  character_limit?: number;
  next_character_count_reset_unix?: number;
}

/** Error body shape from ElevenLabs (`detail` may be a string or an object). */
interface ElevenLabsErrorBody {
  detail?: string | { status?: string; message?: string; code?: string };
}

/**
 * Checks an ElevenLabs key via `/v1/user/subscription` (needs the `user_read` scope).
 * A 401 with `missing_permissions` means the key is valid but restricted; such keys are
 * confirmed against `/v1/usage/character-stats`, which accepts them without a paid TTS call.
 */
async function checkElevenLabs(id: string, key: string): Promise<CheckResult> {
  try {
    const headers: Record<string, string> = { 'xi-api-key': key };
    const res: HttpResponse = await httpsGet('https://api.elevenlabs.io/v1/user/subscription', headers);
    if (res.status === 200) {
      const body: ElevenLabsSubscriptionBody | null = parseJsonAs<ElevenLabsSubscriptionBody>(res.text);
      if (!body) return error(id, 'ElevenLabs', 'Unexpected response');
      const used: number = typeof body.character_count === 'number' ? body.character_count : 0;
      const limit: number = typeof body.character_limit === 'number' ? body.character_limit : 0;
      const remaining: number = Math.max(0, limit - used);
      const result: CheckResult = limit > 0 && remaining <= 0
        ? noBalance(id, 'ElevenLabs')
        : ok(id, 'ElevenLabs');
      if (limit > 0) {
        result.display = remaining.toLocaleString('en-US') + '/' + limit.toLocaleString('en-US');
      }
      if (typeof body.next_character_count_reset_unix === 'number') {
        result.resetAt = new Date(body.next_character_count_reset_unix * 1000).toISOString();
      }
      return result;
    }
    if (res.status === 401 || res.status === 403) {
      const body: ElevenLabsErrorBody | null = parseJsonAs<ElevenLabsErrorBody>(res.text);
      const detail = body?.detail;
      const status: string = typeof detail === 'object' && detail ? (detail.status ?? '') : '';
      const message: string = typeof detail === 'string'
        ? detail
        : typeof detail === 'object' && detail ? (detail.message ?? '') : '';
      const limited: boolean = status === 'missing_permissions' || message.toLowerCase().includes('missing the permission');
      if (!limited) return invalid(id, 'ElevenLabs');
      // The key is real but lacks the scope for subscription data; verify it on a free route.
      const probe: HttpResponse = await httpsGet(
        'https://api.elevenlabs.io/v1/usage/character-stats?start_unix=0&end_unix=' + Math.floor(Date.now() / 1000),
        headers,
      );
      if (probe.status === 401 || probe.status === 403) return invalid(id, 'ElevenLabs');
      if (probe.status !== 200) return httpError(id, 'ElevenLabs', probe.status);
      return ok(id, 'ElevenLabs', 'Add User Read permission');
    }
    if (res.status === 429) {
      const result: CheckResult = error(id, 'ElevenLabs', 'Rate limited');
      const retryAfter: string | undefined = headerValue(res.headers, 'retry-after');
      if (retryAfter) {
        const secs: number = parseInt(retryAfter, 10);
        if (!isNaN(secs)) result.resetAt = new Date(Date.now() + secs * 1000).toISOString();
      }
      return result;
    }
    return httpError(id, 'ElevenLabs', res.status);
  } catch { return error(id, 'ElevenLabs'); }
}

/** Response shape from Context7's `/api/v2/usage` route. */
interface Context7UsageBody {
  plan?: string;
  usageResetsAt?: string;
  member?: { requests?: number; includedInPlan?: number };
}

/**
 * Checks a Context7 API key via `/api/v2/usage` (does not count against the quota).
 * Shows monthly request usage as `used/limit requests`; resets from `usageResetsAt`.
 */
async function checkContext7(id: string, key: string): Promise<CheckResult> {
  try {
    const res: HttpResponse = await httpsGet('https://context7.com/api/v2/usage?days=1', {
      'Authorization': 'Bearer ' + key,
    });
    if (res.status === 401 || res.status === 403) return invalid(id, 'Context7');
    if (res.status === 429) {
      const result: CheckResult = error(id, 'Context7', 'Rate limited');
      const retryAfter: string | undefined = headerValue(res.headers, 'retry-after');
      if (retryAfter) {
        const secs: number = parseInt(retryAfter, 10);
        if (!isNaN(secs)) result.resetAt = new Date(Date.now() + secs * 1000).toISOString();
      }
      return result;
    }
    if (res.status !== 200) return httpError(id, 'Context7', res.status);
    const body: Context7UsageBody | null = parseJsonAs<Context7UsageBody>(res.text);
    if (!body) return error(id, 'Context7', 'Unexpected response');
    const used: number = typeof body.member?.requests === 'number' ? body.member.requests : 0;
    const limit: number = typeof body.member?.includedInPlan === 'number' ? body.member.includedInPlan : 0;
    const remaining: number = Math.max(0, limit - used);
    const result: CheckResult = limit > 0 && remaining <= 0
      ? noBalance(id, 'Context7')
      : ok(id, 'Context7');
    if (limit > 0) {
      result.display = remaining.toLocaleString('en-US') + '/' + limit.toLocaleString('en-US');
    }
    if (typeof body.usageResetsAt === 'string') result.resetAt = body.usageResetsAt;
    return result;
  } catch { return error(id, 'Context7'); }
}

/** Response shape from OpenAI's `/v1/models` list. */
interface OpenAIModelsBody {
  data?: Array<{ id?: string }>;
}

/** True when an OpenAI error means spent credits or a reached organization, project or key spend limit. */
function isOpenAINoCredits(text: string): boolean {
  const lower: string = text.toLowerCase();
  return lower.includes('credit_balance_exhausted')
    || lower.includes('insufficient_quota')
    || lower.includes('spend_limit_exceeded')
    || lower.includes('no credits remaining')
    || lower.includes('credit balance is too low')
    || lower.includes('exceeded your current quota');
}

/**
 * Checks an OpenAI API key via `/v1/models` plus a one-token chat probe.
 * OpenAI exposes no remaining-balance endpoint for secret keys, so an
 * exhausted account is reported as No balance ("LIMIT — No credits").
 */
async function checkOpenAI(id: string, key: string): Promise<CheckResult> {
  try {
    const headers: Record<string, string> = { 'Authorization': 'Bearer ' + key };
    const list: HttpResponse = await httpsGet('https://api.openai.com/v1/models', headers);
    // A restricted key without the model-list scope is real: OpenAI names the missing scope in a 403.
    if (list.status === 403 && /missing scopes|insufficient permissions/i.test(list.text)) return ok(id, 'OpenAI', 'Restricted key');
    if (list.status === 401 || list.status === 403) return invalid(id, 'OpenAI');
    if (list.status === 429) {
      if (isOpenAINoCredits(list.text)) return noBalance(id, 'OpenAI', 'No credits');
      const result: CheckResult = error(id, 'OpenAI', 'Rate limited');
      const retryAfter: string | undefined = headerValue(list.headers, 'retry-after');
      if (retryAfter) {
        const secs: number = parseInt(retryAfter, 10);
        if (!isNaN(secs)) result.resetAt = new Date(Date.now() + secs * 1000).toISOString();
      }
      return result;
    }
    if (list.status !== 200) return httpError(id, 'OpenAI', list.status);
    const body: OpenAIModelsBody | null = parseJsonAs<OpenAIModelsBody>(list.text);
    const models = (body?.data ?? []).map((m) => m.id ?? '');
    const chatModels = models.filter((m) => {
      const mid: string = m.toLowerCase();
      if (!mid || !mid.startsWith('gpt-') && !mid.startsWith('chat-') && !mid.startsWith('o')) return false;
      return !mid.includes('image') && !mid.includes('tts') && !mid.includes('transcribe')
        && !mid.includes('whisper') && !mid.includes('realtime') && !mid.includes('audio')
        && !mid.includes('search') && !mid.includes('moderation') && !mid.includes('embedding');
    });
    const targetId: string | undefined = chatModels.find((m) => m === 'gpt-4o-mini')
      ?? chatModels.find((m) => m.startsWith('gpt-4o-mini'))
      ?? chatModels.find((m) => m === 'gpt-4.1-mini')
      ?? chatModels.find((m) => m.startsWith('gpt-4.1-mini'))
      ?? chatModels.find((m) => m.includes('mini'))
      ?? chatModels[0];
    if (!targetId) return ok(id, 'OpenAI');

    const probe: HttpResponse = await httpsPost('https://api.openai.com/v1/chat/completions', {
      ...headers,
      'content-type': 'application/json',
    }, JSON.stringify({
      model: targetId,
      max_completion_tokens: 1,
      messages: [{ role: 'user', content: 'hi' }],
    }));

    if (probe.status === 200) return ok(id, 'OpenAI');
    if (probe.status === 401) return invalid(id, 'OpenAI');
    if (isOpenAINoCredits(probe.text)) return noBalance(id, 'OpenAI', 'No credits');
    if (probe.status === 429) {
      const result: CheckResult = error(id, 'OpenAI', 'Rate limited');
      const retryAfter: string | undefined = headerValue(probe.headers, 'retry-after');
      if (retryAfter) {
        const secs: number = parseInt(retryAfter, 10);
        if (!isNaN(secs)) result.resetAt = new Date(Date.now() + secs * 1000).toISOString();
      }
      return result;
    }
    // The models list already proved the key, so odd probe errors (e.g. model unavailable) stay Valid.
    return ok(id, 'OpenAI');
  } catch { return error(id, 'OpenAI'); }
}

/** Error result for a 429, carrying the reset time from `Retry-After` when present. */
function rateLimited(id: string, provider: string, res: HttpResponse): CheckResult {
  const result: CheckResult = error(id, provider, 'Rate limited');
  const secs: number = parseInt(headerValue(res.headers, 'retry-after') ?? '', 10);
  if (!isNaN(secs)) result.resetAt = new Date(Date.now() + secs * 1000).toISOString();
  return result;
}

/** Formats "remaining/total" counters, e.g. `9/1,000`. */
function formatCounter(remaining: number, total: number): string {
  return remaining.toLocaleString('en-US') + '/' + total.toLocaleString('en-US');
}

/** Maps the status of an account endpoint to a failed result, or null when the body can be read. */
function accountFailure(id: string, provider: string, res: HttpResponse): CheckResult | null {
  if (res.status === 200) return null;
  if (res.status === 401 || res.status === 403) return invalid(id, provider);
  if (res.status === 402) return noBalance(id, provider);
  if (res.status === 429) return rateLimited(id, provider, res);
  return httpError(id, provider, res.status);
}

/** Valid with a balance, or No balance once it is spent. */
function balanceResult(id: string, provider: string, balance: number): CheckResult {
  const result: CheckResult = balance > 0 ? ok(id, provider) : noBalance(id, provider);
  result.balance = Math.max(0, balance);
  return result;
}

/** Checks a DeepSeek key via `/user/balance` (amounts are strings in USD or CNY). */
async function checkDeepSeek(id: string, key: string): Promise<CheckResult> {
  try {
    const res: HttpResponse = await httpsGet('https://api.deepseek.com/user/balance', { 'Authorization': 'Bearer ' + key });
    const failure: CheckResult | null = accountFailure(id, 'DeepSeek', res);
    if (failure) return failure;
    const body = parseJsonAs<{ is_available?: boolean; balance_infos?: Array<{ currency?: string; total_balance?: string }> }>(res.text);
    if (!body?.balance_infos) return error(id, 'DeepSeek', 'Unexpected response');
    const result: CheckResult = body.is_available === false ? noBalance(id, 'DeepSeek') : ok(id, 'DeepSeek');
    const amountOf = (currency: string): number =>
      parseFloat(body.balance_infos?.find((b) => b.currency === currency)?.total_balance ?? '');
    const usd: number = amountOf('USD');
    const cny: number = amountOf('CNY');
    // The Balance column is in dollars, so a yuan-only account shows its amount in the status cell.
    if (!isNaN(usd) && (usd > 0 || isNaN(cny) || cny <= 0)) result.balance = usd;
    else if (!isNaN(cny)) result.display = '¥' + cny.toFixed(2);
    return result;
  } catch { return error(id, 'DeepSeek'); }
}

/** Checks a Moonshot AI (Kimi) key via its balance endpoint; inference stops at a balance of 0. */
async function checkMoonshot(id: string, key: string): Promise<CheckResult> {
  try {
    const res: HttpResponse = await httpsGet('https://api.moonshot.ai/v1/users/me/balance', { 'Authorization': 'Bearer ' + key });
    const failure: CheckResult | null = accountFailure(id, 'Moonshot AI', res);
    if (failure) return failure;
    const balance: number | undefined = parseJsonAs<{ data?: { available_balance?: number } }>(res.text)?.data?.available_balance;
    if (typeof balance !== 'number') return error(id, 'Moonshot AI', 'Unexpected response');
    return balanceResult(id, 'Moonshot AI', balance);
  } catch { return error(id, 'Moonshot AI'); }
}

/** Checks a Vercel AI Gateway key via `/v1/credits` (team balance and lifetime spend). */
async function checkVercel(id: string, key: string): Promise<CheckResult> {
  try {
    const res: HttpResponse = await httpsGet('https://ai-gateway.vercel.sh/v1/credits', { 'Authorization': 'Bearer ' + key });
    const failure: CheckResult | null = accountFailure(id, 'Vercel AI Gateway', res);
    if (failure) return failure;
    const body = parseJsonAs<{ balance?: string | number; total_used?: string | number }>(res.text);
    const balance: number = parseFloat(String(body?.balance));
    const used: number = parseFloat(String(body?.total_used));
    if (isNaN(balance)) return error(id, 'Vercel AI Gateway', 'Unexpected response');
    const result: CheckResult = balanceResult(id, 'Vercel AI Gateway', balance);
    if (!isNaN(used)) result.used = used;
    return result;
  } catch { return error(id, 'Vercel AI Gateway'); }
}

/** Checks a Novita AI key via its balance endpoint (amounts are strings in 1/10000 USD). */
async function checkNovita(id: string, key: string): Promise<CheckResult> {
  try {
    const res: HttpResponse = await httpsGet('https://api.novita.ai/openapi/v1/billing/balance/detail', { 'Authorization': 'Bearer ' + key });
    const failure: CheckResult | null = accountFailure(id, 'Novita AI', res);
    if (failure) return failure;
    const available: number = parseFloat(parseJsonAs<{ availableBalance?: string }>(res.text)?.availableBalance ?? '');
    if (isNaN(available)) return error(id, 'Novita AI', 'Unexpected response');
    return balanceResult(id, 'Novita AI', available / 10000);
  } catch { return error(id, 'Novita AI'); }
}

/** Checks a DeepInfra key via its billing checklist. */
async function checkDeepInfra(id: string, key: string): Promise<CheckResult> {
  try {
    const res: HttpResponse = await httpsGet('https://api.deepinfra.com/payment/checklist', { 'Authorization': 'Bearer ' + key });
    const failure: CheckResult | null = accountFailure(id, 'DeepInfra', res);
    if (failure) return failure;
    const body = parseJsonAs<{ stripe_balance?: number; recent?: number; limit?: number | null; suspended?: boolean; suspend_reason?: string | null }>(res.text);
    if (typeof body?.stripe_balance !== 'number') return error(id, 'DeepInfra', 'Unexpected response');
    const recent: number = body.recent ?? 0;
    const suspended: boolean = body.suspended === true || !!body.suspend_reason;
    const result: CheckResult = suspended ? noBalance(id, 'DeepInfra', body.suspend_reason ?? 'Suspended') : ok(id, 'DeepInfra');
    // stripe_balance is negative while funds remain; `recent` is spend not yet deducted from it.
    // Postpaid accounts legitimately sit at zero or below, so only `suspended` means LIMIT.
    result.balance = Math.max(0, -body.stripe_balance - recent);
    result.used = recent;
    if (body.limit !== undefined) result.quota = body.limit !== null && body.limit >= 0 ? body.limit : null;
    return result;
  } catch { return error(id, 'DeepInfra'); }
}

/** Response shape from Venice's `/api_keys/rate_limits` endpoint. */
interface VeniceLimitsBody {
  data?: {
    accessPermitted?: boolean;
    balances?: { USD?: number; DIEM?: number; BUNDLED_CREDITS?: number };
    keyExpiration?: string | null;
    nextEpochBegins?: string;
  };
}

/** Checks a Venice AI key via its rate-limit endpoint, which works for inference-only keys too. */
async function checkVenice(id: string, key: string): Promise<CheckResult> {
  try {
    const res: HttpResponse = await httpsGet('https://api.venice.ai/api/v1/api_keys/rate_limits', { 'Authorization': 'Bearer ' + key });
    const failure: CheckResult | null = accountFailure(id, 'Venice AI', res);
    if (failure) return failure;
    const data = parseJsonAs<VeniceLimitsBody>(res.text)?.data;
    if (!data) return error(id, 'Venice AI', 'Unexpected response');
    const diem: number = data.balances?.DIEM ?? 0;
    const result: CheckResult = data.accessPermitted === false ? noBalance(id, 'Venice AI') : ok(id, 'Venice AI');
    const { USD: usd, BUNDLED_CREDITS: bundled } = data.balances ?? {};
    if (typeof usd === 'number' || typeof bundled === 'number') result.balance = (usd ?? 0) + (bundled ?? 0);
    // DIEM is a daily allowance that refills at the next epoch.
    if (diem > 0) result.display = diem.toFixed(2) + ' DIEM';
    if (data.nextEpochBegins && (diem > 0 || data.accessPermitted === false)) result.resetAt = data.nextEpochBegins;
    if (data.keyExpiration === null) result.expiresAt = null;
    else if (data.keyExpiration) {
      const expires: number = new Date(data.keyExpiration).getTime();
      if (!isNaN(expires)) result.expiresAt = expires;
    }
    return result;
  } catch { return error(id, 'Venice AI'); }
}

/** Checks a Poe key via its point balance. */
async function checkPoe(id: string, key: string): Promise<CheckResult> {
  try {
    const res: HttpResponse = await httpsGet('https://api.poe.com/usage/current_balance', { 'Authorization': 'Bearer ' + key });
    const failure: CheckResult | null = accountFailure(id, 'Poe', res);
    if (failure) return failure;
    const points: number | undefined = parseJsonAs<{ current_point_balance?: number }>(res.text)?.current_point_balance;
    if (typeof points !== 'number') return error(id, 'Poe', 'Unexpected response');
    const result: CheckResult = points > 0 ? ok(id, 'Poe') : noBalance(id, 'Poe');
    result.display = points.toLocaleString('en-US');
    return result;
  } catch { return error(id, 'Poe'); }
}

/** Response shape from Tavily's `/usage` endpoint (credits). */
interface TavilyUsageBody {
  key?: { usage?: number; limit?: number | null };
  account?: { plan_usage?: number; plan_limit?: number | null; paygo_usage?: number; paygo_limit?: number | null };
}

/** Checks a Tavily key via `/usage`: the key's own limit and the plan are separate caps. */
async function checkTavily(id: string, key: string): Promise<CheckResult> {
  try {
    const res: HttpResponse = await httpsGet('https://api.tavily.com/usage', { 'Authorization': 'Bearer ' + key });
    const failure: CheckResult | null = accountFailure(id, 'Tavily', res);
    if (failure) return failure;
    const body: TavilyUsageBody | null = parseJsonAs<TavilyUsageBody>(res.text);
    if (!body?.key && !body?.account) return error(id, 'Tavily', 'Unexpected response');
    const account = body.account ?? {};
    const planLimit: number | null = account.plan_limit ?? null;
    const planLeft: number = planLimit === null ? Infinity : Math.max(0, planLimit - (account.plan_usage ?? 0));
    const paygoLeft: number = Math.max(0, (account.paygo_limit ?? 0) - (account.paygo_usage ?? 0));
    const keyLimit: number | null = body.key?.limit ?? null;
    const keyLeft: number = keyLimit === null ? Infinity : Math.max(0, keyLimit - (body.key?.usage ?? 0));
    const result: CheckResult = keyLeft <= 0 || planLeft + paygoLeft <= 0 ? noBalance(id, 'Tavily') : ok(id, 'Tavily');
    if (keyLimit !== null && keyLeft <= planLeft) result.display = formatCounter(keyLeft, keyLimit);
    else if (planLimit !== null) result.display = formatCounter(planLeft, planLimit);
    return result;
  } catch { return error(id, 'Tavily'); }
}

/** Checks a Firecrawl key via its team credit usage. */
async function checkFirecrawl(id: string, key: string): Promise<CheckResult> {
  try {
    const res: HttpResponse = await httpsGet('https://api.firecrawl.dev/v2/team/credit-usage', { 'Authorization': 'Bearer ' + key });
    const failure: CheckResult | null = accountFailure(id, 'Firecrawl', res);
    if (failure) return failure;
    const data = parseJsonAs<{ data?: { remainingCredits?: number; planCredits?: number; billingPeriodEnd?: string | null } }>(res.text)?.data;
    if (typeof data?.remainingCredits !== 'number') return error(id, 'Firecrawl', 'Unexpected response');
    const result: CheckResult = data.remainingCredits > 0 ? ok(id, 'Firecrawl') : noBalance(id, 'Firecrawl');
    result.display = typeof data.planCredits === 'number'
      ? formatCounter(data.remainingCredits, data.planCredits)
      : data.remainingCredits.toLocaleString('en-US');
    if (data.billingPeriodEnd) result.resetAt = data.billingPeriodEnd;
    return result;
  } catch { return error(id, 'Firecrawl'); }
}

/** Response shape from Supermemory's `/v3/auth/billing/usage` endpoint. */
interface SupermemoryUsageBody {
  features?: {
    usd_credits?: { usage?: number; included_usage?: number; balance?: number; unlimited?: boolean; next_reset_at?: number | null };
  };
  periodEnd?: string | null;
}

/** Checks a Supermemory key via its billing usage: USD credits left, spent, included, and the reset date. */
async function checkSupermemory(id: string, key: string): Promise<CheckResult> {
  try {
    const res: HttpResponse = await httpsGet('https://api.supermemory.ai/v3/auth/billing/usage', { 'Authorization': 'Bearer ' + key });
    // Namespace-scoped keys work but may not read billing; an unknown key gets 401.
    if (res.status === 403) return ok(id, 'Supermemory');
    const failure: CheckResult | null = accountFailure(id, 'Supermemory', res);
    if (failure) return failure;
    const body: SupermemoryUsageBody | null = parseJsonAs<SupermemoryUsageBody>(res.text);
    const credits = body?.features?.usd_credits;
    if (!credits) return error(id, 'Supermemory', 'Unexpected response');
    const result: CheckResult = !credits.unlimited && typeof credits.balance === 'number'
      ? balanceResult(id, 'Supermemory', credits.balance)
      : ok(id, 'Supermemory');
    if (typeof credits.usage === 'number') result.used = credits.usage;
    if (credits.unlimited) result.quota = null;
    else if (typeof credits.included_usage === 'number') result.quota = credits.included_usage;
    if (credits.next_reset_at) result.resetAt = new Date(credits.next_reset_at).toISOString();
    else if (body?.periodEnd) result.resetAt = body.periodEnd;
    return result;
  } catch { return error(id, 'Supermemory'); }
}

/** True when an API error is about money or an exhausted quota; HTML pages and server faults never are. */
function isCreditFailure(res: HttpResponse): boolean {
  return res.status >= 400 && res.status < 500 && !isHtml(res)
    && /insufficient|credit(?!ential)|balance(?!r)|quota|billing|spending limit|budget[_ ]exceeded|余额|额度|欠费/i.test(res.text);
}

/** True when a 401 is about an empty account: OpenCode, for one, answers an unpaid key this way. */
function isUnpaid(res: HttpResponse): boolean {
  return /CreditsError|insufficient[_ ](balance|credit|quota|fund)/i.test(res.text);
}

/** True for a page put up by a firewall or proxy, which says nothing about the key. */
function isHtml(res: HttpResponse): boolean {
  return res.text.trimStart().startsWith('<');
}

/**
 * One-token chat probe for a key that another endpoint has already proved.
 * Only an explicit auth or credit failure changes the verdict; any other probe error stays Valid.
 */
async function probeChat(id: string, provider: string, baseUrl: string, key: string, model: string): Promise<CheckResult> {
  const res: HttpResponse = await httpsPost(baseUrl + '/chat/completions', {
    'Authorization': 'Bearer ' + key,
    'content-type': 'application/json',
  }, JSON.stringify({ model, max_tokens: 1, messages: [{ role: 'user', content: 'hi' }] }));
  if (res.status === 401) return isUnpaid(res) ? noBalance(id, provider) : invalid(id, provider);
  if (res.status === 402) return noBalance(id, provider);
  // MiniMax reports an empty balance as code 1008 inside an HTTP 200 body.
  if (res.status === 200) return /"status_code"\s*:\s*1008\b/.test(res.text) ? noBalance(id, provider) : ok(id, provider);
  if (isCreditFailure(res)) return noBalance(id, provider);
  // Fireworks answers 412 for an account suspended over billing.
  if (res.status === 412) return noBalance(id, provider, 'Suspended');
  if (res.status === 429) return rateLimited(id, provider, res);
  return ok(id, provider);
}

/** Builds a checker for OpenAI-compatible providers without a balance API: model list, then a chat probe. */
function modelListChecker(provider: string, baseUrl: string, probeModel: string): (id: string, key: string) => Promise<CheckResult> {
  return async (id: string, key: string): Promise<CheckResult> => {
    try {
      const failure: CheckResult | null = accountFailure(id, provider, await httpsGet(baseUrl + '/models', { 'Authorization': 'Bearer ' + key }));
      return failure ?? await probeChat(id, provider, baseUrl, key, probeModel);
    } catch { return error(id, provider); }
  };
}

/** Checks an xAI key via `/v1/api-key` (blocked/disabled flags), then a chat probe for spent credits. */
async function checkXai(id: string, key: string): Promise<CheckResult> {
  try {
    const res: HttpResponse = await httpsGet('https://api.x.ai/v1/api-key', { 'Authorization': 'Bearer ' + key });
    // xAI answers 400, not 401, for an unknown key.
    if (res.status === 400) return invalid(id, 'xAI');
    const failure: CheckResult | null = accountFailure(id, 'xAI', res);
    if (failure) return failure;
    const info = parseJsonAs<{ team_blocked?: boolean; api_key_blocked?: boolean; api_key_disabled?: boolean }>(res.text);
    if (info?.api_key_disabled) return invalid(id, 'xAI', 'Disabled');
    if (info?.api_key_blocked) return invalid(id, 'xAI', 'Blocked');
    if (info?.team_blocked) return noBalance(id, 'xAI', 'Team blocked');
    return await probeChat(id, 'xAI', 'https://api.x.ai/v1', key, 'grok-4.3');
  } catch { return error(id, 'xAI'); }
}

/** Checks a Perplexity key via its model list; no chat probe, because every request carries a fee. */
async function checkPerplexity(id: string, key: string): Promise<CheckResult> {
  try {
    const res: HttpResponse = await httpsGet('https://api.perplexity.ai/v1/models', { 'Authorization': 'Bearer ' + key });
    if (/insufficient_quota/.test(res.text)) return noBalance(id, 'Perplexity');
    return accountFailure(id, 'Perplexity', res) ?? ok(id, 'Perplexity');
  } catch { return error(id, 'Perplexity'); }
}

/** Checks a Cohere key via its model list; no chat probe, because trial keys get 1,000 calls a month. */
async function checkCohere(id: string, key: string): Promise<CheckResult> {
  try {
    const res: HttpResponse = await httpsGet('https://api.cohere.com/v1/models', { 'Authorization': 'Bearer ' + key });
    return accountFailure(id, 'Cohere', res) ?? ok(id, 'Cohere');
  } catch { return error(id, 'Cohere'); }
}

/** Checks a Hugging Face token via `whoami-v2`, then a router probe for spent monthly credits. */
async function checkHuggingFace(id: string, key: string): Promise<CheckResult> {
  try {
    const res: HttpResponse = await httpsGet('https://huggingface.co/api/whoami-v2', { 'Authorization': 'Bearer ' + key });
    const failure: CheckResult | null = accountFailure(id, 'Hugging Face', res);
    if (failure) return failure;
    return await probeChat(id, 'Hugging Face', 'https://router.huggingface.co/v1', key, 'openai/gpt-oss-20b');
  } catch { return error(id, 'Hugging Face'); }
}

// ============================================================
// OpenAI-compatible providers from `compat.ts`
// ============================================================

/** What an account endpoint told about the key; `left` is the money or allowance that stops it at 0. */
type AccountInfo = Partial<Pick<CheckResult, 'balance' | 'used' | 'quota' | 'expiresAt' | 'resetAt' | 'display'>> & { left?: number };

/** Reads the account behind a key; null when the endpoint has nothing usable. */
type AccountReader = (base: string, key: string) => Promise<AccountInfo | null>;

/** Accepts a number or a numeric string, as providers mix both. */
function num(value: unknown): number | undefined {
  const n: number = typeof value === 'number' ? value : (typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN);
  return isFinite(n) ? n : undefined;
}

/** ISO or unix (seconds or milliseconds) time as unix seconds; null means the provider set no expiry. */
function toUnix(value: string | number | null | undefined): number | null | undefined {
  if (value === undefined || value === null) return value;
  const ms: number = typeof value === 'string' ? Date.parse(value) : (value > 1e11 ? value : value * 1000);
  return isNaN(ms) || ms <= 0 ? undefined : Math.floor(ms / 1000);
}

/** Same as `toUnix`, as the ISO string the Reset column expects. */
function toIso(value: string | number | null | undefined): string | undefined {
  const secs: number | null | undefined = toUnix(value);
  return secs ? new Date(secs * 1000).toISOString() : undefined;
}

/** Smallest of the known amounts, or undefined when none is known. */
function least(...values: Array<number | null | undefined>): number | undefined {
  const known: number[] = values.filter((v): v is number => typeof v === 'number');
  return known.length > 0 ? Math.min(...known) : undefined;
}

/** Account money in dollars. */
function dollars(value: unknown): AccountInfo | null {
  const balance: number | undefined = num(value);
  return balance === undefined ? null : { balance, left: balance };
}

/** Account money in another currency: the Balance column is in dollars, so it goes to the status cell. */
function foreign(value: unknown, symbol: string): AccountInfo | null {
  const amount: number | undefined = num(value);
  return amount === undefined ? null : { display: symbol + amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), left: amount };
}

/** Builds a reader for one JSON endpoint; `url` is a path under the API root or a full address. */
function readJson<T>(url: string, read: (body: T) => AccountInfo | null, method: 'GET' | 'POST' = 'GET'): AccountReader {
  return async (base: string, key: string): Promise<AccountInfo | null> => {
    const target: string = url.startsWith('https://') ? url : base + url;
    const headers: Record<string, string> = { 'Authorization': 'Bearer ' + key };
    const res: HttpResponse = method === 'POST' ? await httpsPost(target, { ...headers, 'x-api-key': key }, '') : await httpsGet(target, headers);
    const body: T | null = res.status === 200 ? parseJsonAs<T>(res.text) : null;
    return body ? read(body) : null;
  };
}

/** new-api gateways: the key's own limit, spend and expiry in quota units. */
const readNewApi: AccountReader = async (base: string, key: string): Promise<AccountInfo | null> => {
  const root: string = base.replace(/\/v1$/, '');
  const [infoRes, statusRes]: [HttpResponse, HttpResponse] = await Promise.all([
    httpsGet(root + '/api/usage/token/', { 'Authorization': 'Bearer ' + key }),
    httpsGet(root + '/api/status', {}),
  ]);
  const data = infoRes.status === 200 ? parseJsonAs<TokenRouterTokenUsageBody>(infoRes.text)?.data : undefined;
  const unit: number | undefined = statusRes.status === 200 ? num(parseJsonAs<TokenRouterStatusBody>(statusRes.text)?.data?.quota_per_unit) : undefined;
  // The unit differs between gateways, so without it the amounts cannot be converted.
  if (!data || !unit) return null;
  const money = (value: number | undefined): number | undefined => typeof value === 'number' ? value / unit : undefined;
  const info: AccountInfo = {
    used: money(data.total_used),
    expiresAt: data.expires_at === undefined ? undefined : (data.expires_at > 0 ? data.expires_at : null),
    balance: money(data.user_quota?.total_available),
  };
  info.quota = data.unlimited_quota ? null : money(data.total_granted);
  info.left = least(info.balance, data.unlimited_quota ? undefined : money(data.total_available));
  return info;
};

/** one-api gateways: spend and limit in OpenAI's old billing format. */
const readOneApi: AccountReader = async (base: string, key: string): Promise<AccountInfo | null> => {
  const headers: Record<string, string> = { 'Authorization': 'Bearer ' + key };
  const [subRes, usageRes]: [HttpResponse, HttpResponse] = await Promise.all([
    httpsGet(base + '/dashboard/billing/subscription', headers),
    httpsGet(base + '/dashboard/billing/usage', headers),
  ]);
  if (subRes.status !== 200 || usageRes.status !== 200) return null;
  const sub = parseJsonAs<{ hard_limit_usd?: number; access_until?: number }>(subRes.text);
  const cents: number | undefined = num(parseJsonAs<{ total_usage?: number }>(usageRes.text)?.total_usage);
  const limit: number | undefined = num(sub?.hard_limit_usd);
  if (limit === undefined || cents === undefined) return null;
  const used: number = cents / 100;
  const expiresAt: number | null | undefined = sub?.access_until === undefined ? undefined : (sub.access_until > 0 ? sub.access_until : null);
  // 100,000,000 is how one-api writes "no limit".
  return limit >= 100_000_000 ? { used, quota: null, expiresAt } : { used, quota: limit, expiresAt, left: limit - used };
};

/** LiteLLM proxies: the key's budget. */
const readLiteLlm: AccountReader = (base: string, key: string): Promise<AccountInfo | null> =>
  readJson<{ info?: { spend?: number; max_budget?: number | null; expires?: string | null; budget_reset_at?: string | null } }>('/key/info', ({ info }) => {
    if (!info) return null;
    const used: number | undefined = num(info.spend);
    const quota: number | null | undefined = info.max_budget;
    return { used, quota, expiresAt: toUnix(info.expires), resetAt: toIso(info.budget_reset_at), left: typeof quota === 'number' ? quota - (used ?? 0) : undefined };
  })(base.replace(/\/v1$/, ''), key);

/** OpenRouter-shaped credits. */
const readCredits: AccountReader = readJson<{ data?: { total_credits?: number; total_usage?: number } }>('/credits', ({ data }) => {
  const total: number | undefined = num(data?.total_credits);
  return total === undefined ? null : dollars(total - (num(data?.total_usage) ?? 0));
});

const readStepFun: (symbol: string) => AccountReader = (symbol) =>
  readJson<{ balance?: number }>('/accounts', (b) => symbol === '$' ? dollars(b.balance) : foreign(b.balance, symbol));

interface KimiUsage { limit?: string | number; used?: string | number; remaining?: string | number; resetTime?: string; reset_at?: string }

/** Kimi For Coding: a weekly allowance and shorter windows; the one with the least left blocks first. */
const readKimiPlan: AccountReader = readJson<{ usage?: KimiUsage; limits?: Array<{ detail?: KimiUsage }> }>('/usages', (b) => {
  const windows = [b.usage, ...(b.limits ?? []).map((l) => l.detail)].flatMap((u) => {
    const limit: number | undefined = num(u?.limit);
    const used: number | undefined = num(u?.used);
    const left: number | undefined = num(u?.remaining) ?? (limit !== undefined && used !== undefined ? limit - used : undefined);
    return u && limit && left !== undefined ? [{ limit, left: Math.max(0, left), resetAt: toIso(u.resetTime ?? u.reset_at) }] : [];
  }).sort((a, c) => a.left / a.limit - c.left / c.limit);
  const tightest = windows[0];
  return tightest ? { display: formatCounter(tightest.left, tightest.limit), left: tightest.left, resetAt: tightest.resetAt } : null;
});

/** Z.AI and Zhipu coding plans: used percent of each window. */
const readGlmPlan = (host: string): AccountReader =>
  readJson<{ data?: { limits?: Array<{ percentage?: number; nextResetTime?: number }> } }>(host + '/api/monitor/usage/quota/limit', ({ data }) => {
    const tightest = (data?.limits ?? []).filter((l) => typeof l.percentage === 'number').sort((a, b) => (b.percentage ?? 0) - (a.percentage ?? 0))[0];
    if (!tightest) return null;
    const left: number = Math.max(0, 100 - (tightest.percentage ?? 0));
    return { display: left + '%', left, resetAt: toIso(tightest.nextResetTime) };
  });

interface EdenBudget { limit?: number | null; spent?: number; remaining?: number | null; resets_at?: string | null }

/** Providers whose API tells more than whether the key works. Every other one gets the model list and chat probe only. */
const ACCOUNT_READERS: Record<string, AccountReader> = {
  ...Object.fromEntries(['Ezkielyna', 'Inferris', 'Adzuki AI', 'OrcaRouter', 'RuAPI', 'ToAPIs', 'Vancine', 'Modelis', 'Teapot Router', 'UnoRouter', 'TokenGo', 'Wallaby', 'xxapi']
    .map((name) => [name, readNewApi])),
  ...Object.fromEntries(['Agnes AI', 'cheapaimodel', 'APIKO', 'SteadyRouter'].map((name) => [name, readOneApi])),
  ...Object.fromEntries(['DInference', 'Inference Cooperative', 'CloudCode.ONE'].map((name) => [name, readLiteLlm])),
  UplinkSwitch: readCredits,
  Impossibl: readCredits,
  'ai&': readJson<{ balance?: string }>('/billing/balance', (b) => dollars(b.balance)),
  AbliteratedLLM: readJson<Record<string, string | null | undefined>>('/balance', (b) => {
    const info: AccountInfo | null = dollars(b.available_usd);
    if (!info) return null;
    // Of the key's caps, show the one that runs out first.
    const cap = ['daily', 'monthly', 'lifetime'].flatMap((period) => {
      const limit: number | undefined = num(b[`key_${period}_cap_usd`]);
      const left: number | undefined = num(b[`key_${period}_remaining_usd`]);
      return limit !== undefined && left !== undefined ? [{ limit, left, used: num(b[`key_${period}_spent_usd`]) }] : [];
    }).sort((x, y) => x.left - y.left)[0];
    return { ...info, quota: cap ? cap.limit : null, used: cap ? cap.used : num(b.key_lifetime_spent_usd), expiresAt: toUnix(b.key_expires_at), left: least(info.left, cap?.left) };
  }),
  Boundless: readJson<{ balance?: number; key?: { spent?: number; limit?: number | null } }>('/credits', (b) => {
    const limit: number | null | undefined = b.key?.limit;
    const used: number | undefined = num(b.key?.spent);
    // A seat with unlimited usage has no dollar balance, so 0 there does not mean the key is blocked.
    const balance: number | undefined = num(b.balance);
    return { balance, used, quota: limit, left: least(balance || undefined, typeof limit === 'number' ? limit - (used ?? 0) : undefined) };
  }),
  CoralBricks: readJson<{ balance?: number }>('/quota', (b) => dollars(b.balance)),
  'Eden AI': readJson<{ expires_at?: string | null; budgets?: EdenBudget[] }>('/key', (b) => {
    const budget: EdenBudget | undefined = (b.budgets ?? []).filter((x) => typeof x.remaining === 'number').sort((x, y) => (x.remaining ?? 0) - (y.remaining ?? 0))[0];
    return { expiresAt: toUnix(b.expires_at), quota: budget ? budget.limit : undefined, used: budget?.spent, resetAt: toIso(budget?.resets_at), left: budget?.remaining ?? undefined };
  }),
  FrogBot: readJson<{ balanceUSD?: number }>('/quota', (b) => dollars(b.balanceUSD)),
  Hopper: readJson<{ credits_remaining_usd?: number; grace_limit_usd?: number }>('/balance', (b) => {
    const info: AccountInfo | null = dollars(b.credits_remaining_usd);
    return info && { ...info, left: (info.left ?? 0) + (b.grace_limit_usd ?? 0) };
  }),
  Kunavo: readJson<{ available_usd?: number; api_key?: { monthly_limit?: { limit_usd?: number; spent_usd?: number; remaining_usd?: number; resets_at?: string } | null } }>('/balance', (b) => {
    const info: AccountInfo | null = dollars(b.available_usd);
    const cap = b.api_key?.monthly_limit;
    return info && { ...info, quota: cap ? cap.limit_usd : null, used: cap?.spent_usd, resetAt: toIso(cap?.resets_at), left: least(info.left, cap?.remaining_usd) };
  }),
  Ofox: readJson<{ balance?: number; used?: number }>('/user/balance', (b) => {
    const info: AccountInfo | null = dollars(b.balance);
    return info && { ...info, used: num(b.used) };
  }),
  'Pareto Inference': readJson<{ balance?: string; key?: { spend_month?: string | null }; spend_month?: string }>('/balance', (b) => {
    const info: AccountInfo | null = dollars(b.balance);
    return info && { ...info, used: num(b.key?.spend_month) ?? num(b.spend_month) };
  }),
  PrimaLabs: readJson<{ balance_usd?: number; spent_usd?: number }>('/credits', (b) => {
    const info: AccountInfo | null = dollars(b.balance_usd);
    return info && { ...info, used: num(b.spent_usd) };
  }),
  CrossModel: readJson<{ currency?: string; balance_micro?: number }>('/credits', (b) => {
    const amount: number | undefined = num(b.balance_micro);
    if (amount === undefined) return null;
    return !b.currency || b.currency === 'USD' ? dollars(amount / 1e6) : foreign(amount / 1e6, b.currency + ' ');
  }),
  SayGM: readJson<{ balance?: { usd?: string } }>('/credits', (b) => dollars(b.balance?.usd)),
  Powerspring: readJson<{ available?: string }>('/balance', (b) => foreign(b.available, '€')),
  Kenari: readJson<{ available_micro_idr?: number }>('/account/balance', (b) => foreign(b.available_micro_idr === undefined ? undefined : b.available_micro_idr / 1e6, 'Rp ')),
  Neuralwatt: readJson<{ balance?: { credits_remaining_usd?: number; credits_used_usd?: number }; subscription?: { current_period_end?: string } | null }>('/quota', (b) => {
    const info: AccountInfo | null = dollars(b.balance?.credits_remaining_usd);
    if (!info) return null;
    // A subscription pays for usage before the credit does, so an empty balance does not block it.
    return { ...info, used: num(b.balance?.credits_used_usd), resetAt: toIso(b.subscription?.current_period_end), left: b.subscription ? undefined : info.left };
  }),
  AIGROW: readJson<{ total?: number | null; used?: number | null; remaining?: number; resets_at?: number }>('/balance', (b) => {
    const left: number | undefined = num(b.remaining);
    if (left === undefined) return null;
    return typeof b.total === 'number' ? { quota: b.total, used: num(b.used), resetAt: toIso(b.resets_at), left } : { balance: left, quota: null, left };
  }),
  Runcrate: readJson<{ data?: { creditsBalance?: number } }>('https://www.runcrate.ai/api/v1/billing/balance', (b) => dollars(b.data?.creditsBalance)),
  // Hypercredits are not dollars.
  'Charm Hyper': readJson<{ balance?: number }>('/credits', (b) => {
    const left: number | undefined = num(b.balance);
    return left === undefined ? null : { display: left.toLocaleString('en-US'), left };
  }),
  'DevPass (LLM Gateway)': readJson<{ data?: { usage?: string; limit?: string | null; periodLimit?: string | null; periodUsage?: string; periodResetsAt?: string | null; devPlanCreditsRemaining?: string } }>('/key', ({ data }) => {
    if (!data) return null;
    const total: number | undefined = num(data.limit);
    const period: number | undefined = num(data.periodLimit);
    const used: number | undefined = num(data.usage);
    const totalLeft: number | undefined = total === undefined ? undefined : total - (used ?? 0);
    const periodLeft: number | undefined = period === undefined ? undefined : period - (num(data.periodUsage) ?? 0);
    const byPeriod: boolean = periodLeft !== undefined && periodLeft <= (totalLeft ?? Infinity);
    return {
      balance: num(data.devPlanCreditsRemaining),
      used: byPeriod ? num(data.periodUsage) : used,
      quota: byPeriod ? period : (data.limit === null ? null : total),
      resetAt: byPeriod ? toIso(data.periodResetsAt) : undefined,
      left: least(num(data.devPlanCreditsRemaining), totalLeft, periodLeft),
    };
  }),
  Chutes: readJson<{ balance?: number | null }>('https://api.chutes.ai/users/me', (b) => {
    const balance: number | undefined = num(b.balance);
    // A subscription works with an empty wallet, so the chat probe decides.
    return balance === undefined ? null : { balance, left: balance > 0 ? balance : undefined };
  }),
  'Kilo Gateway': readJson<{ balance?: number }>('https://api.kilo.ai/api/profile/balance', (b) => {
    const balance: number | undefined = num(b.balance);
    // Free models work with an empty wallet, so the chat probe decides.
    return balance === undefined ? null : { balance, left: balance > 0 ? balance : undefined };
  }),
  'AI/ML API': readJson<{ current_balance?: number }>('https://api.aimlapi.com/v2/billing', (b) => dollars(b.current_balance)),
  NanoGPT: readJson<{ usd_balance?: string }>('https://nano-gpt.com/api/check-balance', (b) => {
    const balance: number | undefined = num(b.usd_balance);
    // A subscription works with an empty wallet, so the chat probe decides.
    return balance === undefined ? null : { balance, left: balance > 0 ? balance : undefined };
  }, 'POST'),
  Synthetic: readJson<{ subscription?: { limit?: number; requests?: number; renewsAt?: string } }>('https://api.synthetic.new/v2/quotas', ({ subscription: s }) => {
    if (!s?.limit) return null;
    const left: number = Math.max(0, s.limit - (s.requests ?? 0));
    return { display: formatCounter(left, s.limit), left, resetAt: toIso(s.renewsAt) };
  }),
  'Moonshot AI (China)': readJson<{ data?: { available_balance?: number } }>('/users/me/balance', (b) => foreign(b.data?.available_balance, '¥')),
  'SiliconFlow (China)': readJson<{ data?: { totalBalance?: string } }>('/user/info', (b) => foreign(b.data?.totalBalance, '¥')),
  'StepFun (China)': readStepFun('¥'),
  'StepFun (Global)': readStepFun('$'),
  'Kimi For Coding (kimi.ai)': readKimiPlan,
  'Kimi For Coding (kimi.com)': readKimiPlan,
  'Z.AI Coding Plan': readGlmPlan('https://api.z.ai'),
  'Zhipu AI Coding Plan': readGlmPlan('https://open.bigmodel.cn'),
};

/** Gateways that answer `/v1/usage` in the sub2api format. */
const SUB2API_PROVIDERS: Set<string> = new Set(['302.AI', 'AI-ROUTER', 'KoRouter']);

/** Proves a key with the model list, or with the chat probe where the list is public, and detects empty credit. */
async function checkCompatKey(id: string, key: string, provider: string, { base, model, openList }: CompatProvider): Promise<CheckResult> {
  const headers: Record<string, string> = { 'Authorization': 'Bearer ' + key };
  const list: HttpResponse = await httpsGet(base + '/models', headers);
  if (!openList) {
    if (list.status === 403 && isHtml(list)) return httpError(id, provider, 403);
    const failure: CheckResult | null = accountFailure(id, provider, list);
    // The list proved the key, so a hung or dropped probe must not turn it into an error.
    return failure ?? await withTimeout(probeChat(id, provider, base, key, model).catch(() => undefined), 12000) ?? ok(id, provider);
  }
  // A retired probe model would fail for a good key too, so fall back to a text model the provider still lists.
  const ids: string[] = (parseJsonAs<{ data?: Array<{ id?: string }> }>(list.text)?.data ?? []).flatMap((m) => typeof m?.id === 'string' ? [m.id] : []);
  const live: string = ids.length === 0 || ids.includes(model)
    ? model
    : ids.find((m) => !/embed|image|video|audio|speech|tts|whisper|rerank|moderation|ocr/i.test(m)) ?? model;
  const res: HttpResponse = await httpsPost(base + '/chat/completions', { ...headers, 'content-type': 'application/json' },
    JSON.stringify({ model: live, max_tokens: 1, messages: [{ role: 'user', content: 'hi' }] }));
  if (res.status === 200) return ok(id, provider);
  if (res.status === 401) return isUnpaid(res) ? noBalance(id, provider) : invalid(id, provider);
  if (res.status === 402 || isCreditFailure(res)) return noBalance(id, provider);
  if (res.status === 429) return rateLimited(id, provider, res);
  // A region block or a closed model says nothing about the key.
  if (res.status === 403 && !isHtml(res) && !/region|country|model/i.test(res.text)) return invalid(id, provider);
  return httpError(id, provider, res.status);
}

/** Checks a provider from `compat.ts`: its account endpoint first, then the shared key check when that is not enough. */
async function checkCompat(id: string, key: string, provider: string, spec: CompatProvider): Promise<CheckResult> {
  try {
    if (SUB2API_PROVIDERS.has(provider)) {
      const result: CheckResult = await checkSub2api(id, key, provider, spec.base);
      // This endpoint also answers 403 for reasons other than the key, so the shared check has the last word.
      const unsure: boolean = result.status === 'Error' || (result.status === 'Invalid' && result.details !== 'Expired');
      return unsure ? await checkCompatKey(id, key, provider, spec) : result;
    }
    // Only the shared check may call a key invalid: an account endpoint can also refuse a key that lacks a scope.
    const info: AccountInfo | null = await withTimeout(Promise.resolve(ACCOUNT_READERS[provider]?.(spec.base, key) ?? null).catch(() => null), 6000) ?? null;
    if (!info) return await checkCompatKey(id, key, provider, spec);
    const { left, ...fields }: AccountInfo = info;
    const result: CheckResult = left === undefined
      ? await checkCompatKey(id, key, provider, spec)
      : (left > 0 ? ok(id, provider) : noBalance(id, provider));
    if (result.status === 'Invalid') return result;
    for (const [name, value] of Object.entries(fields)) if (value === undefined) delete fields[name as keyof typeof fields];
    if (typeof fields.balance === 'number') fields.balance = Math.max(0, fields.balance);
    return { ...result, ...fields };
  } catch { return error(id, provider); }
}

/**
 * Registry mapping provider names to their checker functions.
 * Each checker takes a unique ID and raw key, returns a CheckResult.
 */
const CHECKERS: Record<string, (id: string, key: string, consoleToken?: string, consoleUserId?: string) => Promise<CheckResult>> = {
  OpenRouter: checkOpenRouter,
  AgentRouter: checkAgentRouter,
  TokenHarbor: checkTokenHarbor,
  SandBase: checkSandBase,
  TokenRouter: checkTokenRouter,
  Inferway: checkInferway,
  NVIDIA: checkNvidia,
  XingchiAPI: (id, key) => checkSub2api(id, key, 'XingchiAPI', 'https://api.xingchiapi.com/v1'),
  'Z.AI': checkZai,
  Google: checkGoogle,
  OpenCode: checkOpenCode,
  Ollama: checkOllama,
  'Claude Code API': checkClaudeApi,
  'Claude Code Plan': checkClaudeCode,
  Groq: checkGroq,
  Mistral: checkMistral,
  Exa: checkExa,
  ElevenLabs: checkElevenLabs,
  Context7: checkContext7,
  OpenAI: checkOpenAI,
  DeepSeek: checkDeepSeek,
  xAI: checkXai,
  'Moonshot AI': checkMoonshot,
  'Together AI': modelListChecker('Together AI', 'https://api.together.ai/v1', 'Qwen/Qwen3.5-9B'),
  Fireworks: modelListChecker('Fireworks', 'https://api.fireworks.ai/inference/v1', 'accounts/fireworks/models/nemotron-lightning-3p5-30b-a3b'),
  Cerebras: modelListChecker('Cerebras', 'https://api.cerebras.ai/v1', 'gpt-oss-120b'),
  Perplexity: checkPerplexity,
  Cohere: checkCohere,
  'Hugging Face': checkHuggingFace,
  'Vercel AI Gateway': checkVercel,
  'Venice AI': checkVenice,
  'Novita AI': checkNovita,
  DeepInfra: checkDeepInfra,
  MiniMax: modelListChecker('MiniMax', 'https://api.minimax.io/v1', 'MiniMax-M3.1-Flash'),
  'Xiaomi MiMo': modelListChecker('Xiaomi MiMo', 'https://api.xiaomimimo.com/v1', 'mimo-v2.6-flash'),
  Poe: checkPoe,
  Tavily: checkTavily,
  Firecrawl: checkFirecrawl,
  Supermemory: checkSupermemory,
};

// ============================================================
// Main Dispatcher
// ============================================================

/**
 * Validates an API key against the specified provider.
 * Routes to the appropriate checker function via the CHECKERS registry.
 */
export async function checkKey(provider: string, key: string, consoleToken?: string, consoleUserId?: string): Promise<CheckResult> {
  const id: string = provider + ':' + key;
  const checker: ((id: string, key: string, consoleToken?: string, consoleUserId?: string) => Promise<CheckResult>) | undefined = CHECKERS[provider];
  if (checker) return checker(id, key, consoleToken, consoleUserId);
  const compat: CompatProvider | undefined = COMPAT_PROVIDERS[provider];
  if (compat) return checkCompat(id, key, provider, compat);
  return error(id, provider, 'Unknown provider');
}
