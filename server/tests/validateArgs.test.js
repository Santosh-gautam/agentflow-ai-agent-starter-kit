import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeHistory, validateToolArgs } from '../utils/validateArgs.js';

const chartDecl = {
  name: 'generate_chart_visualization',
  parameters: {
    type: 'OBJECT',
    properties: {
      title: { type: 'STRING' },
      chartType: { type: 'STRING', enum: ['bar', 'line', 'pie'] },
      labels: { type: 'ARRAY', items: { type: 'STRING' } },
      values: { type: 'ARRAY', items: { type: 'NUMBER' } },
    },
    required: ['title', 'chartType', 'labels', 'values'],
  },
};

test('accepts valid schema arguments', () => {
  const res = validateToolArgs(chartDecl, {
    title: 'Sales',
    chartType: 'bar',
    labels: ['Q1', 'Q2'],
    values: [10, 20],
  });
  assert.equal(res.valid, true);
  assert.deepEqual(res.args.labels, ['Q1', 'Q2']);
});

test('rejects unknown arguments and missing required fields', () => {
  const unknown = validateToolArgs(chartDecl, {
    title: 'Sales',
    chartType: 'bar',
    labels: ['Q1'],
    values: [10],
    evil: true,
  });
  assert.equal(unknown.valid, false);
  assert.match(unknown.error, /Unknown argument/);

  const missing = validateToolArgs(chartDecl, { title: 'Sales' });
  assert.equal(missing.valid, false);
  assert.match(missing.error, /Missing required argument/);
});

test('rejects invalid enums and wrong array item types', () => {
  const badEnum = validateToolArgs(chartDecl, {
    title: 'Sales',
    chartType: 'scatter',
    labels: ['Q1'],
    values: [10],
  });
  assert.equal(badEnum.valid, false);
  assert.match(badEnum.error, /must be one of/);

  const badItems = validateToolArgs(chartDecl, {
    title: 'Sales',
    chartType: 'bar',
    labels: ['Q1'],
    values: ['not-a-number'],
  });
  assert.equal(badItems.valid, false);
  assert.match(badItems.error, /finite number/);
});

test('sanitizes conversation history to start with user role', () => {
  const cleaned = sanitizeHistory([
    { role: 'assistant', text: 'leading model msg should drop' },
    { role: 'user', text: 'Hi' },
    { role: 'assistant', text: 'Hello!' },
    { role: 'system', text: 'ignored' },
    { role: 'user', text: '' },
  ]);
  assert.equal(cleaned.length, 2);
  assert.equal(cleaned[0].role, 'user');
  assert.equal(cleaned[1].role, 'model');
});
