import { App, ButtonComponent, ItemView, Modal, Plugin, WorkspaceLeaf, Notice } from 'obsidian';
import { APIKey, CheckResult, PROVIDERS, checkKey, error as checkError, claudeCodeAuthUrl, exchangeClaudeCodeCode } from './checker';
import { COMPAT_PROVIDERS } from './compat';

// ============================================================
// Constants
// ============================================================

/** View type identifier for the checker sidebar panel. */
const VIEW_TYPE: string = 'api-key-checker-view';

/** Favicon URLs for each provider (Google favicon service). */
const FAVICONS: Record<string, string> = {
  'OpenRouter': 'https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://openrouter.ai&size=32',
  'AgentRouter': 'data:image/png;base64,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',
  'TokenHarbor': 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAABmJLR0QA/wD/AP+gvaeTAAACsElEQVRYhdWXPUxTURiGn1Mg1JS2RiQkxOKILIZBCpMYTcQIFGWSqDEiOsjkT4IU/ENEjNBdBgmDRBATDFSjgDCJRRwQSEnACZxYpLSlRe49LghpKPG2FBrf6ebNud/7nO/c3HOOYE1Bn6dUCm4ARwADOyMf8BWJQ28w9QIIgIDf0wRU71BoWElJ4x6DqVaszbxnN8M3KCgRAb9nGCiICwAMiYDfswSkxAlgSRfHcACjLo7hAGwLQFEUVldX4wMwMTmFzVZG4anTuFyjUQOIgN8jI33pSdNT2tra12cvhKC8/BwNjx5GDKC5A8vLgfVnt3uaxw31mE0mTEYjLc3P+Dk/j6IoAPh8fs0Amjpgt9fxeWSE4aHBEP9Ibj5SSr6NuUL84ydOkpNzGEdL8z8BErVQfuwfICEhYZMvhAg7fmUlyKfBIS2ltS1BUlJSWF8IERZCyq3hogLQ6/VIGX6lwgWtKgq6MB2LGiAtbf+WAOH0OxgkNXWfprGavoHMg5nMzsxu8t90d+H3+zb5iqpgsVg0AWjqQL7Vyq/FRRYWFkJ8i+UAWVlZId7c3DxLS17yrNbYARQWFrLXbKaz83WIX1/fgN1eF+K97OggOTmZ0tKS2AEYjSncravleWsr4+Pf1/0+5zv6Bzb+Da4vLl60tVNTU016enrsAADOlp2hquo6Vyqv0ed0AiClRFVVFEXhVWcXFZVXqbh8iYsXzmstG/le4J52c/vWHRITdczM/kBVVTIyMlClyoP79zhWcDSScpHvhtmHsnnb001RURFSShRFwWYr5sN7Z8ThEOVu+FcTk1P4vV7y8vOiLbE9gFjo/z6SxQrAG7d0iUcHjMUNQDCmQ+KIG4CUDp3eYOqVksbdz5YNeoPZuX6aCPg8xQhuArns3G3JC4wipUNvMDsB/gDTJ/+xHeVdkAAAAABJRU5ErkJggg==',
  'SandBase': 'data:image/png;base64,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',
  'TokenRouter': 'data:image/png;base64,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',
  'Inferway': 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAACXBIWXMAAAsTAAALEwEAmpwYAAABJElEQVRYhWP49fPr/4HEDKMO+DUaBT9HE+HX0Wz4n5R0cOvh2//Ldj/+//MHqvjHT5//n7jy6v/Xr59pWxBl9F/7LxV25H/x9Osojjh44eX/+vm3/s/b9pAkRzCQ6oDLd97+104+juGI9x8//Z+8/j7JjmAgJxtevP3mv07yCbAjCqZe//8DyRFToI6Ys/XB/y9fPtOuJLxIJUcw4JL4+vXL/9zJ1/6bZp3637jwFs0cwYBLApTSQQbD8KELL3A6ApYmupbfgYu/+/AZniaW7npEugOW70F1wOGLL+nrgG/fvvzPn3Ltv1nWqf/Ni24TjILCaVSOgl8kJEJyLSfbAdSynCwHDHhBlDHQRfGtga6MflEZM4w64NdoFPwcTYRfR3Y2BABiCjOHtUttHgAAAABJRU5ErkJggg==',
  'NVIDIA': 'https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://nvidia.com&size=32',
  'XingchiAPI': 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA1MTIgNTEyIiByb2xlPSJpbWciIGFyaWEtbGFiZWxsZWRieT0idGl0bGUgZGVzYyI+CiAgPHRpdGxlIGlkPSJ0aXRsZSI+U3ViMkFQSTwvdGl0bGU+CiAgPGRlc2MgaWQ9ImRlc2MiPkFuIGludGVybG9ja2luZyBTIHN5bWJvbCByZXByZXNlbnRpbmcgc3Vic2NyaXB0aW9uIHJvdXRpbmcgaW50byBBUElzLjwvZGVzYz4KICA8ZGVmcz4KICAgIDxsaW5lYXJHcmFkaWVudCBpZD0iczJhLWJnIiB4MT0iNzIiIHkxPSI0NCIgeDI9IjQ0MiIgeTI9IjQ3OCIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiPgogICAgICA8c3RvcCBzdG9wLWNvbG9yPSIjMTQyQjU2Ii8+CiAgICAgIDxzdG9wIG9mZnNldD0iLjUyIiBzdG9wLWNvbG9yPSIjMEExQTM5Ii8+CiAgICAgIDxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzA2MTEyNyIvPgogICAgPC9saW5lYXJHcmFkaWVudD4KICAgIDxyYWRpYWxHcmFkaWVudCBpZD0iczJhLWFtYmllbnQiIGN4PSIwIiBjeT0iMCIgcj0iMSIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiIGdyYWRpZW50VHJhbnNmb3JtPSJ0cmFuc2xhdGUoMTY4IDkyKSByb3RhdGUoNTEpIHNjYWxlKDM0MiAzODIpIj4KICAgICAgPHN0b3Agc3RvcC1jb2xvcj0iIzNFNjhCMCIgc3RvcC1vcGFjaXR5PSIuMjgiLz4KICAgICAgPHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjM0U2OEIwIiBzdG9wLW9wYWNpdHk9IjAiLz4KICAgIDwvcmFkaWFsR3JhZGllbnQ+CiAgICA8bGluZWFyR3JhZGllbnQgaWQ9InMyYS1icmFuZCIgeDE9IjQiIHkxPSI0IiB4Mj0iMjAiIHkyPSIyMCIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiPgogICAgICA8c3RvcCBzdG9wLWNvbG9yPSIjNzlGNEJEIi8+CiAgICAgIDxzdG9wIG9mZnNldD0iLjQ4IiBzdG9wLWNvbG9yPSIjMzlEOUU3Ii8+CiAgICAgIDxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzM4NzVGNiIvPgogICAgPC9saW5lYXJHcmFkaWVudD4KICAgIDxmaWx0ZXIgaWQ9InMyYS1zaGFkb3ciIHg9Ii0yNSUiIHk9Ii0yNSUiIHdpZHRoPSIxNTAlIiBoZWlnaHQ9IjE2NSUiIGNvbG9yLWludGVycG9sYXRpb24tZmlsdGVycz0ic1JHQiI+CiAgICAgIDxmZURyb3BTaGFkb3cgZHg9IjAiIGR5PSIuNTUiIHN0ZERldmlhdGlvbj0iLjY1IiBmbG9vZC1jb2xvcj0iIzAyMDgxNyIgZmxvb2Qtb3BhY2l0eT0iLjM0Ii8+CiAgICA8L2ZpbHRlcj4KICA8L2RlZnM+CgogIDxyZWN0IHg9IjE2IiB5PSIxNiIgd2lkdGg9IjQ4MCIgaGVpZ2h0PSI0ODAiIHJ4PSIxMjAiIGZpbGw9InVybCgjczJhLWJnKSIvPgogIDxyZWN0IHg9IjE2IiB5PSIxNiIgd2lkdGg9IjQ4MCIgaGVpZ2h0PSI0ODAiIHJ4PSIxMjAiIGZpbGw9InVybCgjczJhLWFtYmllbnQpIi8+CiAgPHJlY3QgeD0iMTYuNzUiIHk9IjE2Ljc1IiB3aWR0aD0iNDc4LjUiIGhlaWdodD0iNDc4LjUiIHJ4PSIxMTkuMjUiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI0E1QkZGRiIgc3Ryb2tlLW9wYWNpdHk9Ii4xNiIgc3Ryb2tlLXdpZHRoPSIxLjUiLz4KCiAgPGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoNTIgNTIpIHNjYWxlKDE3KSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJ1cmwoI3MyYS1icmFuZCkiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLXdpZHRoPSIyLjciIGZpbHRlcj0idXJsKCNzMmEtc2hhZG93KSI+CiAgICA8cGF0aCBkPSJtMTkuMjUgNy42NS0yLjU1LTMuMmExLjMzIDEuMzMgMCAwIDAtMS4wMy0uNUg4LjU4Yy0uMzQgMC0uNjcuMTMtLjkxLjM3TDQuMTUgNy42NWMtLjkzLjg4LS42IDEuNTIuNjUgMi4zbDkuNTUgNS45NyIvPgogICAgPHBhdGggZD0ibTQuNzUgMTYuMzUgMi41NSAzLjJjLjI1LjMxLjYzLjUgMS4wMy41aDcuMDljLjM0IDAgLjY3LS4xMy45MS0uMzdsMy41Mi0zLjMzYy45My0uODguNi0xLjUyLS42NS0yLjNMOS42NSA4LjA4Ii8+CiAgPC9nPgo8L3N2Zz4K',
  'Z.AI': 'https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://z.ai&size=32',
  'Google': 'https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://google.com&size=32',
  'OpenCode': 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZlcnNpb249IjEuMSIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiIHdpZHRoPSI1MTIiIGhlaWdodD0iNTEyIj48c3ZnIHdpZHRoPSI1MTIiIGhlaWdodD0iNTEyIiB2aWV3Qm94PSIwIDAgNTEyIDUxMiIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjUxMiIgaGVpZ2h0PSI1MTIiIGZpbGw9IiMxMzEwMTAiPjwvcmVjdD4KPHBhdGggZD0iTTMyMCAyMjRWMzUySDE5MlYyMjRIMzIwWiIgZmlsbD0iIzVBNTg1OCI+PC9wYXRoPgo8cGF0aCBmaWxsLXJ1bGU9ImV2ZW5vZGQiIGNsaXAtcnVsZT0iZXZlbm9kZCIgZD0iTTM4NCA0MTZIMTI4Vjk2SDM4NFY0MTZaTTMyMCAxNjBIMTkyVjM1MkgzMjBWMTYwWiIgZmlsbD0id2hpdGUiPjwvcGF0aD4KPC9zdmc+PHN0eWxlPkBtZWRpYSAocHJlZmVycy1jb2xvci1zY2hlbWU6IGxpZ2h0KSB7IDpyb290IHsgZmlsdGVyOiBub25lOyB9IH0KQG1lZGlhIChwcmVmZXJzLWNvbG9yLXNjaGVtZTogZGFyaykgeyA6cm9vdCB7IGZpbHRlcjogbm9uZTsgfSB9Cjwvc3R5bGU+PC9zdmc+',
  'Ollama': 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAAAb1BMVEVHcEz///////////////////////////////////////////8cHBwAAAAlJSU3Nzf///8AAAAgICDf398QEBDv7+9AQEBQUFAwMDBgYGCQkJCfn5+AgICvr6+/v7/Pz8+Pj49wcHB/f3+goKBvb2/FC9Y4AAAAEHRSTlMAIN/vEJ/PYJCPMKCQEN/f6uBlxgAAAY1JREFUeNptU9l26zAIdLxmaW8BrY73tP//jRcJuXGU8mBzxIhlBhXFr9Vd01YAVdt0dfFupwsHf605ZeH6ApldXq+XAJP73oN3NwGUhyRXjivUOEt8Ebe8Hu9Dj4u2AnBk9AaHHCEO3sKmwQyTAt2D9eGslGmkP+rhjh7ZHN6hp2enJ9gBA+rHsvxo/N4BEIo0CeCdJhU8pcl5L6dnZkA8RUh+En/1HnXEQlUXXYrTfKRpIjLR6VKFHtUrkQuOwnnRSgcup9rq+GuLKJHhyWDmJPM4ciNqYbox1qgK2AEGrfJ2G4mU54IJAAIAZtnY1T7AGHjY1QW+JSIlYETObLgssR5hxAEfMmdqcsA1AAwME+vKydckbVvckoDhu9Gs1Ox/YlGXxuyOYw6eyK7CDCWi6tgEjTkPmwBY8HPSMjMp2uxyW8oBZHe5Y4ohUHm0EQdRO6x8XNk+B/Cs5XNp77magfzn4l9L59966J9rzzm+7Jvc/15e3+dHDvj4zB/v7RCtzqc/3nfd3f54/v8BXD03YTM9Lf8AAAAASUVORK5CYII=',
  'Claude Code API': 'https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://claude.ai&size=32',
  'Claude Code Plan': 'https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://claude.ai&size=32',
  'Groq': 'https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://groq.com&size=32',
  'Mistral': 'https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://mistral.ai&size=32',
  'Exa': 'https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://exa.ai&size=32',
  'ElevenLabs': 'https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://elevenlabs.io&size=32',
  'Context7': 'https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://context7.com&size=32',
  'OpenAI': 'https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://openai.com&size=32',
  'DeepSeek': 'https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://deepseek.com&size=32',
  'xAI': 'https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://x.ai&size=32',
  'Moonshot AI': 'https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://moonshot.ai&size=32',
  'Together AI': 'https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://together.ai&size=32',
  'Fireworks': 'https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://fireworks.ai&size=32',
  'Cerebras': 'https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://cerebras.ai&size=32',
  'Perplexity': 'https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://perplexity.ai&size=32',
  'Cohere': 'https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://cohere.com&size=32',
  'Hugging Face': 'https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://huggingface.co&size=32',
  'Vercel AI Gateway': 'https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://vercel.com&size=32',
  'Venice AI': 'https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://venice.ai&size=32',
  'Novita AI': 'https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://novita.ai&size=32',
  'DeepInfra': 'https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://deepinfra.com&size=32',
  'MiniMax': 'https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://minimax.io&size=32',
  'Xiaomi MiMo': 'https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://mimo.xiaomi.com&size=32',
  'Poe': 'https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://poe.com&size=32',
  'Tavily': 'https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://tavily.com&size=32',
  'Firecrawl': 'https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://firecrawl.dev&size=32',
  'Supermemory': 'https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://supermemory.ai&size=32',
};

