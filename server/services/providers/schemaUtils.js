/**
 * Converts Gemini-style uppercase JSON Schema types (OBJECT/STRING/NUMBER/ARRAY)
 * into standard lowercase JSON Schema expected by OpenAI, DeepSeek, and Anthropic Claude.
 */
export const normalizeJsonSchema = (schema) => {
  if (!schema || typeof schema !== 'object') return schema;
  if (Array.isArray(schema)) return schema.map(normalizeJsonSchema);

  const out = {};
  for (const [key, value] of Object.entries(schema)) {
    if (key === 'type' && typeof value === 'string') {
      out.type = value.toLowerCase();
    } else if (key === 'properties' && value && typeof value === 'object') {
      out.properties = {};
      for (const [propKey, propSchema] of Object.entries(value)) {
        out.properties[propKey] = normalizeJsonSchema(propSchema);
      }
    } else if (key === 'items' && value && typeof value === 'object') {
      out.items = normalizeJsonSchema(value);
    } else {
      out[key] = value;
    }
  }
  return out;
};

export const combineAbortSignals = (signal, timeoutMs) => {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  if (!signal) return timeoutSignal;
  if (typeof AbortSignal.any === 'function') {
    return AbortSignal.any([signal, timeoutSignal]);
  }
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  signal.addEventListener('abort', onAbort, { once: true });
  timeoutSignal.addEventListener('abort', onAbort, { once: true });
  return controller.signal;
};

export class ProviderApiError extends Error {
  constructor(message, { provider = 'llm', status = 500, code = 'PROVIDER_ERROR' } = {}) {
    super(message);
    this.name = 'ProviderApiError';
    this.provider = provider;
    this.status = status;
    this.code = code;
  }
}

export const classifyHttpError = (providerName, status, rawText = '') => {
  const lower = rawText.toLowerCase();
  if (
    status === 401 ||
    status === 403 ||
    lower.includes('invalid_api_key') ||
    lower.includes('incorrect api key') ||
    lower.includes('authentication_error')
  ) {
    return new ProviderApiError(`Invalid or unauthorized ${providerName} API key.`, {
      provider: providerName,
      status: 401,
      code: 'INVALID_KEY',
    });
  }
  if (status === 429 || lower.includes('rate_limit') || lower.includes('insufficient_quota')) {
    return new ProviderApiError(`${providerName} API rate limit or quota exceeded (429).`, {
      provider: providerName,
      status: 429,
      code: 'QUOTA_EXCEEDED',
    });
  }
  if (status === 503 || status === 529 || lower.includes('overloaded')) {
    return new ProviderApiError(`${providerName} API is temporarily overloaded (${status}).`, {
      provider: providerName,
      status: 503,
      code: 'SERVICE_UNAVAILABLE',
    });
  }
  if (status === 404) {
    return new ProviderApiError(`Requested ${providerName} model was not found.`, {
      provider: providerName,
      status: 404,
      code: 'MODEL_NOT_FOUND',
    });
  }
  let detail = '';
  try {
    const parsed = JSON.parse(rawText);
    detail = parsed?.error?.message || parsed?.message || '';
  } catch {
    detail = '';
  }
  return new ProviderApiError(detail || `${providerName} API request failed (HTTP ${status}).`, {
    provider: providerName,
    status,
    code: 'PROVIDER_ERROR',
  });
};
