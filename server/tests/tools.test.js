import test from 'node:test';
import assert from 'node:assert/strict';
import { executeTool, listPublicTools, tools } from '../tools/index.js';

test('tool catalog reports exactly 5 tools without alias inflation', () => {
  assert.equal(tools.length, 5);
  assert.equal(listPublicTools().length, 5);
});

test('rejects prototype keys safely', async () => {
  for (const key of ['__proto__', 'constructor', 'toString', 'hasOwnProperty']) {
    const res = await executeTool(key, {});
    assert.equal(res.ok, false);
    assert.equal(res.code, 'NOT_FOUND');
  }
});

test('supports legacy search_web_information alias cleanly', async () => {
  const res = await executeTool('search_web_information', { query: 'MCP protocol' });
  assert.equal(res.ok, true);
  assert.equal(res.toolName, 'fetch_market_or_tech_info');
  assert.equal(res.result.source, 'simulated');
});

test('chart tool reports mismatched array lengths cleanly', async () => {
  const res = await executeTool('generate_chart_visualization', {
    title: 'Test',
    chartType: 'bar',
    labels: ['Q1', 'Q2'],
    values: [100],
  });
  assert.equal(res.ok, true);
  assert.equal(res.result.status, 'error');
});

test('stock tool does not fabricate random prices for unknown tickers', async () => {
  const res = await executeTool('fetchStockPrice', { symbol: 'FAKE_XYZ_999' });
  assert.equal(res.ok, true);
  assert.equal(res.result.status, 'not_found');
  assert.equal(res.result.price, undefined);
});
