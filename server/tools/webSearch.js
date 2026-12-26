/**
 * Simulated Knowledge & Reference Lookup Tool
 * Clearly marked as simulated so demos never masquerade as live web search.
 */
export const webSearchTool = {
  icon: '🔍',
  source: 'simulated',
  sampleArgs: { topic: 'Model Context Protocol (MCP)' },
  declaration: {
    name: 'fetch_market_or_tech_info',
    description:
      'Returns simulated reference notes for sample topics (FX USD_TO_INR, Bitcoin, Ethereum, MCP/AI Agents). Replace with a real search API in production.',
    parameters: {
      type: 'OBJECT',
      properties: {
        topic: {
          type: 'STRING',
          description: "Topic or asset to look up (e.g. 'USD_TO_INR', 'Model Context Protocol', 'Vue3_SSE')",
        },
      },
      required: ['topic'],
    },
  },
  async execute({ topic }) {
    const raw = topic.trim();
    const key = raw.toLowerCase();

    if (key.includes('usd') && key.includes('inr')) {
      return {
        topic: raw,
        rate: 86.85,
        base: 'USD',
        target: 'INR',
        source: 'simulated',
        note: 'Static reference FX rate for demo purposes.',
        status: 'success',
        timestamp: new Date().toISOString(),
      };
    }

    if (key.includes('btc') || key.includes('bitcoin')) {
      return {
        topic: raw,
        summary: 'Use the fetchStockPrice tool with symbol "BTC" for live CoinGecko spot pricing.',
        source: 'simulated',
        status: 'success',
        timestamp: new Date().toISOString(),
      };
    }

    if (key.includes('eth') || key.includes('ethereum')) {
      return {
        topic: raw,
        summary: 'Use the fetchStockPrice tool with symbol "ETH" for live CoinGecko spot pricing.',
        source: 'simulated',
        status: 'success',
        timestamp: new Date().toISOString(),
      };
    }

    if (key.includes('mcp') || key.includes('protocol')) {
      return {
        topic: raw,
        summary:
          'Model Context Protocol (MCP) is an open standard enabling AI agents to connect securely to tools, databases, and external APIs via schema-validated JSON interfaces.',
        source: 'simulated',
        status: 'success',
        timestamp: new Date().toISOString(),
      };
    }

    return {
      topic: raw,
      summary: `No real web-search backend is configured. Showing simulated placeholder note for "${raw}". Wire this tool to Tavily, Brave Search, or Serper in production.`,
      source: 'simulated',
      status: 'success',
      timestamp: new Date().toISOString(),
    };
  },
};
