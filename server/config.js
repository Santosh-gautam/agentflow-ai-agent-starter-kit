import dotenv from 'dotenv';

dotenv.config();

const parseOrigins = (raw) => {
  if (!raw || !raw.trim()) {
    return ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:4173', 'http://127.0.0.1:4173'];
  }
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
};

const parsePositiveInt = (raw, fallback) => {
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

export const PROVIDER_CATALOG = [
  {
    id: 'gemini',
    name: 'Gemini',
    vendor: 'Google AI',
    icon: '✨',
    keyPlaceholder: 'AIzaSy...',
    docsUrl: 'https://aistudio.google.com/app/apikey',
    envKey: 'GEMINI_API_KEY',
    defaultModel: 'gemini-3.8-flash',
    models: [
      { id: 'gemini-3.8-flash', label: 'gemini-3.8-flash (Recommended · Balanced & Tools)' },
      { id: 'gemini-3.7-flash', label: 'gemini-3.7-flash (High Precision Reasoning)' },
      { id: 'gemini-3.5-flash-lite', label: 'gemini-3.5-flash-lite (Ultra Low Latency)' },
      { id: 'gemini-flash-latest', label: 'gemini-flash-latest (Auto-updating Stable)' },
    ],
  },
  {
    id: 'claude',
    name: 'Claude',
    vendor: 'Anthropic',
    icon: '🟠',
    keyPlaceholder: 'sk-ant-api03-...',
    docsUrl: 'https://console.anthropic.com/settings/keys',
    envKey: 'ANTHROPIC_API_KEY',
    defaultModel: 'claude-sonnet-5-6',
    models: [
      { id: 'claude-sonnet-5-6', label: 'claude-sonnet-5-6 (Recommended · Fast & Smart)' },
      { id: 'claude-opus-5-6', label: 'claude-opus-5-6 (Flagship Agentic Coding)' },
      { id: 'claude-fable-5-2', label: 'claude-fable-5-2 (Deep Multi-Step Reasoning)' },
      { id: 'claude-haiku-5-5', label: 'claude-haiku-5-5 (Ultra Fast & Lightweight)' },
    ],
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    vendor: 'DeepSeek AI',
    icon: '🐋',
    keyPlaceholder: 'sk-...',
    docsUrl: 'https://platform.deepseek.com/api_keys',
    envKey: 'DEEPSEEK_API_KEY',
    defaultModel: 'deepseek-flash',
    baseUrl: 'https://api.deepseek.com/v1',
    models: [
      { id: 'deepseek-flash', label: 'deepseek-flash (Recommended · V4.1 Flash Multimodal)' },
      { id: 'deepseek-v4-pro', label: 'deepseek-v4-pro (Flagship Reasoning & Coding)' },
    ],
  },
  {
    id: 'openai',
    name: 'OpenAI',
    vendor: 'OpenAI',
    icon: '🟢',
    keyPlaceholder: 'sk-proj-...',
    docsUrl: 'https://platform.openai.com/api-keys',
    envKey: 'OPENAI_API_KEY',
    defaultModel: 'gpt-6.2-sol',
    baseUrl: 'https://api.openai.com/v1',
    models: [
      { id: 'gpt-6.2-sol', label: 'gpt-6.2-sol (Recommended · Balanced Workhorse)' },
      { id: 'gpt-6.3-astra', label: 'gpt-6.3-astra (Flagship Reasoning & Agentic)' },
      { id: 'gpt-6.1-terra', label: 'gpt-6.1-terra (Visual Reasoning & Data)' },
      { id: 'gpt-6-luna', label: 'gpt-6-luna (Fast & Cost-Effective)' },
    ],
  },
];

const PROVIDER_MAP = new Map(PROVIDER_CATALOG.map((p) => [p.id, p]));

export const DEFAULT_PROVIDER = 'gemini';
export const DEFAULT_MODEL = 'gemini-3.8-flash';
export const SUPPORTED_MODELS = PROVIDER_MAP.get('gemini').models.map((m) => m.id);

const GEMINI_LEGACY_ALIASES = new Map([
  ['gemini-3.5-flash', 'gemini-3.5-flash-lite'],
  ['gemini-2.5-flash', 'gemini-3.8-flash'],
  ['gemini-2.0-flash', 'gemini-3.8-flash'],
  ['gemini-1.5-flash', 'gemini-3.8-flash'],
  ['gemini-1.5-pro', 'gemini-3.8-flash'],
]);

export const getProviderSpec = (providerId) => {
  if (typeof providerId !== 'string') return PROVIDER_MAP.get(DEFAULT_PROVIDER);
  return PROVIDER_MAP.get(providerId.trim().toLowerCase()) || null;
};

export const resolveProviderId = (providerId) => {
  if (typeof providerId !== 'string') return DEFAULT_PROVIDER;
  const normalized = providerId.trim().toLowerCase();
  return PROVIDER_MAP.has(normalized) ? normalized : DEFAULT_PROVIDER;
};

export const resolveModelName = (name, providerId = DEFAULT_PROVIDER) => {
  const spec = PROVIDER_MAP.get(resolveProviderId(providerId));
  if (typeof name !== 'string' || !name.trim()) return spec.defaultModel;
  const clean = name.trim();
  if (spec.id === 'gemini' && GEMINI_LEGACY_ALIASES.has(clean)) {
    return GEMINI_LEGACY_ALIASES.get(clean);
  }
  const allowed = spec.models.some((m) => m.id === clean);
  return allowed ? clean : spec.defaultModel;
};

export const listPublicProviders = () =>
  PROVIDER_CATALOG.map((p) => ({
    id: p.id,
    name: p.name,
    vendor: p.vendor,
    icon: p.icon,
    keyPlaceholder: p.keyPlaceholder,
    docsUrl: p.docsUrl,
    defaultModel: p.defaultModel,
    models: p.models,
    serverKeyConfigured: Boolean((process.env[p.envKey] || '').trim()),
  }));

export const getServerApiKey = (providerId) => {
  const spec = PROVIDER_MAP.get(resolveProviderId(providerId));
  return (process.env[spec.envKey] || '').trim();
};

export const config = {
  PORT: parsePositiveInt(process.env.PORT, 3001),
  CORS_ORIGINS: parseOrigins(process.env.CORS_ORIGINS),
  TRUST_PROXY: process.env.TRUST_PROXY === 'true' ? 1 : false,
  RATE_LIMIT_WINDOW_MS: parsePositiveInt(process.env.RATE_LIMIT_WINDOW_MS, 60_000),
  RATE_LIMIT_MAX_AGENT: parsePositiveInt(process.env.RATE_LIMIT_MAX_AGENT, 30),
  RATE_LIMIT_MAX_TOOLS: parsePositiveInt(process.env.RATE_LIMIT_MAX_TOOLS, 60),
  RATE_LIMIT_MAX_VERIFY: parsePositiveInt(process.env.RATE_LIMIT_MAX_VERIFY, 15),
  MAX_PROMPT_LENGTH: 2500,
  MAX_OUTPUT_TOKENS: parsePositiveInt(process.env.MAX_OUTPUT_TOKENS, 600),
  MAX_HISTORY_MESSAGES: 12,
  MAX_HISTORY_CONTENT_LENGTH: 4000,
  MAX_AGENT_STEPS: 5,
  FETCH_TIMEOUT_MS: parsePositiveInt(process.env.FETCH_TIMEOUT_MS, 8_000),
  LLM_API_TIMEOUT_MS: parsePositiveInt(
    process.env.LLM_API_TIMEOUT_MS || process.env.GEMINI_API_TIMEOUT_MS,
    25_000
  ),
};
