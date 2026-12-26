import { config, getProviderSpec, resolveModelName, SUPPORTED_MODELS } from '../config.js';
import { executeTool, toolDeclarations } from '../tools/index.js';
import { GeminiApiError, streamGeminiTurn, verifyGeminiApiKey } from './geminiClient.js';
import { streamOpenAiCompatibleTurn, verifyOpenAiCompatibleKey } from './providers/openaiCompatible.js';
import { streamClaudeTurn, verifyClaudeKey } from './providers/claude.js';
import { ProviderApiError } from './providers/schemaUtils.js';

const toPlainHistoryMessages = (sanitizedGeminiHistory) =>
  sanitizedGeminiHistory.map((item) => ({
    role: item.role === 'model' ? 'assistant' : 'user',
    content: item.parts.map((p) => p.text).join('\n'),
  }));

export async function verifyProviderApiKey({ providerId, apiKey, model }) {
  const spec = getProviderSpec(providerId);
  if (!spec) {
    return { valid: false, message: `Unsupported provider "${providerId}".` };
  }
  const targetModel = resolveModelName(model, spec.id);

  if (spec.id === 'gemini') {
    return verifyGeminiApiKey(apiKey, targetModel);
  }
  if (spec.id === 'claude') {
    return verifyClaudeKey(apiKey, targetModel);
  }
  return verifyOpenAiCompatibleKey({
    providerName: spec.name,
    baseUrl: spec.baseUrl,
    apiKey,
    model: targetModel,
  });
}

/**
 * Runs a Gemini multi-step agent loop with model failover on transient errors.
 */
async function runGeminiAgent({ apiKey, model, prompt, history, systemInstruction, sendEvent, signal }) {
  const candidateModels = [model, ...SUPPORTED_MODELS].filter(
    (m, idx, arr) => arr.indexOf(m) === idx
  );

  let lastError = null;
  for (const targetModel of candidateModels) {
    if (signal.aborted) return { completed: false, aborted: true };

    try {
      sendEvent('status', { message: `Connecting to Gemini (${targetModel})...` });
      const contents = [...history, { role: 'user', parts: [{ text: prompt }] }];

      let steps = 0;
      let emittedAnyText = false;
      const executedCache = new Map();

      while (steps <= config.MAX_AGENT_STEPS && !signal.aborted) {
        const turnModelParts = [];
        const turnFunctionCalls = [];

        for await (const chunk of streamGeminiTurn({
          apiKey,
          model: targetModel,
          contents,
          toolDeclarations,
          systemInstruction,
          maxTokens: config.MAX_OUTPUT_TOKENS,
          signal,
          timeoutMs: config.LLM_API_TIMEOUT_MS,
        })) {
          if (chunk.modelParts?.length > 0) turnModelParts.push(...chunk.modelParts);
          if (chunk.functionCalls?.length > 0) turnFunctionCalls.push(...chunk.functionCalls);
          if (chunk.text) {
            emittedAnyText = true;
            sendEvent('token', { text: chunk.text });
          }
        }

        if (turnFunctionCalls.length === 0 || steps >= config.MAX_AGENT_STEPS) break;

        steps += 1;
        contents.push({ role: 'model', parts: turnModelParts });

        const responseParts = [];
        let newCalls = 0;

        for (const call of turnFunctionCalls) {
          if (signal.aborted) break;
          const name = call.name;
          const rawArgs = call.args || {};
          const sig = `${name}:${JSON.stringify(rawArgs)}`;

          let toolPayload;
          if (executedCache.has(sig)) {
            toolPayload = executedCache.get(sig);
          } else {
            newCalls += 1;
            sendEvent('tool_start', { name, args: rawArgs, step: steps });
            const exec = await executeTool(name, rawArgs);
            toolPayload = exec.ok ? exec.result : { status: 'error', error: exec.error };
            sendEvent('tool_result', {
              name: exec.toolName || name,
              args: exec.args || rawArgs,
              result: toolPayload,
              latencyMs: exec.latencyMs ?? 0,
            });
            executedCache.set(sig, toolPayload);
          }

          responseParts.push({
            functionResponse: {
              name,
              response: { name, content: toolPayload },
            },
          });
        }

        if (newCalls === 0 && steps > 1) break;
        contents.push({ role: 'user', parts: responseParts });
      }

      if (!emittedAnyText && !signal.aborted) {
        sendEvent('token', { text: 'Completed tool execution.' });
      }
      sendEvent('done', { completed: true, totalSteps: steps, provider: 'gemini', modelUsed: targetModel, mode: 'live' });
      return { completed: true };
    } catch (err) {
      if (signal.aborted) return { completed: false, aborted: true };
      lastError = err;
      if (err instanceof GeminiApiError && err.code === 'INVALID_KEY') {
        throw err;
      }
      if (err instanceof GeminiApiError && err.code === 'QUOTA_EXCEEDED') {
        throw err;
      }
    }
  }

  throw lastError || new Error('Gemini API request failed.');
}