/** Sort order for statuses (lower = higher priority). OK first, then LIMIT by reset time, then INVALID, ERROR. */
const STATUS_ORDER: Record<string, number> = { Valid: 0, 'No balance': 1, Invalid: 2, Error: 3 };

/** CSS modifier class carrying the color for each status (see styles.css). */
const STATUS_CLASS: Record<string, string> = {
  Valid: 'akc-status--valid',
  'No balance': 'akc-status--limit',
  Error: 'akc-status--error',
  Invalid: 'akc-status--invalid',
};

/** Short display labels for each status. */
const STATUS_LABELS: Record<string, string> = {
  Valid: 'OK', 'No balance': 'LIMIT', Error: 'ERROR', Invalid: 'INVALID',
};

/** Icon of a provider from `compat.ts`, or undefined for the others. */
function compatIcon(provider: string): string | undefined {
  const icon: string | undefined = COMPAT_PROVIDERS[provider]?.icon;
  if (!icon || icon.includes(':')) return icon;
  return `https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://${icon}&size=32`;
}

/** Add key picker order; `PROVIDERS` itself sets the default order of the sections. */
const PROVIDERS_BY_NAME: string[] = [...PROVIDERS].sort((a, b) => a.localeCompare(b, 'en'));

/** Providers that always show a Reset column, even while their keys are within limits. */
const RESET_PROVIDERS: Set<string> = new Set(['OpenRouter', 'NVIDIA', 'Z.AI', 'Google', 'Groq']);

