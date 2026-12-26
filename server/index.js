import express from 'express';
import cors from 'cors';
import {
  config,
  DEFAULT_MODEL,
  DEFAULT_PROVIDER,
  getProviderSpec,
  getServerApiKey,
  listPublicProviders,
  resolveModelName,
  resolveProviderId,
  SUPPORTED_MODELS,
} from './config.js';
import { createCorsOptions, createRateLimiter, securityHeaders } from './middleware/security.js';
import { executeTool, listPublicTools, tools } from './tools/index.js';
import { GeminiApiError } from './services/geminiClient.js';
import { ProviderApiError } from './services/providers/schemaUtils.js';
import { runProviderAgent, verifyProviderApiKey } from './services/providerRunner.js';
import { runDemoAgent } from './services/demoAgent.js';
import { sanitizeHistory } from './utils/validateArgs.js';

const buildSystemInstruction = (providerSpec, modelName) =>
  [
    `You are AgentFlow, a concise, accurate autonomous AI assistant currently powered by ${providerSpec.name} (${modelName}).`,
    'If asked which model or provider powers you, answer honestly using that exact name.',
    'Use the provided tools whenever external data, calculations, charts, or lookups help answer the user.',
    'Clearly distinguish live data from simulated benchmark data returned by tools, and format responses with clean Markdown.',
    'Response length limit: Keep answers focused, crisp, and under ~300 words. Never write long stories, essays, or novels — if asked for a long story or lengthy piece, politely give a short version (1–2 brief paragraphs) instead.',
  ].join(' ');

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', config.TRUST_PROXY);

  app.use(securityHeaders);
  app.use(cors(createCorsOptions(config.CORS_ORIGINS)));
  app.use(express.json({ limit: '64kb' }));

  const agentLimiter = createRateLimiter({
    windowMs: config.RATE_LIMIT_WINDOW_MS,
    max: config.RATE_LIMIT_MAX_AGENT,
    message: 'Too many agent requests. Please wait a moment before sending another prompt.',
  });

  const toolsLimiter = createRateLimiter({
    windowMs: config.RATE_LIMIT_WINDOW_MS,
    max: config.RATE_LIMIT_MAX_TOOLS,
    message: 'Too many tool execution requests. Please slow down.',
  });

  const verifyLimiter = createRateLimiter({
    windowMs: config.RATE_LIMIT_WINDOW_MS,
    max: config.RATE_LIMIT_MAX_VERIFY,
    message: 'Too many key verification attempts. Please wait a minute.',
  });

  // Health Check & System Info
  app.get('/api/health', (_req, res) => {
    const providers = listPublicProviders();
    res.json({
      status: 'online',
      defaultProvider: DEFAULT_PROVIDER,
      defaultModel: DEFAULT_MODEL,
      defaultServerKeyConfigured: providers.some((p) => p.serverKeyConfigured),
      supportedModels: SUPPORTED_MODELS,
      providersCount: providers.length,
      toolsCount: tools.length,
      timestamp: new Date().toISOString(),
    });
  });

  // Multi-Provider Catalog Endpoint
  app.get('/api/providers', (_req, res) => {
    res.json({
      defaultProvider: DEFAULT_PROVIDER,
      providers: listPublicProviders(),
    });
  });

  // Dynamic Tools Catalog Endpoint
  app.get('/api/tools', (_req, res) => {
    res.json({
      tools: listPublicTools(),
    });
  });

  const isValidKeyString = (val) =>
    typeof val === 'string' && val.length >= 12 && val.length <= 512 && !/[\s\u0000-\u001f]/.test(val);

  // API Key Verification Endpoint (supports Gemini, Claude, DeepSeek, OpenAI)
  app.post('/api/keys/verify', verifyLimiter, async (req, res) => {
    const { provider = DEFAULT_PROVIDER, apiKey, model } = req.body || {};
    if (typeof apiKey !== 'string' || !apiKey.trim()) {
      return res.status(400).json({ valid: false, message: 'An API key string is required.' });
    }
    const cleanKey = apiKey.trim();
    if (!isValidKeyString(cleanKey)) {
      return res.status(400).json({
        valid: false,
        message: 'API key format is invalid (must be 12–512 characters with no spaces or control characters).',
      });
    }
    if (model !== undefined && typeof model !== 'string') {
      return res.status(400).json({ valid: false, message: 'Model name must be a string.' });
    }
    const spec = getProviderSpec(provider);
    if (!spec) {
      return res.status(400).json({ valid: false, message: `Unsupported provider "${String(provider).slice(0, 40)}".` });
    }
    const result = await verifyProviderApiKey({
      providerId: spec.id,
      apiKey: cleanKey,
      model: resolveModelName(model, spec.id),
    });
    return res.status(result.valid ? 200 : 400).json(result);
  });

  // Direct Tool Execution Playground Endpoint (rate-limited + schema-validated)
  app.post('/api/tools/execute', toolsLimiter, async (req, res) => {
    const { toolName, args } = req.body || {};
    if (typeof toolName !== 'string' || !toolName.trim() || toolName.length > 100) {
      return res.status(400).json({ success: false, error: 'Valid "toolName" string (1–100 chars) is required.' });
    }
    if (args !== undefined && (args === null || typeof args !== 'object' || Array.isArray(args))) {
      return res.status(400).json({ success: false, error: '"args" must be a JSON object.' });
    }

    const exec = await executeTool(toolName.trim(), args);
    if (!exec.ok) {
      const status = exec.code === 'NOT_FOUND' ? 404 : exec.code === 'INVALID_ARGS' ? 400 : 500;
      return res.status(status).json({
        success: false,
        toolName: exec.toolName || toolName.trim(),
        error: exec.error,
      });
    }

    return res.json({
      success: true,
      toolName: exec.toolName,
      latencyMs: exec.latencyMs,
      args: exec.args,
      result: exec.result,
    });
  });

  // Autonomous Agent SSE Streaming Endpoint (Multi-Provider)
  app.post('/api/agent/stream', agentLimiter, async (req, res) => {
    const { prompt, provider: requestedProvider, model: requestedModel, history } = req.body || {};

    if (typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({ error: 'Valid non-empty prompt string is required.' });
    }

    const cleanPrompt = prompt.replace(/\u0000/g, '').trim();
    if (!cleanPrompt) {
      return res.status(400).json({ error: 'Valid non-empty prompt string is required.' });
    }
    if (cleanPrompt.length > config.MAX_PROMPT_LENGTH) {
      return res.status(400).json({
        error: `Prompt exceeds maximum length of ${config.MAX_PROMPT_LENGTH} characters.`,
      });
    }

    if (requestedProvider !== undefined && !getProviderSpec(requestedProvider)) {
      return res.status(400).json({
        error: `Unsupported provider "${String(requestedProvider).slice(0, 40)}".`,
      });
    }

    if (requestedModel !== undefined && typeof requestedModel !== 'string') {
      return res.status(400).json({ error: 'Model must be a string.' });
    }

    const providerId = resolveProviderId(requestedProvider);
    const providerSpec = getProviderSpec(providerId);
    const targetModel = resolveModelName(requestedModel, providerId);

    const rawProviderHeader = req.headers['x-provider-api-key'];
    const rawGeminiHeader = req.headers['x-gemini-api-key'];
    const clientKey =
      (typeof rawProviderHeader === 'string' && rawProviderHeader.trim()) ||
      (providerId === 'gemini' && typeof rawGeminiHeader === 'string' ? rawGeminiHeader.trim() : '') ||
      '';
    if (clientKey && !isValidKeyString(clientKey)) {
      return res.status(400).json({
        error: 'Invalid API key header format (must be 12–512 chars with no spaces).',
      });
    }
    const apiKey = clientKey || getServerApiKey(providerId);

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    if (typeof res.flushHeaders === 'function') {
      res.flushHeaders();
    }

    const abortController = new AbortController();
    // In Node 18+, `req` emits 'close' once the request body finishes reading;
    // listen on `res` to detect actual client disconnects during SSE streaming.
    res.on('close', () => {
      if (!res.writableEnded) {
        abortController.abort();
      }
    });

    const sendEvent = (event, data) => {
      if (res.writableEnded || abortController.signal.aborted) return;
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    try {
      if (!apiKey) {
        await runDemoAgent({
          prompt: cleanPrompt,
          sendEvent,
          signal: abortController.signal,
        });
        return res.end();
      }

      const priorHistory = sanitizeHistory(
        history,
        config.MAX_HISTORY_MESSAGES,
        config.MAX_HISTORY_CONTENT_LENGTH
      );

      try {
        await runProviderAgent({
          providerId,
          model: targetModel,
          apiKey,
          prompt: cleanPrompt,
          history: priorHistory,
          systemInstruction: buildSystemInstruction(providerSpec, targetModel),
          sendEvent,
          signal: abortController.signal,
        });
      } catch (err) {
        if (abortController.signal.aborted) return res.end();

        const isAuthError =
          (err instanceof GeminiApiError || err instanceof ProviderApiError) &&
          err.code === 'INVALID_KEY';

        if (isAuthError) {
          sendEvent('error', {
            code: 'INVALID_KEY',
            provider: providerId,
            message: err.message || `Invalid ${providerSpec.name} API key. Open Settings sidebar to verify your key.`,
          });
          return res.end();
        }

        const isQuota =
          (err instanceof GeminiApiError || err instanceof ProviderApiError) &&
          err.code === 'QUOTA_EXCEEDED';
        const isOverloaded =
          (err instanceof GeminiApiError || err instanceof ProviderApiError) &&
          err.code === 'SERVICE_UNAVAILABLE';

        const fallbackNote = isQuota
          ? `${providerSpec.name} API quota exceeded (429). Fell back to Demo Sandbox mode.`
          : isOverloaded
            ? `${providerSpec.name} API is temporarily overloaded (503). Fell back to Demo Sandbox mode.`
            : `${providerSpec.name} request failed (${err?.message || 'unknown error'}). Fell back to Demo Sandbox mode.`;

        await runDemoAgent({
          prompt: cleanPrompt,
          sendEvent,
          signal: abortController.signal,
          note: fallbackNote,
        });
      }
    } catch (err) {
      if (!abortController.signal.aborted) {
        sendEvent('error', { message: 'Unexpected server error while processing request.' });
        console.error('[AgentFlow] Stream error:', err?.message || err);
      }
    }

    return res.end();
  });

  app.use((_req, res) => {
    res.status(404).json({ error: 'Endpoint not found.' });
  });

  app.use((err, _req, res, _next) => {
    if (err?.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
    if (err?.type === 'entity.too.large') {
      return res.status(413).json({ error: 'Request payload too large (max 64 KB).' });
    }
    if (typeof err?.message === 'string' && err.message.includes('CORS')) {
      return res.status(403).json({ error: err.message });
    }
    console.error('[AgentFlow] Unhandled error:', err?.message || err);
    return res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}

const isDirectRun = process.argv[1] && process.argv[1].endsWith('index.js');
if (isDirectRun) {
  const app = createApp();
  app.listen(config.PORT, () => {
    console.log(`AgentFlow Backend running at http://localhost:${config.PORT}`);
  });
}
