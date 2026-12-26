import { executeTool } from '../tools/index.js';

const delay = (ms, signal) =>
  new Promise((resolve) => {
    if (signal?.aborted) return resolve();
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true }
    );
  });

const KNOWN_CITIES = [
  'tokyo',
  'new delhi',
  'delhi',
  'mumbai',
  'london',
  'paris',
  'new york',
  'dubai',
  'singapore',
  'sydney',
  'bangalore',
  'bengaluru',
  'berlin',
  'toronto',
];

const formatCityTitle = (city) =>
  city
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

const buildDemoPlan = (prompt) => {
  const lower = prompt.toLowerCase();
  const tasks = [];

  // Weather intent (multi-city aware)
  if (/(weather|temperature|mausam|forecast)/.test(lower)) {
    const matched = KNOWN_CITIES.filter((c) => lower.includes(c));
    // Avoid double-matching 'delhi' when 'new delhi' already matched
    const deduped = matched.filter((c) => !(c === 'delhi' && matched.includes('new delhi')));

    if (deduped.length > 0) {
      for (const c of deduped) {
        tasks.push({ toolName: 'getLiveWeather', args: { city: formatCityTitle(c) } });
      }
    } else {
      const cityMatch = prompt.match(/(?:in|of|for|at|ka)\s+([a-zA-Z]+(?:\s+[a-zA-Z]+)?)/i);
      tasks.push({
        toolName: 'getLiveWeather',
        args: { city: cityMatch ? cityMatch[1].trim() : 'Mumbai' },
      });
    }
  }

  // Market / crypto intent
  if (/(stock|share|crypto|btc|bitcoin|eth|ethereum|sol|solana|aapl|apple|nvda|nvidia|tsla|tesla|msft|microsoft|googl|alphabet|reliance|tcs|price|invest)/.test(lower)) {
    const syms = [];
    if (/\b(aapl|apple)\b/.test(lower)) syms.push('AAPL');
    if (/\b(tsla|tesla)\b/.test(lower)) syms.push('TSLA');
    if (/\b(nvda|nvidia)\b/.test(lower)) syms.push('NVDA');
    if (/\b(msft|microsoft)\b/.test(lower)) syms.push('MSFT');
    if (/\b(googl|alphabet)\b/.test(lower)) syms.push('GOOGL');
    if (/\b(reliance)\b/.test(lower)) syms.push('RELIANCE');
    if (/\b(tcs)\b/.test(lower)) syms.push('TCS');
    if (/\b(btc|bitcoin)\b/.test(lower)) syms.push('BTC');
    if (/\b(eth|ethereum)\b/.test(lower)) syms.push('ETH');
    if (/\b(sol|solana)\b/.test(lower)) syms.push('SOL');
    if (syms.length === 0) syms.push('NVDA');

    for (const symbol of syms) {
      tasks.push({ toolName: 'fetchStockPrice', args: { symbol } });
    }
  }

  // Knowledge / reference search intent
  if (/(search|mcp|protocol|who is|latest|summary|usd\s*(?:to|\/)\s*inr)/.test(lower)) {
    tasks.push({
      toolName: 'fetch_market_or_tech_info',
      args: { topic: prompt.slice(0, 80).trim() },
    });
  }

  // Chart intent
  if (/(chart|graph|revenue|sales|analytics|quarter)/.test(lower)) {
    tasks.push({
      toolName: 'generate_chart_visualization',
      args: {
        title: '2026 Fiscal Performance Analytics',
        chartType: 'bar',
        labels: ['Q1 Jan-Mar', 'Q2 Apr-Jun', 'Q3 Jul-Sep', 'Q4 Oct-Dec'],
        values: [32000, 54000, 89000, 128000],
      },
    });
  }

  // Explicit arithmetic / math functions
  const hasMathFunc = /\b(sqrt|abs|round|floor|ceil|pow|log|ln)\s*\(/i.test(prompt);
  const mathMatch = prompt.match(/(\(?\d[\d\s.+\-*/%^()]*\d\)?)/);
  const hasOperator = /[+*/%^]|(?<!\d)-(?!\s*24h)/.test(mathMatch?.[0] || '');
  if (hasMathFunc) {
    const fnMatch = prompt.match(/((?:sqrt|abs|round|floor|ceil|pow|log|ln)\s*\([^)]+\)(?:\s*[+\-*/%^]\s*[\d.()]+)*)/i);
    if (fnMatch) {
      tasks.push({ toolName: 'calculate_expression', args: { expression: fnMatch[1].trim() } });
    }
  } else if (mathMatch && hasOperator) {
    tasks.push({ toolName: 'calculate_expression', args: { expression: mathMatch[0].trim() } });
  } else if (/(calculate|portfolio|total value)/.test(lower)) {
    const appleQty = Number.parseInt(prompt.match(/(\d+)\s*(?:shares?|units?|stock)?\s*(?:of\s*)?(?:apple|aapl)/i)?.[1] || '15', 10);
    const teslaQty = Number.parseInt(prompt.match(/(\d+)\s*(?:shares?|units?|stock)?\s*(?:of\s*)?(?:tesla|tsla)/i)?.[1] || '10', 10);
    tasks.push({
      toolName: 'calculate_expression',
      args: { expression: `(${appleQty} * 232.40) + (${teslaQty} * 245.80)` },
      meta: `${appleQty} AAPL ($232.40) + ${teslaQty} TSLA ($245.80) [simulated benchmark]`,
    });
  }

  if (tasks.length === 0) {
    tasks.push({ toolName: 'fetch_market_or_tech_info', args: { topic: prompt.slice(0, 80).trim() } });
  }

  return tasks;
};

