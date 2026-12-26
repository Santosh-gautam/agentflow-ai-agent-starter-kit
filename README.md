<div align="center">

<img src="docs/cover.jpg" alt="AgentFlow Studio — Multi-Provider AI Agent Starter Kit" width="100%" />

# ⚡ AgentFlow Studio

**Security-hardened, multi-provider Autonomous AI Agent Starter Kit — Node.js + Vue 3**

Build production-ready AI agents with **Gemini, Claude, DeepSeek & OpenAI**, schema-validated **Tool Calling**, silky-smooth **SSE streaming**, **live Voice-to-Text preview**, and **zero bloated LLM SDK dependencies**.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D20.0.0-brightgreen.svg)](https://nodejs.org/)
[![Vue 3](https://img.shields.io/badge/Vue-3.5+-42b883.svg)](https://vuejs.org/)
[![Tests](https://img.shields.io/badge/Tests-19%20passing-success.svg)](#-testing--verification)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-indigo.svg)](#-contributing)

[Quick Start](#-quick-start) · [Providers](#-supported-ai-providers) · [Tools](#-built-in-tools) · [API Reference](#-api-reference) · [Security](#-security-architecture) · [Add a Tool](#-adding-a-custom-tool) · [Roadmap](#-roadmap)

</div>

---

## ✨ Why AgentFlow Studio?

Most AI starter kits stop at a single-provider `fetch` wrapper with `eval()` math, unsanitized `v-html`, and hardcoded models. **AgentFlow Studio** is engineered as a clean, honest, contributor-friendly foundation you can actually fork and ship:

- **Multi-Provider Native Streaming (Zero LLM SDK Bloat):** Direct REST + SSE adapters over native Node `fetch` for **Google Gemini**, **Anthropic Claude**, **DeepSeek**, and **OpenAI** — switch providers anytime from the slide-over Settings sidebar.
- **Smooth ChatGPT-Style Typewriter UX:** Adaptive client-side typing queue with instant **Stop** cancellation and real server-side abort propagation on client disconnect.
- **Autonomous Tool-Calling Loop:** Parallel function calls, de-duplication memoization, `MAX_AGENT_STEPS` guardrails, and runtime JSON Schema validation before every tool executes.
- **SPA Routing & Persistent Chat History:** Native History API routes (`/chat`, `/chat/:id`, `/playground`, `/pipeline`, `/api-guide`) with collapsible left chat history sidebar, search, chronological grouping, inline rename, and delete confirmation dialog.
- **Live Voice-to-Text Preview (Never Auto-Sends):** Continuous interim speech recognition (`EN` / `HI`) with animated waveform, live transcript preview, **Cancel** / **Done** controls, and auto-focus for review & editing before sending.
- **Clean Text-to-Speech & Clean Copy:** Strips emojis, markdown symbols, code fences, and raw URLs for natural speech output (with auto Hindi voice detection for Devanagari); **Copy** strips `**` / `###` / `` ` `` markers so pasted text stays crisp everywhere.
- **Demo Sandbox Mode:** Runs out of the box with zero API keys — friendly conversational replies for casual chat plus live weather, crypto, chart, and math tools.
- **Cost Protection:** Configurable `MAX_OUTPUT_TOKENS` hard cap across all 4 providers (`600` default) plus concise-response system guardrails.

---

## 🤖 Supported AI Providers

Bring your own key (**BYOK**) in the right-side **Settings Sidebar** (stored strictly in browser `localStorage`) or configure server-side keys in `server/.env`.

| Provider | Vendor | Active Models | Env Variable | Get API Key |
| :--- | :--- | :--- | :--- | :--- |
| ✨ **Gemini** | Google AI | `gemini-3.8-flash` *(default)*, `gemini-3.7-flash`, `gemini-3.5-flash-lite`, `gemini-flash-latest` | `GEMINI_API_KEY` | [Google AI Studio](https://aistudio.google.com/app/apikey) |
| 🟠 **Claude** | Anthropic | `claude-sonnet-5-6` *(default)*, `claude-opus-5-6`, `claude-fable-5-2`, `claude-haiku-5-5` | `ANTHROPIC_API_KEY` | [Anthropic Console](https://console.anthropic.com/settings/keys) |
| 🐋 **DeepSeek** | DeepSeek AI | `deepseek-flash` *(default)*, `deepseek-v4-pro` | `DEEPSEEK_API_KEY` | [DeepSeek Platform](https://platform.deepseek.com/api_keys) |
| 🟢 **OpenAI** | OpenAI | `gpt-6.2-sol` *(default)*, `gpt-6.3-astra`, `gpt-6.1-terra`, `gpt-6-luna` | `OPENAI_API_KEY` | [OpenAI Platform](https://platform.openai.com/api-keys) |

> **Built-in Live Key Verification:** Click **Verify Key** in the Settings Sidebar (`POST /api/keys/verify`) to test authentication against the selected provider before chatting. Legacy Gemini model aliases (`gemini-2.0-flash`, `gemini-1.5-flash`, etc.) automatically resolve to `gemini-3.8-flash`.

---

## 🧰 Built-in Tools

Every tool explicitly reports whether its data is `live` or `simulated` — rendered as a clear badge in Chat, Playground, and the Tool Catalog modal.

| Tool | Source | Description |
| :--- | :--- | :--- |
| `getLiveWeather` | **Live** | Real-time weather via [Open-Meteo](https://open-meteo.com/) geocoding & forecast APIs (no API key needed). |
| `fetchStockPrice` | **Hybrid** | Live spot quotes for crypto (`BTC`, `ETH`, `SOL`) via CoinGecko; static benchmark snapshots (`simulated`) for `AAPL`, `NVDA`, `MSFT`, `GOOGL`, `TSLA`, `RELIANCE`, `TCS`. Never fabricates random prices. |
| `generate_chart_visualization` | **Live** | Validates matching label/value arrays and renders inline bar/line/pie charts scaled accurately against `maxValue`. |
| `calculate_expression` | **Live** | Zero-dependency recursive-descent math parser (`+ - * / % ^`, parentheses, `sqrt`, `abs`, `round`, `floor`, `ceil`, `min`, `max`, `pow`, `log`, `ln`, `pi`, `e`) — zero `eval()` / `Function()`. |
| `fetch_market_or_tech_info` | **Simulated** | Reference/FX placeholder designed to be swapped for Tavily, Brave Search, or Serper in production. |

---

## ⚡ Quick Start

### Prerequisites
- **Node.js** `>= 20.0.0` (tested on Node `v24`)
- **npm** `>= 10`

### 1. Clone & install dependencies
```bash
git clone https://github.com/Santosh-gautam/agentflow-ai-agent-starter-kit.git
cd agentflow-ai-agent-starter-kit
npm run install:all
```

### 2. Optional — configure server environment
- **PowerShell:** `Copy-Item server/.env.example server/.env`
- **CMD:** `copy server\.env.example server\.env`
- **macOS / Linux:** `cp server/.env.example server/.env`

*(Optional: Leave all API keys blank to run immediately in **Demo Sandbox** mode, or paste your key in the **Models & Keys** sidebar inside the UI.)*

### 3. Run backend & frontend together (cross-platform!)
```bash
npm run dev
```

Open **http://localhost:5173** in your browser! *(Backend runs on `http://localhost:3001`.)*

You can also run them separately:
```bash
npm run dev:server   # Express + SSE backend (node --watch)
npm run dev:client   # Vite + Vue 3 frontend
```

---

## ⚙️ Environment Variables

All configuration lives in `server/.env` (template at [`server/.env.example`](server/.env.example)):

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `3001` | Backend HTTP port |
| `GEMINI_API_KEY` | *(empty)* | Optional server-side Google Gemini key |
| `ANTHROPIC_API_KEY` | *(empty)* | Optional server-side Anthropic Claude key |
| `DEEPSEEK_API_KEY` | *(empty)* | Optional server-side DeepSeek key |
| `OPENAI_API_KEY` | *(empty)* | Optional server-side OpenAI key |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated allowed browser origins |
| `TRUST_PROXY` | `false` | Enable **only** behind a trusted reverse proxy (Nginx, Render, Railway, Cloudflare) |
| `RATE_LIMIT_WINDOW_MS` | `60000` | Sliding rate-limit window duration (ms) |
| `RATE_LIMIT_MAX_AGENT` | `30` | Max `/api/agent/stream` requests per IP per window |
| `RATE_LIMIT_MAX_TOOLS` | `60` | Max `/api/tools/execute` requests per IP per window |
| `RATE_LIMIT_MAX_VERIFY` | `15` | Max `/api/keys/verify` requests per IP per window |
| `MAX_OUTPUT_TOKENS` | `600` | Hard output token cap sent to every LLM provider |
| `FETCH_TIMEOUT_MS` | `8000` | Outbound tool fetch timeout (ms) |
| `LLM_API_TIMEOUT_MS` | `25000` | Outbound LLM streaming request timeout (ms) |

---

## 🏗 Architecture

```mermaid
flowchart LR
  UI["Vue 3 Client\n(SPA Routes + Sidebar)"] -->|"POST /api/agent/stream\nx-provider-api-key header"| API["Express Server\n(Security + Rate Limit)"]
  API --> RUNNER["Provider Runner\n(Gemini / Claude / DeepSeek / OpenAI)"]
  API -->|"No Key Fallback"| DEMO["Demo Sandbox Agent"]
  RUNNER -->|"SSE: status / tool_start\ntool_result / token / done"| UI
  RUNNER <-->|"Validate JSON Schema"| REG["Map Tool Registry\n(5 Tools)"]
  REG --> LIVE["Open-Meteo / CoinGecko\nSafe Math Parser"]
```

### Project Structure

```text
agentflow-ai-agent-starter-kit/
├── scripts/
│   └── dev.mjs                       # Cross-platform parallel dev runner (Windows/macOS/Linux)
├── server/
│   ├── config.js                     # Env config, CORS allowlist, provider catalog & model resolver
│   ├── index.js                      # Express app, routes, SSE stream & global error handlers
│   ├── middleware/
│   │   └── security.js               # Hardening headers & bounded sliding-window rate limiter
│   ├── services/
│   │   ├── geminiClient.js           # Native fetch Gemini SSE client + key verifier
│   │   ├── providerRunner.js         # Unified multi-provider agentic tool-calling loop
│   │   ├── demoAgent.js              # Friendly Demo Sandbox fallback (Hinglish + English)
│   │   └── providers/
│   │       ├── claude.js             # Anthropic Messages API SSE + tool_use adapter
│   │       ├── openaiCompatible.js   # OpenAI & DeepSeek Chat Completions SSE adapter
│   │       └── schemaUtils.js        # JSON Schema normalizer & error classification
│   ├── tools/
│   │   ├── index.js                  # Prototype-safe Map registry & executeTool() validator
│   │   ├── weather.js                # Live Open-Meteo weather tool
│   │   ├── stocks.js                 # Live crypto (CoinGecko) + benchmark equities
│   │   ├── chartData.js              # Structured chart payload generator
│   │   ├── calculator.js             # Safe math tool wrapper
│   │   └── webSearch.js              # Simulated reference lookup placeholder
│   ├── utils/
│   │   ├── safeMath.js               # Recursive-descent parser (no eval / Function)
│   │   └── validateArgs.js           # Schema-driven runtime argument & history validator
│   ├── tests/                        # Native Node test suite (19 tests)
│   └── .env.example
└── client/
    └── src/
        ├── App.vue                   # App shell, routes, live voice preview composer
        ├── composables/
        │   ├── useRouter.js          # Zero-dep History API SPA router
        │   ├── useChatSessions.js    # Persistent localStorage chat store
        │   └── useAgentChat.js       # SSE client + adaptive typewriter stream queue
        ├── utils/
        │   └── markdown.js           # XSS-safe renderer + toPlainCopyText() + toSpeakableText()
        └── components/
            ├── AppIcon.vue           # Crisp inline SVG icon set
            ├── TopNav.vue            # Responsive header & segmented nav
            ├── ChatHistorySidebar.vue# Collapsible left chat list (search, group, rename)
            ├── ChatView.vue          # Hero, suggestions, messages, auto-scroll, speak/copy
            ├── ToolResultCard.vue    # Live/Simulated cards + scaled chart bars + JSON inspector
            ├── PlaygroundView.vue    # Dynamic tool runner with inline JSON/schema validation
            ├── PipelineView.vue      # Visual architecture walkthrough
            ├── ApiGuideView.vue      # Full /api-guide route page (all 4 providers)
            ├── SettingsSidebar.vue   # Slide-over right AI provider & key vault drawer
            ├── ToolsModal.vue        # Registered tool catalog viewer
            └── ConfirmDialog.vue     # In-app delete confirmation modal
```

---

## 🔌 API Reference

| Method | Endpoint | Rate Limited | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/health` | — | Server status, default provider/model, `providersCount`, `toolsCount` |
| `GET` | `/api/providers` | — | Provider catalog + `serverKeyConfigured` booleans (never leaks keys) |
| `GET` | `/api/tools` | — | Dynamic JSON Schema tool catalog with `source` & `sampleArgs` |
| `POST` | `/api/keys/verify` | ✅ | Validates `{ provider, apiKey, model }` format & tests upstream auth |
| `POST` | `/api/tools/execute` | ✅ | Executes `{ toolName, args }` after strict runtime schema validation |
| `POST` | `/api/agent/stream` | ✅ | Multi-turn SSE agent stream accepting `{ prompt, provider, model, history }` |

### SSE Event Types (`/api/agent/stream`)
- `status` — Connection/planning progress message
- `tool_start` — `{ name, args, step }` emitted right before tool execution
- `tool_result` — `{ name, args, result, latencyMs }` emitted with validated output
- `token` — `{ text }` real-time streamed text chunk
- `done` — `{ completed, totalSteps, provider, modelUsed, mode }`
- `error` — `{ code?, message }` clean user-facing error (e.g., invalid key never silently masked)

---

## 🛠 Adding a Custom Tool

Create a file in `server/tools/myTool.js`:

```javascript
export const myTool = {
  icon: '📦',
  source: 'live', // 'live' | 'hybrid' | 'simulated'
  sampleArgs: { orderId: 'ORD-1042' },
  declaration: {
    name: 'lookup_order_status',
    description: 'Fetches order shipping status by order ID.',
    parameters: {
      type: 'OBJECT',
      properties: {
        orderId: { type: 'STRING', description: 'Unique order identifier' },
      },
      required: ['orderId'],
    },
  },
  async execute({ orderId }) {
    // Query your database or API with AbortSignal.timeout(...)
    return { orderId, status: 'Shipped', source: 'live' };
  },
};
```

Register it in `server/tools/index.js` by adding `myTool` to the `tools` array. AgentFlow automatically:
1. Validates all runtime inputs against `declaration.parameters`.
2. Exposes it to Gemini, Claude, DeepSeek, and OpenAI (schema normalization handled automatically).
3. Lists it in `GET /api/tools`, the **Tools** modal, and the **Tool Playground**!

---

## 🔒 Security Architecture

- **No `eval()` or `Function()`:** Safe recursive-descent math parser with length, recursion, and exponent bounds.
- **Prototype-Safe Tool Lookup:** `Map`-based registry rejects `__proto__`, `constructor`, `toString`, and unknown tool names.
- **Runtime Input Validation:** Enforces required properties, types, enums, max lengths, and rejects unknown keys on every tool call; rejects malformed JSON, arrays as `args`, null bytes, invalid providers, and whitespace-containing keys.
- **XSS-Safe Rendering:** `renderSafeMarkdown()` escapes all raw HTML *before* applying markdown formatting and allows only `http(s)` links with `rel="noopener noreferrer"`.
- **Header-Only API Key Transport:** Uses `x-provider-api-key` (client → server) and upstream auth headers (`x-goog-api-key`, `x-api-key`, `Authorization: Bearer`) — keys are never placed in URL query strings.
- **HTTP Hardening & Bounded Rate Limiting:** `nosniff`, `DENY`, `CSP`, `no-referrer`, `x-powered-by` disabled, configurable CORS allowlist, `64 KB` JSON payload cap, and bounded sliding-window rate limiter respecting Express `trust proxy`.
- **Resilient Networking:** `AbortSignal.timeout()` on all outbound requests and `res.on('close')` stream cancellation when users stop or disconnect.

---

## ✅ Testing & Verification

```bash
npm test      # Runs 19 native Node unit, security & HTTP integration tests
npm run build # Builds the optimized Vite production bundle in client/dist/
```

---

## 🗺 Roadmap

Shipping focused weekly updates — one high-impact feature at a time:

- [ ] **Real Web Search Tool** (Tavily / Brave Search integration replacing simulated placeholder)
- [ ] **RAG / Chat with PDF & Docs** (chunking, embeddings, cited answers)
- [ ] **Local LLM Support** (Ollama / LM Studio as a 5th provider in the Settings sidebar)
- [ ] **Agent Personas / Modes** (Coder, Researcher, Finance, Custom System Prompts)
- [ ] **Token & Cost Tracker** (per-message and per-session usage metrics)
- [ ] **MCP Server Plug-in Support**
- [ ] **Optional Database Persistence & Auth** (SQLite / Postgres for cross-device sync)

---

## 🤝 Contributing

Contributions, issues, and feature ideas are warmly welcome!

1. Fork the repository
2. Create your feature branch (`git checkout -b feat/my-feature`)
3. Run `npm test && npm run build` to verify everything passes
4. Commit with clear messages and open a Pull Request

---

## 📄 License & Author

Released under the **[MIT License](LICENSE)** — free for personal, open-source, and commercial use.

Built with ❤️ by **[Santosh Gautam](https://www.hisantosh.com/)**
- Portfolio: [hisantosh.com](https://www.hisantosh.com/)
- GitHub: [@Santosh-gautam](https://github.com/Santosh-gautam)

If AgentFlow Studio helped you build faster, consider giving it a ⭐ on GitHub!