/** Details marker of a key whose first check has not finished yet. */
const PENDING: string = 'pending';

/** True for failures worth retrying: network trouble, timeouts, rate limits and provider outages. */
function isTemporary(r: CheckResult): boolean {
  return r.status === 'Error' && /timeout|network|rate limited|overloaded|HTTP (429|5\d\d)/i.test(r.details);
}

/**
 * Per-key check timeout. Z.AI validates the key via the model list first and keeps the
 * chat probe short (8s + 2.5s pause + 12s), so 30s covers a slow probe; everything else
 * uses the standard 20s.
 */
function checkTimeoutFor(k: APIKey): number {
  return k.provider === 'Z.AI' ? 30000 : 20000;
}

// ============================================================
// Settings
// ============================================================

/** Plugin settings structure (persisted via loadData/saveData). */
interface Settings {
  /** List of stored API keys */
  keys: APIKey[];
  /** User-defined provider section order (provider names); unlisted providers follow in default order. */
  providerOrder: string[];
}

// ============================================================
// Helpers
// ============================================================

/** Masks an API key showing first 3 and last 3 characters. */
function maskKey(key: string): string {
  return key.slice(0, 3) + '***' + key.slice(-3);
}

/** Formats a Date to "HH:MM" (today) or "DD.MM HH:MM" (other days). */
function formatTime(d: Date): string {
  const hh: string = String(d.getHours()).padStart(2, '0');
  const mm: string = String(d.getMinutes()).padStart(2, '0');
  const isToday: boolean = d.toDateString() === new Date().toDateString();
  return isToday ? hh + ':' + mm : d.getDate() + '.' + (d.getMonth() + 1) + ' ' + hh + ':' + mm;
}

/** Formats a reset timestamp: "HH:MM" if within 24h, otherwise "MM.DD HH:MM" (local time). */
function formatResetAt(iso: string): string {
  const reset: Date = new Date(iso);
  if (isNaN(reset.getTime())) return '';
  const diff: number = reset.getTime() - Date.now();
  const hh: string = String(reset.getHours()).padStart(2, '0');
  const mm: string = String(reset.getMinutes()).padStart(2, '0');
  if (diff > 0 && diff <= 24 * 60 * 60 * 1000) return hh + ':' + mm;
  return String(reset.getMonth() + 1).padStart(2, '0') + '.' + String(reset.getDate()).padStart(2, '0') + ' ' + hh + ':' + mm;
}

/** Formats an expiry timestamp (unix seconds or ms) as "DD.MM.YYYY" in local time. */
function formatExpiry(seconds: number): string {
  const ms: number = seconds > 1_000_000_000_000 ? seconds : seconds * 1000;
  const d: Date = new Date(ms);
  if (isNaN(d.getTime())) return '';
  return String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear();
}

/** Copies text to the clipboard of the window the panel is in (popouts have their own). Returns false on failure. */
async function copyToClipboard(text: string, win: Window): Promise<boolean> {
  try {
    await win.navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

// ============================================================
// Plugin
// ============================================================

/** Main plugin class. Manages settings, view registration, and cleanup. */
export default class APIKeyCheckerPlugin extends Plugin {
  /** Plugin settings (persisted) */
  settings: Settings = { keys: [], providerOrder: [] };
  /** Cache of check results by key ID */
  cache: Map<string, CheckResult> = new Map();

  /** Timestamp of last check per provider */
  lastCheck: Map<string, number> = new Map();

  /** Registers view, ribbon icon, and command on plugin load. */
  async onload(): Promise<void> {
    await this.loadSettings();
    this.registerView(VIEW_TYPE, (leaf: WorkspaceLeaf) => new CheckerView(leaf, this));
    this.addRibbonIcon('key', 'AI API key checker', () => { void this.activateView(); });

    this.addCommand({
      id: 'check-api-keys',
      name: 'Open panel',
      callback: () => { void this.activateView(); },
    });
  }

  /** Sync replaced data.json: reload it, or the next save would drop keys added on another device. */
  async onExternalSettingsChange(): Promise<void> {
    await this.loadSettings();
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE)) {
      if (leaf.view instanceof CheckerView) void leaf.view.render(leaf.view.contentEl);
    }
  }

  /** Clears in-memory caches on plugin unload. */
  onunload(): void {
    this.cache.clear();
    this.lastCheck.clear();
  }

  /** Loads settings from Obsidian data store. Migrates from old config.json if needed. */
  async loadSettings(): Promise<void> {
    const saved = await this.loadData() as Partial<Settings> | null;
    this.settings = { keys: [], providerOrder: [], ...saved };
    // Only a first run imports the legacy file: later an empty list means the user deleted their keys.
    if (saved === null) {
      try {
        const adapter = this.app.vault.adapter;
        if (await adapter.exists('config.json')) {
          const old = JSON.parse(await adapter.read('config.json')) as Partial<Settings>;
          if (Array.isArray(old.keys) && old.keys.length > 0) {
            this.settings = { keys: old.keys, providerOrder: [] };
            await this.saveSettings();
          }
        }
      } catch {
        // Ignore malformed/missing legacy config; fall back to defaults.
      }
    }
    this.migrateProviderNames();
  }

  /**
   * Renames providers that were split or renamed after users already stored keys,
   * so existing entries keep working instead of hitting an unknown checker.
   */
  private migrateProviderNames(): void {
    const renames: Record<string, string> = {
      'Claude Code': 'Claude Code Plan',
      // Names used by release 1.0.1.
      'Anthropic': 'Claude Code API',
      'Z.ai': 'Z.AI',
      'OpenCode Zen': 'OpenCode',
      'Grok': 'xAI',
      'Kimchi': 'Kimchi Inference',
      'Abliteration': 'abliteration.ai',
      'Anyapi': 'AnyAPI',
    };
    let changed: boolean = false;
    for (const k of this.settings.keys) {
      const target: string | undefined = renames[k.provider];
      if (!target) continue;
      k.provider = target;
      k.id = target + ':' + k.key;
      changed = true;
    }
    // Section order used to be saved from the visible title, which includes the plan name.
    const order: string[] = [...new Set(this.settings.providerOrder.map((p) =>
      renames[p] ?? (p.startsWith('Claude Code Plan ') ? 'Claude Code Plan' : p)))];
    if (order.join('\n') !== this.settings.providerOrder.join('\n')) {
      this.settings.providerOrder = order;
      changed = true;
    }
    if (!changed) return;
    // A rename can meet an entry that already exists under the new name.
    this.settings.keys = [...new Map(this.settings.keys.map((k) => [k.id, k])).values()];
    void this.saveSettings();
  }

  /** Saves settings to Obsidian data store. */
  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  /** Opens or reveals the checker sidebar view. */
  async activateView(): Promise<void> {
    const existing: WorkspaceLeaf[] = this.app.workspace.getLeavesOfType(VIEW_TYPE);
    if (existing.length) { void this.app.workspace.revealLeaf(existing[0]); return; }
    await this.app.workspace.getLeaf(true).setViewState({ type: VIEW_TYPE, active: true });
  }
}

