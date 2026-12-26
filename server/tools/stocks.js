import { config } from '../config.js';

const CRYPTO_MAP = new Map([
  ['BTC', 'bitcoin'],
  ['ETH', 'ethereum'],
  ['SOL', 'solana'],
]);

const BENCHMARK_QUOTES = new Map([
  ['AAPL', { name: 'Apple Inc.', price: 232.4, currency: 'USD', change: '+1.45%', cap: '$3.52T', exchange: 'NASDAQ' }],
  ['NVDA', { name: 'NVIDIA Corp.', price: 128.5, currency: 'USD', change: '+3.12%', cap: '$3.15T', exchange: 'NASDAQ' }],
  ['MSFT', { name: 'Microsoft Corp.', price: 448.2, currency: 'USD', change: '+0.88%', cap: '$3.33T', exchange: 'NASDAQ' }],
  ['GOOGL', { name: 'Alphabet Inc.', price: 182.1, currency: 'USD', change: '+1.15%', cap: '$2.28T', exchange: 'NASDAQ' }],
  ['TSLA', { name: 'Tesla Inc.', price: 245.8, currency: 'USD', change: '-0.95%', cap: '$780B', exchange: 'NASDAQ' }],
  ['RELIANCE', { name: 'Reliance Industries', price: 2950.0, currency: 'INR', change: '+0.65%', cap: '₹19.95T INR', exchange: 'NSE / BSE' }],
  ['TCS', { name: 'Tata Consultancy Services', price: 4280.0, currency: 'INR', change: '+1.10%', cap: '₹15.48T INR', exchange: 'NSE / BSE' }],
]);

/**
 * Financial Market Quote Tool
 * - Crypto (BTC, ETH, SOL): live feed via CoinGecko
 * - Equities: clearly labeled simulated benchmark quotes (no random fabrication)
 */
export const stockTool = {
  icon: '📈',
  source: 'hybrid',
  sampleArgs: { symbol: 'BTC' },
  declaration: {
    name: 'fetchStockPrice',
    description:
      'Fetch latest crypto prices (live: BTC, ETH, SOL) or benchmark equity quotes (simulated: AAPL, TSLA, NVDA, GOOGL, MSFT, RELIANCE, TCS).',
    parameters: {
      type: 'OBJECT',
      properties: {
        symbol: {
          type: 'STRING',
          description: 'Stock or Crypto ticker symbol (e.g., BTC, ETH, SOL, AAPL, NVDA, TSLA)',
        },
      },
      required: ['symbol'],
    },
  },
  async execute({ symbol }) {
    const ticker = symbol.trim().toUpperCase();

    if (CRYPTO_MAP.has(ticker)) {
      const coinId = CRYPTO_MAP.get(ticker);
      try {
        const url = `https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(coinId)}&vs_currencies=usd&include_24hr_change=true`;
        const res = await fetch(url, { signal: AbortSignal.timeout(config.FETCH_TIMEOUT_MS) });
        if (!res.ok) {
          throw new Error(`CoinGecko returned HTTP ${res.status}`);
        }
        const data = await res.json();
        const info = data[coinId];
        if (!info || typeof info.usd !== 'number') {
          throw new Error('Malformed CoinGecko response.');
        }

        const changeNum = typeof info.usd_24h_change === 'number' ? info.usd_24h_change : 0;
        const formattedChange = `${changeNum >= 0 ? '+' : ''}${changeNum.toFixed(2)}%`;

        return {
          symbol: ticker,
          assetName: coinId.charAt(0).toUpperCase() + coinId.slice(1),
          type: 'Cryptocurrency',
          priceUSD: info.usd,
          currency: 'USD',
          change24hPercent: formattedChange,
          exchange: 'CoinGecko Spot Feed',
          source: 'live',
          status: 'success',
          timestamp: new Date().toISOString(),
        };
      } catch (err) {
        return {
          symbol: ticker,
          type: 'Cryptocurrency',
          source: 'live',
          status: 'error',
          error: err.name === 'TimeoutError'
            ? 'CoinGecko request timed out.'
            : `Live crypto lookup failed: ${err.message}`,
        };
      }
    }

    if (BENCHMARK_QUOTES.has(ticker)) {
      const quote = BENCHMARK_QUOTES.get(ticker);
      return {
        symbol: ticker,
        assetName: quote.name,
        type: 'Equity (Benchmark Snapshot)',
        price: quote.price,
        currency: quote.currency,
        dailyChange: quote.change,
        marketCap: quote.cap,
        exchange: quote.exchange,
        source: 'simulated',
        status: 'success',
        note: 'Static benchmark snapshot for demo purposes (not a live brokerage feed).',
        timestamp: new Date().toISOString(),
      };
    }

    return {
      symbol: ticker,
      source: 'simulated',
      status: 'not_found',
      error: `Ticker "${ticker}" is not supported. Try live crypto (BTC, ETH, SOL) or benchmark equities (${Array.from(BENCHMARK_QUOTES.keys()).join(', ')}).`,
    };
  },
};