const synthesizeDemoAnswer = (results, note) => {
  const sections = [];
  const stockResults = results.filter((r) => r.toolName === 'fetchStockPrice');
  const calcResults = results.filter((r) => r.toolName === 'calculate_expression');
  const weatherResults = results.filter((r) => r.toolName === 'getLiveWeather');
  const searchResults = results.filter((r) => r.toolName === 'fetch_market_or_tech_info');
  const chartResults = results.filter((r) => r.toolName === 'generate_chart_visualization');

  if (stockResults.length > 0) {
    const lines = stockResults.map(({ result: r }) => {
      if (r.error) return `- **${r.symbol}:** ${r.error}`;
      const price = r.priceUSD ?? r.price;
      const currencySymbol = r.currency === 'INR' ? '₹' : '$';
      const badge = r.source === 'live' ? 'Live' : 'Simulated';
      const change = r.change24hPercent || r.dailyChange || 'N/A';
      return `- **${r.symbol}** (${r.assetName}) — **${currencySymbol}${price}** (24h: \`${change}\`) · *${badge}*`;
    });
    sections.push(`### Market Telemetry\n${lines.join('\n')}`);
  }

  if (calcResults.length > 0) {
    const lines = calcResults.map(({ args, result, meta }) => {
      if (result.error) return `- \`${args.expression}\` → ${result.error}`;
      const formatted = typeof result.result === 'number'
        ? result.result.toLocaleString(undefined, { maximumFractionDigits: 6 })
        : result.result;
      return `${meta ? `- **Allocations:** ${meta}\n` : ''}- \`${args.expression}\` = **${formatted}**`;
    });
    sections.push(`### Calculation Result\n${lines.join('\n')}`);
  }

  if (weatherResults.length > 0) {
    const lines = weatherResults.map(({ result: r }) => {
      if (r.error) return `- **${r.city}:** ${r.error}`;
      return `- **${r.city}:** **${r.temperatureCelsius}°C** (feels like ${r.apparentTemperature}°C), ${r.condition} · Humidity ${r.humidityPercent}% · Wind ${r.windSpeedKmH} km/h`;
    });
    sections.push(`### Live Weather\n${lines.join('\n')}`);
  }

  if (searchResults.length > 0) {
    const lines = searchResults.map(({ result: r }) => {
      if (r.rate) return `- **${r.base} → ${r.target}:** ${r.rate} *(simulated reference rate)*`;
      return `- **${r.topic}:** ${r.summary}`;
    });
    sections.push(`### Reference Notes *(Simulated)*\n${lines.join('\n')}`);
  }

  if (chartResults.length > 0) {
    const c = chartResults[0].result;
    if (c.error) {
      sections.push(`### Visual Analytics\n${c.error}`);
    } else {
      sections.push(`### Visual Analytics\nGenerated **${c.title}** (${c.data.length} data points, total: **$${Number(c.total).toLocaleString()}**).`);
    }
  }

  if (note) {
    sections.push(`> ${note}`);
  } else {
    sections.push('> *Running in Demo Sandbox mode (no API key configured). Open the Settings sidebar to connect Gemini, Claude, DeepSeek, or OpenAI.*');
  }

  return sections.join('\n\n');
};

export async function runDemoAgent({ prompt, sendEvent, signal, note }) {
  sendEvent('status', {
    message: note || 'Demo Sandbox: planning tool calls...',
  });
  await delay(120, signal);
  if (signal?.aborted) return;

  const plan = buildDemoPlan(prompt);
  const results = [];
  let step = 0;

  for (const task of plan) {
    if (signal?.aborted) return;
    step += 1;
    sendEvent('tool_start', { name: task.toolName, args: task.args, step });

    const exec = await executeTool(task.toolName, task.args);
    if (signal?.aborted) return;

    const payload = exec.ok
      ? exec.result
      : { status: 'error', error: exec.error };

    sendEvent('tool_result', {
      name: exec.toolName || task.toolName,
      args: exec.args || task.args,
      result: payload,
      latencyMs: exec.latencyMs ?? 0,
    });

    results.push({
      toolName: exec.toolName || task.toolName,
      args: exec.args || task.args,
      result: payload,
      meta: task.meta,
    });
  }

  const answer = synthesizeDemoAnswer(results, note);
  const tokens = answer.match(/\S+\s*/g) || [answer];
  for (const token of tokens) {
    if (signal?.aborted) return;
    sendEvent('token', { text: token });
    await delay(10, signal);
  }

  sendEvent('done', { completed: true, steps: step, mode: 'demo' });
}
