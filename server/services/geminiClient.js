const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta';

/**
 * Custom error carrying HTTP status classification without leaking secrets.
 */
export class GeminiApiError extends Error {
  constructor(message, { status = 500, code = 'GEMINI_ERROR' } = {}) {
    super(message);
    this.name = 'GeminiApiError';
    this.status = status;
    this.code = code;
  }
}

const classifyError = (status, rawText = '') => {
  const lower = rawText.toLowerCase();
  if (status === 401 || status === 403 || lower.includes('api_key_invalid') || lower.includes('api key not valid')) {
    return new GeminiApiError('Invalid or unauthorized Gemini API key.', { status: 401, code: 'INVALID_KEY' });
  }
  if (status === 429 || lower.includes('quota') || lower.includes('resource_exhausted')) {
    return new GeminiApiError('Gemini API rate limit or quota exceeded (429).', { status: 429, code: 'QUOTA_EXCEEDED' });
  }
  if (status === 503 || lower.includes('overloaded') || lower.includes('high demand')) {
    return new GeminiApiError('Gemini API is temporarily overloaded (503).', { status: 503, code: 'SERVICE_UNAVAILABLE' });
  }
  if (status === 404) {
    return new GeminiApiError('Requested Gemini model was not found.', { status: 404, code: 'MODEL_NOT_FOUND' });
  }
  let detail = '';
  try {
    const parsed = JSON.parse(rawText);
    detail = parsed?.error?.message || '';
  } catch {
    detail = '';
  }
  return new GeminiApiError(detail || `Gemini API request failed (HTTP ${status}).`, { status, code: 'GEMINI_ERROR' });
};

const combineSignals = (signal, timeoutMs) => {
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

/**
 * Streams a single Gemini turn over SSE via native fetch.
 * Sends API key in the `x-goog-api-key` header (never in query params/URL logs).
 */
export async function* streamGeminiTurn({
  apiKey,
  model,
  contents,
  toolDeclarations,
  systemInstruction,
  maxTokens = 600,
  signal,
  timeoutMs = 25_000,
}) {
  const url = `${GEMINI_API_BASE}/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`;
  const body = {
    contents,
    generationConfig: {
      maxOutputTokens: maxTokens,
    },
  };

  if (Array.isArray(toolDeclarations) && toolDeclarations.length > 0) {
    body.tools = [{ functionDeclarations: toolDeclarations }];
  }
  if (systemInstruction) {
    body.systemInstruction = { parts: [{ text: systemInstruction }] };
  }

  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify(body),
      signal: combineSignals(signal, timeoutMs),
    });
  } catch (err) {
    if (err.name === 'AbortError' && signal?.aborted) {
      throw err;
    }
    throw new GeminiApiError('Unable to reach Gemini API (network timeout or connection error).', {
      status: 504,
      code: 'NETWORK_ERROR',
    });
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw classifyError(response.status, errText);
  }

  if (!response.body) {
    throw new GeminiApiError('Empty response stream from Gemini API.', { status: 502, code: 'EMPTY_STREAM' });
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split(/\r?\n\r?\n/);
      buffer = blocks.pop() || '';

      for (const block of blocks) {
        const dataLines = block
          .split(/\r?\n/)
          .filter((line) => line.startsWith('data:'))
          .map((line) => line.slice(5).trim());

        if (dataLines.length === 0) continue;
        const payloadStr = dataLines.join('\n');
        if (!payloadStr || payloadStr === '[DONE]') continue;

        let parsed;
        try {
          parsed = JSON.parse(payloadStr);
        } catch {
          continue;
        }

        const candidate = parsed?.candidates?.[0];
        const parts = candidate?.content?.parts || [];
        const textChunks = [];
        const functionCalls = [];

        for (const part of parts) {
          if (typeof part.text === 'string' && part.text.length > 0) {
            textChunks.push(part.text);
          }
          if (part.functionCall && typeof part.functionCall.name === 'string') {
            functionCalls.push(part.functionCall);
          }
        }

        yield {
          text: textChunks.join(''),
          functionCalls,
          modelParts: parts,
          finishReason: candidate?.finishReason || null,
        };
      }
    }
  } finally {
    reader.releaseLock();
  }
}

/**
 * Verifies a Gemini API key by querying the lightweight models metadata endpoint.
 */
export async function verifyGeminiApiKey(apiKey, model = 'gemini-3.8-flash') {
  const trimmedKey = String(apiKey || '').trim();
  if (!trimmedKey || trimmedKey.length < 20) {
    return { valid: false, message: 'API key looks too short or empty.' };
  }

  const url = `${GEMINI_API_BASE}/models/${encodeURIComponent(model)}`;
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: { 'x-goog-api-key': trimmedKey },
      signal: AbortSignal.timeout(8_000),
    });

    if (res.ok) {
      return { valid: true, model, message: `Verified successfully with ${model}.` };
    }

    const errText = await res.text().catch(() => '');
    const classified = classifyError(res.status, errText);
    return { valid: false, code: classified.code, message: classified.message };
  } catch {
    return {
      valid: false,
      code: 'NETWORK_ERROR',
      message: 'Could not reach Google Gemini API to verify key. Check your internet connection.',
    };
  }
}