// ============================================================
// View
// ============================================================

/** Sidebar view that displays API key check results. */
class CheckerView extends ItemView {
  /** Reference to the parent plugin */
  plugin: APIKeyCheckerPlugin;
  /** Render token for preventing stale renders */
  renderToken: number = 0;
  /** Token of the render whose checks are still running, 0 when idle */
  private checkingToken: number = 0;
  /** Folds the rows of a table that is wider than its section; depends on the panel width, font and content, so it is measured. */
  private fitObserver: ResizeObserver = new ResizeObserver((changes) => {
    // Deferred: folding resizes the observed table, which must not happen inside the notification.
    // A timer, because animation frames stop while the window is hidden.
    window.setTimeout(() => {
      for (const section of new Set(changes.map((c) => c.target.closest<HTMLElement>('.akc-section')))) {
        const table: HTMLElement | null | undefined = section?.querySelector<HTMLElement>('.akc-table');
        if (!section || !table) continue;
        section.removeClass('akc-compact');
        section.toggleClass('akc-compact', table.offsetWidth > section.clientWidth);
      }
    });
  });
  /** Providers whose long key list the user expanded */
  private expanded: Set<string> = new Set();

  constructor(leaf: WorkspaceLeaf, plugin: APIKeyCheckerPlugin) {
    super(leaf);
    this.plugin = plugin;
  }

  getViewType(): string { return VIEW_TYPE; }
  getDisplayText(): string { return 'AI API key checker'; }
  getIcon(): string { return 'key'; }

  /** Initializes the view container and triggers first render. */
  async onOpen(): Promise<void> {
    const container: HTMLElement = this.contentEl;
    container.addClass('api-key-checker-view');
    void this.render(container);
  }

  /** Invalidates pending checks and background retries. */
  async onClose(): Promise<void> {
    this.renderToken++;
    this.fitObserver.disconnect();
  }

  /**
   * Main render method. Shows all keys immediately from cache,
   * then checks unchecked keys in the background with per-key spinners.
   */
  async render(container: HTMLElement, force: boolean = false, newKeys?: APIKey[]): Promise<void> {
    const token: number = ++this.renderToken;

    if (this.plugin.settings.keys.length === 0) {
      container.empty();
      this.renderHeader(container);
      container.createEl('p', { text: 'No keys added yet', cls: 'akc-empty' });
      return;
    }

    if (force) this.plugin.cache.clear();

    // Build initial items from cache (unchecked keys get a "checking" placeholder)
    const keys: APIKey[] = this.plugin.settings.keys;
    const initialResults: CheckResult[] = keys.map((k: APIKey) => {
      const cached: CheckResult | undefined = this.plugin.cache.get(k.id);
      return cached ?? { id: k.id, provider: k.provider, status: 'Error', details: PENDING };
    });

    // Render immediately
    if (token !== this.renderToken) return;
    this.fitObserver.disconnect();
    container.empty();
    this.renderHeader(container);
    const items = this.buildItems(initialResults, new Set<string>());
    const sortedGroups = this.groupByProvider(items);
    this.renderStats(container, this.computeStats(items));
    const rowMap: Map<string, HTMLTableRowElement> = this.renderGrid(container, sortedGroups);

    // Determine which keys need checking
    const toCheck: APIKey[] = newKeys && newKeys.length > 0
      ? keys.filter((k: APIKey) => newKeys.some((n: APIKey) => n.id === k.id) || !this.plugin.cache.has(k.id))
      : keys.filter((k: APIKey) => !this.plugin.cache.has(k.id));

    if (toCheck.length === 0) { this.retryFailed(keys, token, rowMap, container); return; }
    this.checkingToken = token;

    // Check keys in background, updating rows as each completes
    const checkedProviders: Set<string> = new Set<string>();
    await Promise.allSettled(toCheck.map(async (k: APIKey) => {
      const rowEl: HTMLTableRowElement | undefined = rowMap.get(k.id);
      if (rowEl) {
        const statusCell: HTMLElement | null = rowEl.querySelector<HTMLElement>('td.akc-status-cell');
        if (statusCell) {
          statusCell.empty();
          statusCell.createSpan({ text: '...', cls: 'akc-status akc-checking' });
        }
      }
      const r: CheckResult = await this.checkKeyWithTimeout(k);
      this.plugin.cache.set(k.id, r);
      checkedProviders.add(k.provider);
      // Update the specific row
      if (rowEl && token === this.renderToken) {
        this.updateRow(rowEl, r);
      }
    }));

    // After all checks — re-sort and re-render everything
    if (token !== this.renderToken) return;
    this.checkingToken = 0;
    for (const p of checkedProviders) this.plugin.lastCheck.set(p, Date.now());
    const finalResults: CheckResult[] = keys.map((k: APIKey) => this.plugin.cache.get(k.id) ?? { id: k.id, provider: k.provider, status: 'Error', details: '' });
    const finalItems = this.buildItems(finalResults, checkedProviders);
    const finalGroups = this.groupByProvider(finalItems);
    const finalStats = this.computeStats(finalItems);

    this.fitObserver.disconnect();
    container.empty();
    this.renderHeader(container);
    this.renderStats(container, finalStats);
    const finalRowMap: Map<string, HTMLTableRowElement> = this.renderGrid(container, finalGroups);

    this.retryFailed(keys, token, finalRowMap, container);
  }

  /** Re-checks keys that failed for a temporary reason in the background and redraws once one succeeds. */
  private retryFailed(keys: APIKey[], token: number, rowMap: Map<string, HTMLTableRowElement>, container: HTMLElement): void {
    for (const k of keys) {
      const r: CheckResult | undefined = this.plugin.cache.get(k.id);
      if (!r || !isTemporary(r)) continue;
      void this.retryKeyUntilResult(k, token, rowMap.get(k.id), r).then((newResult) => {
        if (newResult && token === this.renderToken) void this.render(container);
      });
    }
  }

  /** Renders the header with title and action buttons. */
  private renderHeader(container: HTMLElement): void {
    const header: HTMLElement = container.createDiv({ cls: 'akc-header' });
    header.createEl('h2', { text: 'AI API key checker' });
    const buttons: HTMLElement = header.createDiv({ cls: 'akc-buttons' });

    new ButtonComponent(buttons).setButtonText('Add key').setCta()
      .onClick(() => new AddKeyModal(this.app, this.plugin, (added: APIKey[]) => { void this.render(container, false, added); }).open());
    new ButtonComponent(buttons).setButtonText('Refresh')
      .onClick(() => { void this.render(container, true); });
  }

  /**
   * Checks a single key with a timeout.
   * Returns an error result if the check takes longer than timeoutMs.
   */
  private async checkKeyWithTimeout(k: APIKey, timeoutMs: number = checkTimeoutFor(k)): Promise<CheckResult> {
    return Promise.race([
      checkKey(k.provider, k.key, k.consoleToken, k.consoleUserId),
      new Promise<CheckResult>((resolve) => {
        window.setTimeout(() => resolve(checkError(k.id, k.provider, 'Timeout')), timeoutMs);
      }),
    ]);
  }