/**
 * Runs an OpenAI-compatible multi-step agent loop (supports OpenAI and DeepSeek).
 */
async function runOpenAiCompatibleAgent({ spec, apiKey, model, prompt, history, systemInstruction, sendEvent, signal }) {
  sendEvent('status', { message: `Connecting to ${spec.name} (${model})...` });

  const messages = [
    { role: 'system', content: systemInstruction },
    ...toPlainHistoryMessages(history),
    { role: 'user', content: prompt },
  ];

  let steps = 0;
  let emittedAnyText = false;
  const executedCache = new Map();

  while (steps <= config.MAX_AGENT_STEPS && !signal.aborted) {
    let assistantText = '';
    const toolCallAccum = new Map();

    for await (const chunk of streamOpenAiCompatibleTurn({
      providerName: spec.name,
      baseUrl: spec.baseUrl,
      apiKey,
      model,
      messages,
      toolDeclarations,
      maxTokens: config.MAX_OUTPUT_TOKENS,
      signal,
      timeoutMs: config.LLM_API_TIMEOUT_MS,
    })) {
      if (chunk.text) {
        assistantText += chunk.text;
        emittedAnyText = true;
        sendEvent('token', { text: chunk.text });
      }
      for (const tc of chunk.toolCallDeltas) {
        const idx = tc.index ?? 0;
        const existing = toolCallAccum.get(idx) || { id: '', name: '', argsStr: '' };
        if (tc.id) existing.id = tc.id;
        if (tc.function?.name) existing.name += tc.function.name;
        if (tc.function?.arguments) existing.argsStr += tc.function.arguments;
        toolCallAccum.set(idx, existing);
      }
    }

    const calls = Array.from(toolCallAccum.values()).filter((c) => c.name);
    if (calls.length === 0 || steps >= config.MAX_AGENT_STEPS) break;

    steps += 1;
    messages.push({
      role: 'assistant',
      content: assistantText || null,
      tool_calls: calls.map((c, i) => ({
        id: c.id || `call_${steps}_${i}`,
        type: 'function',
        function: { name: c.name, arguments: c.argsStr || '{}' },
      })),
    });

    let newCalls = 0;
    for (let i = 0; i < calls.length; i += 1) {
      if (signal.aborted) break;
      const call = calls[i];
      const callId = call.id || `call_${steps}_${i}`;
      let rawArgs = {};
      try {
        rawArgs = call.argsStr ? JSON.parse(call.argsStr) : {};
      } catch {
        rawArgs = {};
      }

      const sig = `${call.name}:${JSON.stringify(rawArgs)}`;
      let toolPayload;
      if (executedCache.has(sig)) {
        toolPayload = executedCache.get(sig);
      } else {
        newCalls += 1;
        sendEvent('tool_start', { name: call.name, args: rawArgs, step: steps });
        const exec = await executeTool(call.name, rawArgs);
        toolPayload = exec.ok ? exec.result : { status: 'error', error: exec.error };
        sendEvent('tool_result', {
          name: exec.toolName || call.name,
          args: exec.args || rawArgs,
          result: toolPayload,
          latencyMs: exec.latencyMs ?? 0,
        });
        executedCache.set(sig, toolPayload);
      }

      messages.push({
        role: 'tool',
        tool_call_id: callId,
        content: JSON.stringify(toolPayload),
      });
    }

    if (newCalls === 0 && steps > 1) break;
  }

  if (!emittedAnyText && !signal.aborted) {
    sendEvent('token', { text: 'Completed tool execution.' });
  }
  sendEvent('done', { completed: true, totalSteps: steps, provider: spec.id, modelUsed: model, mode: 'live' });
  return { completed: true };
}

