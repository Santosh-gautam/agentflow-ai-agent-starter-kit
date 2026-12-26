import {
  classifyHttpError,
  combineAbortSignals,
  normalizeJsonSchema,
  ProviderApiError,
} from './schemaUtils.js';

const toOpenAiTools = (toolDeclarations) =>
  (toolDeclarations || []).map((decl) => ({
    type: 'function',
    function: {
      name: decl.name,
      description: decl.description,
      parameters: normalizeJsonSchema(decl.parameters),
    },
  }));

/**
 * Streams a single Chat Completions turn for OpenAI-compatible APIs (OpenAI, DeepSeek).
 */
export async function* streamOpenAiCompatibleTurn({
  providerName,
  baseUrl,
  apiKey,
  model,
  messages,
  toolDeclarations,
  maxTokens = 600,
  signal,
  timeoutMs = 25_000,
}) {
  const url = `${baseUrl.replace(/\/$/, '')}/chat/completions`;
  const body = {
    model,
    messages,
    max_tokens: maxTokens,
    stream: true,
  };

  if (Array.isArray(toolDeclarations) && toolDeclarations.length > 0) {
    body.tools = toOpenAiTools(toolDeclarations);
    body.tool_choice = 'auto';
  }

  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
      signal: combineAbortSignals(signal, timeoutMs),
    });
  } catch (err) {
    if (err.name === 'AbortError' && signal?.aborted) throw err;
    throw new ProviderApiError(`Unable to reach ${providerName} API (network timeout or connection error).`, {
      provider: providerName,
      status: 504,
      code: 'NETWORK_ERROR',
    });
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw classifyHttpError(providerName, response.status, errText);
  }

  if (!response.body) {
    throw new ProviderApiError(`Empty response stream from ${providerName} API.`, {
      provider: providerName,
      status: 502,
      code: 'EMPTY_STREAM',
    });
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() || '';

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith('data:')) continue;
        const payloadStr = line.slice(5).trim();
        if (!payloadStr || payloadStr === '[DONE]') continue;

        let parsed;
        try {
          parsed = JSON.parse(payloadStr);
        } catch {
          continue;
        }

        const delta = parsed?.choices?.[0]?.delta;
        if (!delta) continue;

        yield {
          text: typeof delta.content === 'string' ? delta.content : '',
          toolCallDeltas: Array.isArray(delta.tool_calls) ? delta.tool_calls : [],
        };
      }
    }
  } finally {
    reader.releaseLock();
  }
}

export async function verifyOpenAiCompatibleKey({ providerName, baseUrl, apiKey, model }) {
  const trimmedKey = String(apiKey || '').trim();
  if (!trimmedKey || trimmedKey.length < 10) {
    return { valid: false, message: 'API key looks too short or empty.' };
  }

  const url = `${baseUrl.replace(/\/$/, '')}/models`;
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${trimmedKey}` },
      signal: AbortSignal.timeout(8_000),
    });

    if (res.ok) {
      return { valid: true, model, message: `Verified successfully with ${providerName} (${model}).` };
    }

    const errText = await res.text().catch(() => '');
    const classified = classifyHttpError(providerName, res.status, errText);
    return { valid: false, code: classified.code, message: classified.message };
  } catch {
    return {
      valid: false,
      code: 'NETWORK_ERROR',
      message: `Could not reach ${providerName} API to verify key. Check your internet connection.`,
    };
  }
}
