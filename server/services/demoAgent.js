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

const GREETING_PATTERN = /\b(hi|hello|hey|hlo|yo|namaste|salam|good\s+(?:morning|afternoon|evening|night)|how\s+are\s+you|what'?s\s+up|kya\s+ha+l|haal[\s-]*cha+l|kaise\s+ho|kaisa\s+hai|हाल[\s-]*चाल|कैसे\s+हो)\b/i;
const HINGLISH_HINT_PATTERN = /\b(bhai|bro|yaar|kya|hai|hoon|kaise|kaisa|chal|batao|kar|karo|meri|mera|aaj|aajkal|acha|accha|theek|thik)\b|[\u0900-\u097F]/i;
const HELP_PATTERN = /\b(help|what\s+can\s+you\s+do|who\s+are\s+you|features|capabilities|commands|kya\s+kar\s+sakte)\b/i;
const THANKS_PATTERN = /\b(thanks?|thank\s+you|thx|shukriya|dhanyawad|awesome|great|nice|cool|badhiya)\b/i;

const buildConversationalReply = (prompt) => {
  const lower = prompt.toLowerCase().trim();
  const isHinglish = HINGLISH_HINT_PATTERN.test(prompt);

  if (GREETING_PATTERN.test(lower) || /^(hi+|hey+|yo+)\s*!*$/i.test(lower)) {
    if (isHinglish) {
      return [
        'Hey bhai! Main bilkul badhiya hoon, aap batao kaise ho? Aaj kya kaam karna hai?',
        '',
        'Abhi **Demo Sandbox** mode me ye tools bina API key ke chal jayenge:',
        '- **Live Weather:** *"Mumbai ka weather batao"*',
        '- **Crypto / Stocks:** *"BTC aur NVDA ka price dikhao"*',
        '- **Charts:** *"Generate a quarterly revenue chart"*',
        '- **Math:** *"Calculate 1500 * 86.85 + sqrt(144) * 20"*',
        '',
        '> Full live AI chat ke liye top-right **Models & Keys** sidebar me Gemini, Claude, DeepSeek, ya OpenAI key add kar lo.',
      ].join('\n');
    }

    return [
      'Hey! I am doing great — how can I help you today?',
      '',
      'In **Demo Sandbox** mode, these tools work right out of the box without an API key:',
      '- **Live Weather:** *"What is the weather in Mumbai?"*',
      '- **Crypto / Stocks:** *"Check BTC and NVDA prices"*',
      '- **Charts:** *"Generate a quarterly revenue chart"*',
      '- **Safe Math:** *"Calculate 1500 * 86.85 + sqrt(144) * 20"*',
      '',
      '> For full conversational reasoning, open **Models & Keys** in the top-right to connect Gemini, Claude, DeepSeek, or OpenAI.',
    ].join('\n');
  }

  if (THANKS_PATTERN.test(lower)) {
    return isHinglish
      ? 'You’re welcome bhai! Kuch aur check karna ho (weather, crypto, chart, ya math) to seedha batao.'
      : 'You’re welcome! Let me know if you want to check weather, prices, charts, or run a calculation.';
  }

  if (HELP_PATTERN.test(lower)) {
    return [
      '### What I Can Do',
      '- **Live Weather (`getLiveWeather`):** Real-time weather for any city via Open-Meteo.',
      '- **Market Quotes (`fetchStockPrice`):** Live crypto (`BTC`, `ETH`, `SOL`) and benchmark stock snapshots (`AAPL`, `NVDA`, `TSLA`, `RELIANCE`, `TCS`).',
      '- **Charts (`generate_chart_visualization`):** Structured bar/line/pie charts inline.',
      '- **Safe Math (`calculate_expression`):** Exact math with `sqrt`, `pow`, `round`, `^`, and constants.',
      '',
      '> Connect an API key in **Models & Keys** (Gemini, Claude, DeepSeek, or OpenAI) for open-ended AI answers.',
    ].join('\n');
  }

  return isHinglish
    ? [
        'Abhi **Demo Sandbox** mode active hai, isliye general AI chat available nahi hai — sirf built-in tools (weather, crypto/stocks, charts, math) run ho sakte hain.',
        '',
        'Top-right **Models & Keys** sidebar khol ke apni **Gemini, Claude, DeepSeek, ya OpenAI** API key add karo, phir main har sawal ka proper live answer dunga!',
      ].join('\n')
    : [
        'You are currently in **Demo Sandbox** mode, which runs built-in tools (weather, crypto/stocks, charts, math) without an LLM key.',
        '',
        'To get real conversational answers for prompts like this, open **Models & Keys** in the top-right and connect a **Gemini, Claude, DeepSeek, or OpenAI** API key.',
      ].join('\n');
};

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

  // Do NOT trigger fake web-search placeholder tool for casual chat/greetings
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

  // If no tool matched, give a clean, natural conversational reply instead of fake search output
  if (plan.length === 0) {
    const reply = note
      ? `${buildConversationalReply(prompt)}\n\n> ${note}`
      : buildConversationalReply(prompt);

    const tokens = reply.match(/\S+\s*/g) || [reply];
    for (const token of tokens) {
      if (signal?.aborted) return;
      sendEvent('token', { text: token });
      await delay(10, signal);
    }

    sendEvent('done', { completed: true, steps: 0, mode: 'demo' });
    return;
  }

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