/**
 * Runs an Anthropic Claude multi-step agent loop with streaming tool_use.
 */
async function runClaudeAgent({ apiKey, model, prompt, history, systemInstruction, sendEvent, signal }) {
  sendEvent('status', { message: `Connecting to Claude (${model})...` });

  const messages = [
    ...toPlainHistoryMessages(history),
    { role: 'user', content: prompt },
  ];

  let steps = 0;
  let emittedAnyText = false;
  const executedCache = new Map();

  while (steps <= config.MAX_AGENT_STEPS && !signal.aborted) {
    let assistantText = '';
    const toolUses = [];

    for await (const chunk of streamClaudeTurn({
      apiKey,
      model,
      systemInstruction,
      messages,
      toolDeclarations,
      maxTokens: config.MAX_OUTPUT_TOKENS,
      signal,
      timeoutMs: config.LLM_API_TIMEOUT_MS,
    })) {
      if (chunk.text) {
        assistantText += chunk.text;
        emittedAnyText = true;
        sendEvent('token', { text: chunk.text });
      }
      if (chunk.toolUse) {
        toolUses.push(chunk.toolUse);
      }
    }

    if (toolUses.length === 0 || steps >= config.MAX_AGENT_STEPS) break;

    steps += 1;
    const assistantContent = [];
    if (assistantText) {
      assistantContent.push({ type: 'text', text: assistantText });
    }
    for (const tu of toolUses) {
      assistantContent.push({ type: 'tool_use', id: tu.id, name: tu.name, input: tu.input });
    }
    messages.push({ role: 'assistant', content: assistantContent });

    const toolResultsContent = [];
    let newCalls = 0;

    for (const tu of toolUses) {
      if (signal.aborted) break;
      const rawArgs = tu.input || {};
      const sig = `${tu.name}:${JSON.stringify(rawArgs)}`;

      let toolPayload;
      if (executedCache.has(sig)) {
        toolPayload = executedCache.get(sig);
      } else {
        newCalls += 1;
        sendEvent('tool_start', { name: tu.name, args: rawArgs, step: steps });
        const exec = await executeTool(tu.name, rawArgs);
        toolPayload = exec.ok ? exec.result : { status: 'error', error: exec.error };
        sendEvent('tool_result', {
          name: exec.toolName || tu.name,
          args: exec.args || rawArgs,
          result: toolPayload,
          latencyMs: exec.latencyMs ?? 0,
        });
        executedCache.set(sig, toolPayload);
      }

      toolResultsContent.push({
        type: 'tool_result',
        tool_use_id: tu.id,
        content: JSON.stringify(toolPayload),
      });
    }

    if (newCalls === 0 && steps > 1) break;
    messages.push({ role: 'user', content: toolResultsContent });
  }

  if (!emittedAnyText && !signal.aborted) {
    sendEvent('token', { text: 'Completed tool execution.' });
  }
  sendEvent('done', { completed: true, totalSteps: steps, provider: 'claude', modelUsed: model, mode: 'live' });
  return { completed: true };
}

export async function runProviderAgent(options) {
  const { providerId, model } = options;
  const spec = getProviderSpec(providerId);
  if (!spec) {
    throw new ProviderApiError(`Unsupported provider "${providerId}".`, { status: 400, code: 'INVALID_PROVIDER' });
  }
  const resolvedModel = resolveModelName(model, spec.id);

  if (spec.id === 'gemini') {
    return runGeminiAgent({ ...options, model: resolvedModel });
  }
  if (spec.id === 'claude') {
    return runClaudeAgent({ ...options, model: resolvedModel });
  }
  return runOpenAiCompatibleAgent({ ...options, spec, model: resolvedModel });
}
