# ⚡ AgentFlow Studio — Autonomous AI Agent Starter Kit (Node.js + Vue 3)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Node.js Version](https://img.shields.io/badge/node-%3E%3D20.0.0-brightgreen.svg)](https://nodejs.org/)
[![Vue 3](https://img.shields.io/badge/Vue-3.5+-emerald.svg)](https://vuejs.org/)

A security-hardened, open-source starter kit for building **Autonomous Multi-Turn AI Agents** with schema-validated **Tool Calling**, real-time **Gemini SSE streaming**, and a modular **Vue 3** frontend — with zero bloated runtime dependencies.

Built with ❤️ by **[Santosh Gautam](https://www.hisantosh.com/)** · [GitHub @Santosh-gautam](https://github.com/Santosh-gautam)

---

## 🚀 Key Features

- **Real Multi-Turn Gemini SSE Streaming**: Calls Gemini's `streamGenerateContent?alt=sse` endpoint directly via native Node `fetch` using the `x-goog-api-key` header (never exposing API keys in URL query strings).
- **Active 2026 Gemini Models**: Supports `gemini-3.8-flash`, `gemini-3.7-flash`, `gemini-3.5-flash-lite`, and `gemini-flash-latest` with graceful legacy aliasing.
- **Zero-Dependency Security Hardening**:
  - **Safe Math Evaluator** (`server/utils/safeMath.js`): Recursive-descent parser (no `eval()` or `Function()`), supports `sqrt`, `pow`, `^`, constants, and avoids floating-point display noise.
  - **Schema-Driven Argument Validation** (`server/utils/validateArgs.js`): Enforces required fields, types, enums, max lengths, and rejects unknown keys on every tool call.
  - **Prototype-Safe `Map` Tool Registry**: Rejects prototype keys like `__proto__`, `constructor`, and `toString`.
  - **HTTP Security Middleware**: Hardening headers (`nosniff`, `DENY`, `CSP`, `no-referrer`), configurable CORS allowlisting, 64 KB body size cap, and bounded sliding-window rate limiting on all API endpoints.
  - **XSS-Safe Markdown Renderer** (`client/src/utils/markdown.js`): Escapes all HTML before applying safe markdown constructs and `http(s)` links.
  - **Outbound Fetch Timeouts & Abort Propagation**: Uses `AbortSignal.timeout()` on external calls and cancels in-flight Gemini streams on client disconnect.
- **Honest Live vs Simulated Badges**: Every tool declares whether its output is `live` or `simulated` (no fabricated random stock prices).
- **Interactive Tool Playground & Live Key Verification**: Dynamic tool catalog loaded directly from `/api/tools`, inline JSON validation, and real `POST /api/keys/verify`.
- **Demo Sandbox Mode**: Works out of the box without an API key.

---

## 🧰 Registered Tools

| Tool | Source | Description |
| :--- | :--- | :--- |
| `getLiveWeather` | **Live** (Open-Meteo) | Real-time weather for any city (no API key required). |
| `fetchStockPrice` | **Hybrid** | Live CoinGecko quotes for `BTC`, `ETH`, `SOL`; static benchmark snapshots (`simulated`) for `AAPL`, `NVDA`, `MSFT`, `GOOGL`, `TSLA`, `RELIANCE`, `TCS`. |
| `generate_chart_visualization` | **Live** | Structured bar/line/pie chart payload with validated arrays and max-value bar scaling. |
| `calculate_expression` | **Live** | Safe recursive-descent math evaluator supporting operators, `^`, `sqrt()`, `round()`, `min()`, `max()`, `pi`, `e`. |
| `fetch_market_or_tech_info` | **Simulated** | Reference notes placeholder (swap for Tavily/Brave/Serper in production). |

---

## ⚡ Quick Start

### 1. Install dependencies
```bash
npm run install:all
```

### 2. Optional: Configure `server/.env`
- **PowerShell:** `Copy-Item server/.env.example server/.env`
- **CMD:** `copy server\.env.example server\.env`
- **macOS / Linux:** `cp server/.env.example server/.env`

Add your free Gemini API key from [Google AI Studio](https://aistudio.google.com/app/apikey), or leave it blank to run in Demo Sandbox mode.

### 3. Run both Server & Client (cross-platform!)
```bash
npm run dev
```
Or run separately:
```bash
npm run dev:server   # http://localhost:3001
npm run dev:client   # http://localhost:5173
```

### 4. Run Tests & Production Build
```bash
npm test
npm run build
```

---

## 📁 Architecture

```
agentflow-ai-agent-starter-kit/
├── scripts/dev.mjs              # Cross-platform parallel dev launcher
├── server/
│   ├── config.js                # Env config, CORS allowlist, model resolver
│   ├── middleware/security.js   # Security headers & bounded rate limiter
│   ├── services/
│   │   ├── geminiClient.js      # Zero-dep Gemini SSE + key verifier
│   │   └── demoAgent.js         # Sandbox fallback reasoning engine
│   ├── tools/                   # Map-based registry + 5 tools
│   ├── utils/
│   │   ├── safeMath.js          # Safe math parser (no eval/Function)
│   │   └── validateArgs.js      # JSON Schema runtime validator
│   ├── tests/                   # Node native test suite
│   └── index.js                 # Express server & SSE routes
└── client/
    └── src/
        ├── components/          # TopNav, ChatView, ToolResultCard, Playground, Pipeline, Modals
        ├── composables/         # useAgentChat.js (SSE + history + abort)
        ├── utils/markdown.js    # XSS-safe markdown renderer
        └── App.vue              # Clean app shell
```

---

## 📄 License

MIT License — free for personal, open-source, and commercial use.
