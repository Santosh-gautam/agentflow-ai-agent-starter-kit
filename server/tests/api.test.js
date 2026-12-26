import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../index.js';

const withServer = async (fn) => {
  const app = createApp();
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
};

test('health endpoint returns 5 tools and security headers', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-frame-options'), 'DENY');
    assert.equal(res.headers.get('x-powered-by'), null);
    const body = await res.json();
    assert.equal(body.toolsCount, 5);
    assert.equal(body.providersCount, 4);
    assert.equal(body.status, 'online');
  });
});

test('providers endpoint returns Gemini, Claude, DeepSeek, and OpenAI without leaking keys', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/providers`);
    assert.equal(res.status, 200);
    const body = await res.json();
    const ids = body.providers.map((p) => p.id);
    assert.deepEqual(ids, ['gemini', 'claude', 'deepseek', 'openai']);
    for (const p of body.providers) {
      assert.equal(typeof p.serverKeyConfigured, 'boolean');
      assert.equal(p.envKey, undefined);
      assert.ok(Array.isArray(p.models) && p.models.length > 0);
    }

    const badProvider = await fetch(`${baseUrl}/api/keys/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider: 'unknown_ai', apiKey: 'sk-12345678901234567890' }),
    });
    assert.equal(badProvider.status, 400);

    const spaceKey = await fetch(`${baseUrl}/api/keys/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider: 'openai', apiKey: 'sk-bad key with spaces' }),
    });
    assert.equal(spaceKey.status, 400);

    const arrayArgs = await fetch(`${baseUrl}/api/tools/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ toolName: 'calculate_expression', args: ['1+1'] }),
    });
    assert.equal(arrayArgs.status, 400);

    const badStreamProvider = await fetch(`${baseUrl}/api/agent/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: 'Hello', provider: 'fake_llm' }),
    });
    assert.equal(badStreamProvider.status, 400);
  });
});

test('tools execute endpoint validates args and handles errors cleanly', async () => {
  await withServer(async (baseUrl) => {
    const okRes = await fetch(`${baseUrl}/api/tools/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ toolName: 'calculate_expression', args: { expression: '1500 * 86.85' } }),
    });
    assert.equal(okRes.status, 200);
    const okJson = await okRes.json();
    assert.equal(okJson.result.result, 130275);
    assert.ok(okRes.headers.get('ratelimit-limit'));

    const badArgs = await fetch(`${baseUrl}/api/tools/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ toolName: 'calculate_expression', args: { wrong: '1+1' } }),
    });
    assert.equal(badArgs.status, 400);

    const notFound = await fetch(`${baseUrl}/api/tools/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ toolName: 'constructor', args: {} }),
    });
    assert.equal(notFound.status, 404);
  });
});

test('handles invalid JSON and oversized prompt cleanly', async () => {
  await withServer(async (baseUrl) => {
    const badJson = await fetch(`${baseUrl}/api/tools/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{not-json',
    });
    assert.equal(badJson.status, 400);

    const longPrompt = await fetch(`${baseUrl}/api/agent/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: 'a'.repeat(3000) }),
    });
    assert.equal(longPrompt.status, 400);
  });
});

test('agent stream works in demo mode over SSE', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/agent/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: 'Calculate sqrt(144) * 10' }),
    });
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') || '', /text\/event-stream/);
    const body = await res.text();
    assert.match(body, /event: tool_start/);
    assert.match(body, /event: tool_result/);
    assert.match(body, /120/);
    assert.match(body, /event: done/);
  });
});