  /**
   * Retries a key in the background until it gets a definitive result (OK, Invalid, No balance).
   * Uses exponential backoff: 5s, 10s, 20s, 40s... up to maxRetries attempts.
   */
  private async retryKeyUntilResult(
    k: APIKey, token: number, rowEl: HTMLTableRowElement | undefined, last: CheckResult,
    maxRetries: number = 5
  ): Promise<CheckResult | null> {
    let delay = 5000;
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      if (token !== this.renderToken) return null;
      // Respect Retry-After, but do not keep a timer for a reset that is far away.
      const untilReset: number = last.resetAt ? new Date(last.resetAt).getTime() - Date.now() : 0;
      if (untilReset > 600_000) return null;
      await new Promise((r) => window.setTimeout(r, Math.max(delay, untilReset || 0)));
      if (token !== this.renderToken) return null;
      if (rowEl && token === this.renderToken) {
        const statusCell = rowEl.querySelector<HTMLElement>('td.akc-status-cell');
        if (statusCell) {
          statusCell.empty();
          statusCell.createSpan({ text: '...', cls: 'akc-status akc-checking' });
        }
      }
      const r = await this.checkKeyWithTimeout(k);
      if (!isTemporary(r)) {
        this.plugin.cache.set(k.id, r);
        return r;
      }
      last = r;
      // Attempt failed: restore the error status instead of leaving the spinner,
      // so the row does not look like it is stuck loading between retries.
      if (rowEl && token === this.renderToken) this.updateRow(rowEl, r);
      delay = Math.min(delay * 2, 60000);
    }
    return null;
  }

  /** Builds sorted items array and updates provider timestamps. */
  private buildItems(results: CheckResult[], checkedProviders: Set<string>): Array<{ key: APIKey; result: CheckResult }> {
    const items: Array<{ key: APIKey; result: CheckResult }> = this.plugin.settings.keys.map((k: APIKey, i: number) => ({ key: k, result: results[i] }));
    items.sort((a, b) => (STATUS_ORDER[a.result.status] ?? 9) - (STATUS_ORDER[b.result.status] ?? 9));
    const now: number = Date.now();
    for (const p of checkedProviders) this.plugin.lastCheck.set(p, now);
    return items;
  }

  /** Groups items by provider; rows keep insertion order (oldest first, newly added keys at the very end), independent of check status, so nothing jumps after checks complete. */
  private groupByProvider(items: Array<{ key: APIKey; result: CheckResult }>): [string, Array<{ key: APIKey; result: CheckResult }>][] {
    const groups: Map<string, Array<{ key: APIKey; result: CheckResult }>> = new Map();
    for (const item of items) {
      const g: Array<{ key: APIKey; result: CheckResult }> = groups.get(item.key.provider) || [];
      g.push(item);
      groups.set(item.key.provider, g);
    }
    // Index in settings.keys = insertion order; higher index = newer key.
    const addedOrder: Map<string, number> = new Map();
    this.plugin.settings.keys.forEach((k: APIKey, i: number) => addedOrder.set(k.id, i));
    const order = (id: string): number => addedOrder.get(id) ?? 0;
    // Rows: strictly insertion order (oldest first, new keys appended at the end), independent of status/reset results.
    for (const g of groups.values()) {
      g.sort((a, b) => order(a.key.id) - order(b.key.id));
    }
    const oldestIn = (entries: Array<{ key: APIKey; result: CheckResult }>): number =>
      entries.reduce((min: number, e: { key: APIKey; result: CheckResult }) => Math.min(min, order(e.key.id)), Infinity);
    const sorted: [string, Array<{ key: APIKey; result: CheckResult }>][] = [...groups.entries()].sort((a, b) => {
      const oldestDiff: number = oldestIn(a[1]) - oldestIn(b[1]);
      if (oldestDiff !== 0) return oldestDiff;
      return b[1].length - a[1].length;
    });
    // Apply the user's saved drag order; providers not in it keep the default order (stable sort).
    const savedOrder: string[] = this.plugin.settings.providerOrder ?? [];
    if (savedOrder.length > 0) {
      const rank = (provider: string): number => {
        const idx: number = savedOrder.indexOf(provider);
        return idx < 0 ? savedOrder.length : idx;
      };
      sorted.sort((a, b) => rank(a[0]) - rank(b[0]));
    }
    return sorted;
  }

  /** Computes aggregate statistics from check results. */
  private computeStats(items: Array<{ key: APIKey; result: CheckResult }>): { total: number; valid: number; limit: number; invalid: number; error: number } {
    return {
      total: items.length,
      valid: items.filter((i) => i.result.status === 'Valid').length,
      limit: items.filter((i) => i.result.status === 'No balance').length,
      invalid: items.filter((i) => i.result.status === 'Invalid').length,
      error: items.filter((i) => i.result.status === 'Error' && i.result.details !== PENDING).length,
    };
  }

  /** Renders the stats bar (OK | LIMIT | INVALID | ERROR). */
  private renderStats(container: HTMLElement, stats: { total: number; valid: number; limit: number; invalid: number; error: number }): void {
    const el: HTMLElement = container.createDiv({ cls: 'akc-stats' });
    const items: Array<{ text: string; cls: string }> = [];
    if (stats.valid > 0) items.push({ text: stats.valid + ' OK', cls: 'akc-status--valid' });
    if (stats.limit > 0) items.push({ text: stats.limit + ' LIMIT', cls: 'akc-status--limit' });
    if (stats.invalid > 0) items.push({ text: stats.invalid + ' INVALID', cls: 'akc-status--invalid' });
    if (stats.error > 0) items.push({ text: stats.error + ' ERROR', cls: 'akc-status--error' });
    items.forEach((item: { text: string; cls: string }, i: number) => {
      if (i > 0) el.createSpan({ text: ' | ', cls: 'akc-stats-sep' });
      el.createSpan({ text: item.text, cls: 'akc-stats-item ' + item.cls });
    });
    el.createSpan({ text: ' (' + stats.total + ' total)', cls: 'akc-stats-total' });
  }

  /** Renders the grid of provider sections. Returns map of key ID → row element. */
  private renderGrid(container: HTMLElement, sortedGroups: Array<[string, Array<{ key: APIKey; result: CheckResult }>]>): Map<string, HTMLTableRowElement> {
    const grid: HTMLElement = container.createDiv({ cls: 'akc-grid' });
    const rowMap: Map<string, HTMLTableRowElement> = new Map();
    for (const [provider, entries] of sortedGroups) {
      this.renderSection(grid, provider, entries, container, rowMap);
    }
    this.enableSectionDrag(grid);
    return rowMap;
  }

  /** Enables drag-and-drop reordering of provider sections and persists the new order. */
  private enableSectionDrag(grid: HTMLElement): void {
    const sections: HTMLElement[] = Array.from(grid.querySelectorAll<HTMLElement>('.akc-section'));
    if (sections.length < 2) return;
    let dragged: HTMLElement | null = null;
    for (const section of sections) {
      const header: HTMLElement | null = section.querySelector<HTMLElement>('.akc-section-header');
      if (!header) continue;
      header.draggable = true;
      header.addClass('akc-draggable');
      header.addEventListener('dragstart', (e: DragEvent) => {
        dragged = section;
        section.addClass('akc-dragging');
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', section.querySelector('.akc-section-title')?.textContent ?? '');
        }
      });
      header.addEventListener('dragend', () => {
        section.removeClass('akc-dragging');
        dragged = null;
        // `drop` does not fire when the pointer ends over the moved section itself.
        this.saveProviderOrder(grid);
      });
      section.addEventListener('dragover', (e: DragEvent) => {
        if (!dragged || dragged === section) return;
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
        const rect: DOMRect = section.getBoundingClientRect();
        const after: boolean = e.clientY > rect.top + rect.height / 2;
        grid.insertBefore(dragged, after ? section.nextElementSibling : section);
      });
      section.addEventListener('drop', (e: DragEvent) => { if (dragged) e.preventDefault(); });
      const arrow: HTMLElement | null = header.querySelector<HTMLElement>('.akc-arrow');
      arrow?.addEventListener('keydown', (e: KeyboardEvent) => {
        if (!e.altKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
        e.preventDefault();
        const sibling: Element | null = e.key === 'ArrowUp' ? section.previousElementSibling : section.nextElementSibling;
        if (!sibling) return;
        grid.insertBefore(section, e.key === 'ArrowUp' ? sibling : sibling.nextElementSibling);
        this.saveProviderOrder(grid);
        arrow.focus();
      });
    }
  }

  /** Persists the current DOM order of provider sections to settings. */
  private saveProviderOrder(grid: HTMLElement): void {
    const order: string[] = Array.from(grid.querySelectorAll<HTMLElement>('.akc-section'))
      .map((s) => s.dataset.provider ?? '')
      .filter((t) => t.length > 0);
    const current: string[] = this.plugin.settings.providerOrder ?? [];
    if (order.length === current.length && order.every((p, i) => p === current[i])) return;
    this.plugin.settings.providerOrder = order;
    void this.plugin.saveSettings();
  }

  /**
   * Renders a single provider section with header, key table, collapse/expand, and copy-to-clipboard.
   */
  private renderSection(grid: HTMLElement, provider: string, entries: Array<{ key: APIKey; result: CheckResult }>, container: HTMLElement, rowMap: Map<string, HTMLTableRowElement>): void {
    const section: HTMLElement = grid.createDiv({ cls: 'akc-section', attr: { 'data-provider': provider } });
    const validCount: number = entries.filter((e) => e.result.status === 'Valid').length;

    const header: HTMLElement = section.createDiv({ cls: 'akc-section-header' });
    const arrow: HTMLElement = header.createSpan({
      text: '▶',
      cls: 'akc-arrow',
      attr: { role: 'button', tabindex: '0', 'aria-label': provider + ' keys', 'aria-keyshortcuts': 'Alt+ArrowUp Alt+ArrowDown' },
    });

    const faviconUrl: string | undefined = FAVICONS[provider] ?? compatIcon(provider);
    const iconOn: string | undefined = COMPAT_PROVIDERS[provider]?.iconOn;
    if (faviconUrl) header.createEl('img', { cls: 'akc-favicon' + (iconOn ? ' akc-favicon--on-' + iconOn : ''), attr: { src: faviconUrl, alt: provider, width: '16', height: '16' } });
    const plan: string | undefined = entries.map((e) => e.result.plan).find((pr) => !!pr);
    header.createSpan({ text: plan ? provider + ' ' + plan : provider, cls: 'akc-section-title' });
    header.createSpan({ text: validCount + '/' + entries.length + ' valid', cls: 'akc-section-count' });

    const lastCheckTime: number | undefined = this.plugin.lastCheck.get(provider);
    if (lastCheckTime) header.createSpan({ text: formatTime(new Date(lastCheckTime)), cls: 'akc-last-check' });

    new ButtonComponent(header).setIcon('refresh-cw').setTooltip('Re-check all ' + provider + ' keys')
      .onClick(async (e: MouseEvent) => {
        e.stopPropagation();
        // Clear cache for this provider's keys
        for (const { key: k } of entries) this.plugin.cache.delete(k.id);
        await this.recheckProvider(provider, entries, container);
      });

    const showUsed: boolean = entries.some((e) => typeof e.result.used === 'number');
    // A column where every key is unlimited says nothing, so Quota and Expires need at least one real value.
    const showQuota: boolean = entries.some((e) => typeof e.result.quota === 'number');
    // Claude Code Plan has no key and no separate status column: the plan badge plus each
    // window's usage and reset are the whole row, so it renders as a single column.
    const isPlan: boolean = provider === 'Claude Code Plan';
    if (isPlan) section.classList.add('akc-section--plan');
    const showReset: boolean = !isPlan && (RESET_PROVIDERS.has(provider) || entries.some((e) => !!e.result.resetAt));
    const showBalance: boolean = provider === 'OpenRouter' || entries.some((e) => typeof e.result.balance === 'number');
    const showExpires: boolean = entries.some((e) => typeof e.result.expiresAt === 'number');
    const table: HTMLTableElement = section.createEl('table', { cls: 'akc-table' });
    this.fitObserver.observe(section);
    this.fitObserver.observe(table);
    // The plan row carries its own labels (plan name + window names), so it needs no header row.
    if (!isPlan) {
      const thead: HTMLTableSectionElement = table.createEl('thead');
      thead.createEl('th', { text: 'Key' });
      thead.createEl('th', { text: 'Status' });
      if (showReset) thead.createEl('th', { text: 'Reset' });
      if (showBalance) thead.createEl('th', { text: 'Balance' });
      if (showUsed) thead.createEl('th', { text: 'Used' });
      if (showQuota) thead.createEl('th', { text: 'Quota' });
      if (showExpires) thead.createEl('th', { text: 'Expires' });
      thead.createEl('th', { text: '' });
    }
    const tbody: HTMLTableSectionElement = table.createEl('tbody');

    for (let i: number = 0; i < entries.length; i++) {
      const { key: k, result }: { key: APIKey; result: CheckResult } = entries[i];
      const row: HTMLTableRowElement = tbody.createEl('tr');
      rowMap.set(k.id, row);
      const masked: string = maskKey(k.key);
      if (!isPlan) row.createEl('td', { cls: 'akc-key', attr: { title: k.key } }).createSpan({ text: masked, attr: { role: 'button', tabindex: '0' } });

      const statusCell: HTMLElement = row.createEl('td', { cls: 'akc-status-cell' });
      this.renderStatusCell(statusCell, result);

      if (showReset) {
        const resetCell: HTMLElement = row.createEl('td');
        if (result.resetAt) {
          const resetText: string = formatResetAt(result.resetAt);
          if (resetText) resetCell.createSpan({ text: resetText, cls: 'akc-reset' });
        }
      }

      if (showBalance) {
        const balanceCell: HTMLElement = row.createEl('td');
        if (typeof result.balance === 'number') balanceCell.createSpan({ text: '$' + result.balance.toFixed(4), cls: 'akc-balance' });
      }

      if (showUsed) {
        const usedCell: HTMLElement = row.createEl('td');
        if (typeof result.used === 'number') usedCell.createSpan({ text: '$' + result.used.toFixed(2), cls: 'akc-used' });
      }

      if (showQuota) {
        const quotaCell: HTMLElement = row.createEl('td');
        if (result.quota === null) quotaCell.createSpan({ text: '∞', cls: 'akc-quota', attr: { 'aria-label': 'No spending limit' } });
        else if (typeof result.quota === 'number') quotaCell.createSpan({ text: '$' + result.quota.toFixed(2), cls: 'akc-quota' });
      }

      if (showExpires) {
        const expiresCell: HTMLElement = row.createEl('td');
        if (result.expiresAt === null) expiresCell.createSpan({ text: '∞', cls: 'akc-expires', attr: { 'aria-label': 'No expiration' } });
        else if (typeof result.expiresAt === 'number') expiresCell.createSpan({ text: formatExpiry(result.expiresAt), cls: 'akc-expires' });
      }

      // Folded rows have no header above them, so each value carries its own label.
      const heads: HTMLElement[] = Array.from(table.querySelectorAll('th'));
      Array.from(row.children).forEach((cell, c) => cell.setAttribute('data-label', heads[c]?.textContent ?? ''));

      const actions: HTMLElement = row.createEl('td', { cls: 'akc-actions' });
      new ButtonComponent(actions).setIcon('refresh-cw').setTooltip('Re-check')
        .onClick(async () => {
          this.plugin.cache.delete(k.id);
          const statusCell = row.querySelector<HTMLElement>('td.akc-status-cell');
          if (statusCell) { statusCell.empty(); statusCell.createSpan({ text: '...', cls: 'akc-status akc-checking' }); }
          const r = await this.checkKeyWithTimeout(k);
          this.plugin.cache.set(k.id, r);
          this.plugin.lastCheck.set(k.provider, Date.now());
          // The columns depend on the result, so redraw, unless a running check is about to do that anyway.
          if (this.checkingToken === this.renderToken) this.updateRow(row, r);
          else void this.render(container);
        });
      const deleteBtn = new ButtonComponent(actions).setIcon('trash').setTooltip('Delete');
      deleteBtn.buttonEl.addClass('mod-warning');
      deleteBtn.onClick(async () => { this.plugin.settings.keys = this.plugin.settings.keys.filter((x: APIKey) => x.id !== k.id); await this.plugin.saveSettings(); void this.render(container); });
    }

    // Collapse/expand: hide entries beyond the first 3
    const hidden: Array<{ key: APIKey; result: CheckResult }> = entries.slice(3);
    if (hidden.length > 0) {
      const apply = (): void => {
        const open: boolean = this.expanded.has(provider);
        arrow.textContent = open ? '▼' : '▶';
        arrow.setAttribute('aria-expanded', String(open));
        for (const row of Array.from(tbody.children).slice(3)) row.toggleClass('akc-hidden', !open);
      };
      const toggle = (): void => {
        if (!this.expanded.delete(provider)) this.expanded.add(provider);
        apply();
      };
      header.addEventListener('click', toggle);
      arrow.addEventListener('keydown', (e: KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
      });
      apply();
      header.addClass('akc-clickable');
    } else {
      arrow.textContent = '▼';
    }

    // Click to copy key to clipboard
    for (let i: number = 0; i < entries.length && !isPlan; i++) {
      const k: APIKey = entries[i].key;
      const row: HTMLElement | undefined = tbody.children[i] as HTMLElement | undefined;
      const keyCell: HTMLElement | null | undefined = row?.querySelector<HTMLElement>('.akc-key > span');
      if (keyCell) {
        const copy = (): void => {
          void (async () => {
            const ok: boolean = await copyToClipboard(k.key, keyCell.win);
            if (!ok) { new Notice('Failed to copy'); return; }
            keyCell.textContent = 'Copied!';
            window.setTimeout(() => { keyCell.textContent = maskKey(k.key); }, 1000);
          })();
        };
        keyCell.addEventListener('click', copy);
        keyCell.addEventListener('keydown', (e: KeyboardEvent) => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); copy(); }
        });
      }
    }
  }

  /** Updates a single row's status cell after a check completes. */
  private updateRow(row: HTMLTableRowElement, result: CheckResult): void {
    const statusCell: HTMLElement | null = row.querySelector<HTMLElement>('td.akc-status-cell');
    if (!statusCell) return;
    this.renderStatusCell(statusCell, result);
  }

  /**
   * Renders the status cell: the plain label/details for most providers, or a
   * dedicated limits block (plan + one line per window with percent and reset)
   * when the result carries per-window limits (Claude Code).
   */
  private renderStatusCell(cell: HTMLElement, result: CheckResult): void {
    cell.empty();
    const statusCls: string = STATUS_CLASS[result.status] || 'akc-status--invalid';
    const label: string = result.display || STATUS_LABELS[result.status] || result.status;

    if (result.windows && result.windows.length > 0) {
      if (!result.plan) {
        const head: HTMLElement = cell.createDiv({ cls: 'akc-cc-head' });
        head.createSpan({ text: label, cls: 'akc-status ' + statusCls });
      }
      const list: HTMLElement = cell.createDiv({ cls: 'akc-limits' });
      for (const w of result.windows) {
        const line: HTMLElement = list.createDiv({ cls: 'akc-limit' });
        line.createSpan({ text: w.label, cls: 'akc-limit-label' });
        const warn: boolean = w.severity === 'critical' || w.percent >= 100;
        line.createSpan({ text: w.percent + '%', cls: 'akc-limit-pct' + (warn ? ' is-warn' : '') });
        if (w.resetsAt) {
          const resetText: string = formatResetAt(w.resetsAt);
          if (resetText) line.createSpan({ text: '↻ ' + resetText, cls: 'akc-limit-reset' });
        }
      }
      return;
    }

    const hasDetails: boolean = !result.display && !!(result.details && !['OK', 'Invalid key', 'Network error'].includes(result.details));
    cell.createSpan({ text: label, cls: 'akc-status ' + statusCls });
    if (hasDetails) cell.createSpan({ text: ' — ' + result.details, cls: 'akc-details ' + statusCls });
  }

  /** Re-checks all keys for a single provider and updates timestamp. */
  private async recheckProvider(provider: string, entries: Array<{ key: APIKey; result: CheckResult }>, container: HTMLElement): Promise<void> {
    await Promise.allSettled(entries.map(async ({ key: k }) => {
      this.plugin.cache.delete(k.id);
      const r = await this.checkKeyWithTimeout(k);
      this.plugin.cache.set(k.id, r);
    }));
    this.plugin.lastCheck.set(provider, Date.now());
    void this.render(container);
  }
}

