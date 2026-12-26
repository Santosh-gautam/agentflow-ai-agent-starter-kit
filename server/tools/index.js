import { calculatorTool } from './calculator.js';
import { webSearchTool } from './webSearch.js';
import { chartDataTool } from './chartData.js';
import { weatherTool } from './weather.js';
import { stockTool } from './stocks.js';
import { validateToolArgs } from '../utils/validateArgs.js';

export const tools = [
  weatherTool,
  stockTool,
  chartDataTool,
  calculatorTool,
  webSearchTool,
];

// Map-based registry eliminates prototype-key lookup bugs (__proto__, constructor, etc.)
const toolMap = new Map(tools.map((tool) => [tool.declaration.name, tool]));

// Legacy alias kept only for backward-compatibility during execution (does not inflate catalog count).
const legacyAliases = new Map([
  ['search_web_information', { target: webSearchTool.declaration.name, argMap: (a) => (a?.query && !a?.topic ? { topic: a.query } : a) }],
]);

export const toolDeclarations = tools.map((t) => t.declaration);

export const listPublicTools = () =>
  tools.map((t) => ({
    name: t.declaration.name,
    description: t.declaration.description,
    parameters: t.declaration.parameters,
    icon: t.icon,
    source: t.source,
    sampleArgs: t.sampleArgs,
  }));

export const getTool = (name) => {
  if (typeof name !== 'string') return null;
  if (toolMap.has(name)) {
    return { tool: toolMap.get(name), mapArgs: (a) => a };
  }
  if (legacyAliases.has(name)) {
    const alias = legacyAliases.get(name);
    return { tool: toolMap.get(alias.target), mapArgs: alias.argMap };
  }
  return null;
};

/**
 * Validates arguments against the tool's declared JSON Schema and executes it safely.
 */
export const executeTool = async (name, rawArgs) => {
  const entry = getTool(name);
  if (!entry) {
    return { ok: false, code: 'NOT_FOUND', error: `Tool "${name}" not found.` };
  }

  const mappedArgs = entry.mapArgs(rawArgs);
  const validation = validateToolArgs(entry.tool.declaration, mappedArgs);
  if (!validation.valid) {
    return { ok: false, code: 'INVALID_ARGS', error: validation.error };
  }

  const startTime = Date.now();
  try {
    const result = await entry.tool.execute(validation.args);
    return {
      ok: true,
      toolName: entry.tool.declaration.name,
      args: validation.args,
      latencyMs: Date.now() - startTime,
      result,
    };
  } catch (err) {
    return {
      ok: false,
      code: 'EXECUTION_ERROR',
      toolName: entry.tool.declaration.name,
      latencyMs: Date.now() - startTime,
      error: err.message || 'Tool execution failed.',
    };
  }
};
