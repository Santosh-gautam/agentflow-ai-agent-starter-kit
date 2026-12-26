import {
  classifyHttpError,
  combineAbortSignals,
  normalizeJsonSchema,
  ProviderApiError,
} from './schemaUtils.js';

const ANTHROPIC_API_BASE = 'https://api.anthropic.com/v1';
const ANTHROPIC_VERSION = '2026-10-21';

const toClaudeTools = (toolDeclarations) =>
  (toolDeclarations || []).map((decl) => ({
    name: decl.name,
    description: decl.description,
    input_schema: normalizeJsonSchema(decl.parameters),
  }));

/**
 * Streams a single Anthropic Claude Messages API turn with tool_use assembly.
 */
export async function* streamClaudeTurn({
  apiKey,
  model,
  systemInstruction,
  messages,
  toolDeclarations,
  maxTokens = 600,
  signal,
  timeoutMs = 25_000,
}) {
  const body = {
    model,
    max_tokens: maxTokens,
    messages,
    stream: true,
  };

  if (systemInstruction) {
    body.system = systemInstruction;
  }
  if (Array.isArray(toolDeclarations) && toolDeclarations.length > 0) {
    body.tools = toClaudeTools(toolDeclarations);
  }

  let response;
  try {
    response = await fetch(`${ANTHROPIC_API_BASE}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': ANTHROPIC_VERSION,
      },
      body: JSON.stringify(body),
      signal: combineAbortSignals(signal, timeoutMs),
    });
  } catch (err) {
    if (err.name === 'AbortError' && signal?.aborted) throw err;
    throw new ProviderApiError('Unable to reach Anthropic Claude API (network timeout or connection error).', {
      provider: 'Claude',
      status: 504,
      code: 'NETWORK_ERROR',
    });
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw classifyHttpError('Claude', response.status, errText);
  }

  if (!response.body) {
    throw new ProviderApiError('Empty response stream from Anthropic Claude API.', {
      provider: 'Claude',
      status: 502,
      code: 'EMPTY_STREAM',
    });
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  const blockStates = new Map();

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split(/\r?\n\r?\n/);
      buffer = blocks.pop() || '';

      for (const block of blocks) {
        if (!block.trim()) continue;
        const lines = block.split(/\r?\n/);
        let eventType = '';
        const dataLines = [];

        for (const line of lines) {
          if (line.startsWith('event:')) eventType = line.slice(6).trim();
          else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim());
        }

        if (dataLines.length === 0) continue;
        let parsed;
        try {
          parsed = JSON.parse(dataLines.join('\n'));
        } catch {
          continue;
        }

        if (eventType === 'content_block_start' && parsed.content_block) {
          const cb = parsed.content_block;
          if (cb.type === 'tool_use') {
            blockStates.set(parsed.index, {
              type: 'tool_use',
              id: cb.id,
              name: cb.name,
              jsonStr: '',
              inputObj: cb.input && typeof cb.input === 'object' ? cb.input : null,
            });
          } else if (cb.type === 'text') {
            blockStates.set(parsed.index, { type: 'text' });
          }
        } else if (eventType === 'content_block_delta' && parsed.delta) {
          if (parsed.delta.type === 'text_delta' && typeof parsed.delta.text === 'string') {
            yield { text: parsed.delta.text, toolUse: null };
          } else if (parsed.delta.type === 'input_json_delta' && typeof parsed.delta.partial_json === 'string') {
            const st = blockStates.get(parsed.index);
            if (st?.type === 'tool_use') {
              st.jsonStr += parsed.delta.partial_json;
            }
          }
        } else if (eventType === 'content_block_stop') {
          const st = blockStates.get(parsed.index);
          if (st?.type === 'tool_use') {
            let input = st.inputObj || {};
            if (st.jsonStr.trim()) {
              try {
                input = JSON.parse(st.jsonStr);
              } catch {
                input = {};
              }
            }
            yield {
              text: '',
              toolUse: { id: st.id, name: st.name, input },
            };
          }
          blockStates.delete(parsed.index);
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

/**
 * Verifies an Anthropic API key using the lightweight models listing endpoint.
 */
export async function verifyClaudeKey(apiKey, model = 'claude-sonnet-5-6') {
  const trimmedKey = String(apiKey || '').trim();
  if (!trimmedKey || trimmedKey.length < 10) {
    return { valid: false, message: 'API key looks too short or empty.' };
  }

  try {
    const res = await fetch(`${ANTHROPIC_API_BASE}/models`, {
      method: 'GET',
      headers: {
        'x-api-key': trimmedKey,
        'anthropic-version': ANTHROPIC_VERSION,
      },
      signal: AbortSignal.timeout(8_000),
    });

    if (res.ok) {
      return { valid: true, model, message: `Verified successfully with Claude (${model}).` };
    }

    const errText = await res.text().catch(() => '');
    const classified = classifyHttpError('Claude', res.status, errText);
    return { valid: false, code: classified.code, message: classified.message };
  } catch {
    return {
      valid: false,
      code: 'NETWORK_ERROR',
      message: 'Could not reach Anthropic Claude API to verify key. Check your internet connection.',
    };
  }
}