// ============================================================
// Add Key Modal
// ============================================================

/** Encodes bytes as base64url (no padding) for PKCE values. */
function base64UrlEncode(bytes: Uint8Array): string {
  let binary: string = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Creates a PKCE verifier/challenge and OAuth state for Claude Code browser sign-in. */
async function createClaudePkce(): Promise<{ verifier: string; challenge: string; state: string }> {
  const verifierBytes: Uint8Array = new Uint8Array(32);
  crypto.getRandomValues(verifierBytes);
  const stateBytes: Uint8Array = new Uint8Array(16);
  crypto.getRandomValues(stateBytes);
  const verifier: string = base64UrlEncode(verifierBytes);
  const digest: ArrayBuffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return { verifier, challenge: base64UrlEncode(new Uint8Array(digest)), state: base64UrlEncode(stateBytes) };
}

/** Modal dialog for adding a new API key: provider picker with favicons, key input, and an optional console token. */
class AddKeyModal extends Modal {
  /** Reference to the parent plugin */
  plugin: APIKeyCheckerPlugin;
  /** Callback invoked with newly added keys */
  onAdd: (added: APIKey[]) => void;
  /** Currently selected provider */
  provider: string = PROVIDERS_BY_NAME[0];
  /** Claude Code PKCE verifier from the last browser authorization attempt */
  private claudeVerifier: string | undefined;
  /** Claude Code OAuth state from the last browser authorization attempt */
  private claudeState: string | undefined;
  /** OAuth access token obtained through the browser flow (Claude Code Plan) */
  private claudeToken: string | undefined;

  constructor(app: App, plugin: APIKeyCheckerPlugin, onAdd: (added: APIKey[]) => void) {
    super(app);
    this.plugin = plugin;
    this.onAdd = onAdd;
  }

  /** Renders the modal: provider picker, one or more key input rows, and action buttons. */
  onOpen(): void {
    const { contentEl } = this;
    this.setTitle('Add API keys');

    contentEl.createDiv({ text: 'Provider', cls: 'akc-field-label' });
    const picker: HTMLSelectElement = contentEl.createEl('select', { cls: 'dropdown akc-provider-select' });
    const rowsEl: HTMLElement = contentEl.createDiv({ cls: 'akc-key-rows' });
    interface KeyRowRefs {
      wrap: HTMLElement;
      key: HTMLInputElement;
      consoleWrap: HTMLElement;
      token: HTMLInputElement;
      userId: HTMLInputElement;
    }
    const rows: KeyRowRefs[] = [];
    /** Declared early because updateProviderUi() runs before the action buttons exist. */
    let plusBtn: ButtonComponent | undefined;

    const claudeAuth: HTMLElement = contentEl.createDiv({ cls: 'akc-claude-auth' });
    const claudeAuthBtn = new ButtonComponent(claudeAuth).setButtonText('Authorize in browser');
    const claudeCodeInput: HTMLInputElement = claudeAuth.createEl('input', {
      cls: 'akc-key-input',
      attr: { type: 'text', spellcheck: 'false', autocomplete: 'off', placeholder: 'Paste code#state from browser' },
    });
    const claudeFinishBtn = new ButtonComponent(claudeAuth).setButtonText('Finish authorization');
    claudeAuth.hide();

    const updateProviderUi = (): void => {
      const isAgentRouter: boolean = this.provider === 'AgentRouter';
      // Claude Code Plan has no key at all: it uses the local Claude Code login (or the browser flow).
      const isClaudePlan: boolean = this.provider === 'Claude Code Plan';
      claudeAuth.toggle(isClaudePlan);
      if (plusBtn) plusBtn.buttonEl.toggle(!isClaudePlan);
      for (const r of rows) {
        r.wrap.toggle(!isClaudePlan);
        r.key.placeholder = 'Paste ' + this.provider + ' API key';
        r.consoleWrap.toggle(isAgentRouter);
      }
    };

    const submit = (): void => { void this.addKeys(rows); };

    const onEnter = (e: KeyboardEvent): void => {
      if (e.key === 'Enter') { e.preventDefault(); submit(); }
    };

    const addRow = (): void => {
      const rowEl: HTMLElement = rowsEl.createDiv({ cls: 'akc-key-row' });
      const keyInput: HTMLInputElement = rowEl.createEl('input', {
        cls: 'akc-key-input',
        attr: { type: 'text', spellcheck: 'false', autocomplete: 'off' },
      });
      const consoleWrap: HTMLElement = rowEl.createDiv({ cls: 'akc-console-fields' });
      const tokenInput: HTMLInputElement = consoleWrap.createEl('input', {
        cls: 'akc-key-input',
        attr: { type: 'text', spellcheck: 'false', autocomplete: 'off', placeholder: 'Console access token (optional)' },
      });
      const userIdInput: HTMLInputElement = consoleWrap.createEl('input', {
        cls: 'akc-key-input',
        attr: { type: 'text', spellcheck: 'false', autocomplete: 'off', placeholder: 'Console user ID (required with a token)' },
      });
      rows.push({ wrap: rowEl, key: keyInput, consoleWrap, token: tokenInput, userId: userIdInput });
      keyInput.addEventListener('keydown', onEnter);
      // A pasted list becomes one row per key; a single-line input would glue the lines together.
      keyInput.addEventListener('paste', (e: ClipboardEvent) => {
        const lines: string[] = (e.clipboardData?.getData('text/plain') ?? '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        if (lines.length < 2) return;
        e.preventDefault();
        keyInput.value = lines[0];
        for (const line of lines.slice(1)) { addRow(); rows[rows.length - 1].key.value = line; }
      });
      tokenInput.addEventListener('keydown', onEnter);
      userIdInput.addEventListener('keydown', onEnter);
      updateProviderUi();
      keyInput.focus();
    };

    const selectProvider = (name: string): void => {
      this.provider = name;
      picker.value = name;
      updateProviderUi();
    };

    for (const p of PROVIDERS_BY_NAME) {
      picker.createEl('option', { text: p, attr: { value: p } });
    }
    picker.addEventListener('change', () => selectProvider(picker.value));

    claudeAuthBtn.onClick(async () => {
      const pkce = await createClaudePkce();
      this.claudeVerifier = pkce.verifier;
      this.claudeState = pkce.state;
      const url: string = claudeCodeAuthUrl(pkce.state, pkce.challenge);
      const opened: Window | null = window.open(url, '_blank');
      if (!opened) {
        try { await navigator.clipboard.writeText(url); } catch { /* ignore */ }
        new Notice('Open the Claude authorization URL from your clipboard');
      }
      new Notice('Finish sign-in in the browser, then paste the code#state it shows');
      claudeCodeInput.focus();
    });

    claudeFinishBtn.onClick(async () => {
      if (!this.claudeVerifier) { new Notice('Start the browser sign-in first'); return; }
      const code: string = claudeCodeInput.value.trim();
      if (!code) { new Notice('Paste the code#state shown in the browser'); return; }
      const exchanged = await exchangeClaudeCodeCode(code, this.claudeVerifier, this.claudeState);
      if (!exchanged.token) { new Notice('Authorization failed: ' + (exchanged.error ?? 'unknown')); return; }
      this.claudeToken = exchanged.token;
      await this.addKeys(rows);
    });

    addRow();
    selectProvider(this.provider);

    const actions: HTMLElement = contentEl.createDiv({ cls: 'akc-modal-actions' });
    plusBtn = new ButtonComponent(actions).setButtonText('+').setTooltip('Add another key');
    plusBtn.buttonEl.addClass('akc-add-row-btn');
    plusBtn.onClick(() => addRow());
    new ButtonComponent(actions).setButtonText('Cancel').onClick(() => this.close());
    new ButtonComponent(actions).setButtonText('Add').setCta().onClick(submit);
  }

  /**
   * Adds every non-empty key row for the selected provider and closes the modal.
   * If a key already exists, only its console token/user id are updated and the key is re-checked.
   */
  private async addKeys(rows: Array<{ key: HTMLInputElement; token: HTMLInputElement; userId: HTMLInputElement }>): Promise<void> {
    const added: APIKey[] = [];
    // Browser sign-in tokens expire: a new one replaces the rejected ones instead of piling up next to them.
    if (this.provider === 'Claude Code Plan' && this.claudeToken) {
      this.plugin.settings.keys = this.plugin.settings.keys.filter((k: APIKey) =>
        k.provider !== this.provider || this.plugin.cache.get(k.id)?.status !== 'Invalid');
    }
    for (const r of rows) {
      const isClaudePlan: boolean = this.provider === 'Claude Code Plan';
      const rawKey: string = r.key.value.trim();
      if (!rawKey && !isClaudePlan) continue;
      // The Plan provider has no key field: use the browser token when authorized, else the local login.
      const key: string = isClaudePlan ? (this.claudeToken ?? '__claude_code__') : rawKey;
      const consoleToken: string | undefined = this.provider === 'AgentRouter' ? (r.token.value.trim() || undefined) : undefined;
      const consoleUserId: string | undefined = this.provider === 'AgentRouter' ? (r.userId.value.trim() || undefined) : undefined;
      const id: string = this.provider + ':' + key;
      const existing: APIKey | undefined = this.plugin.settings.keys.find((k: APIKey) => k.id === id);
      let entry: APIKey;
      if (existing) {
        if (consoleToken) existing.consoleToken = consoleToken;
        if (consoleUserId) existing.consoleUserId = consoleUserId;
        entry = existing;
      } else {
        entry = { id, provider: this.provider, key, consoleToken, consoleUserId };
        this.plugin.settings.keys.push(entry);
      }
      added.push(entry);
    }
    if (added.length === 0) return;
    await this.plugin.saveSettings();
    this.close();
    this.onAdd(added);
  }

  /** Cleans up modal content on close. */
  onClose(): void { this.contentEl.empty(); }
}
