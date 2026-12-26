# Changelog

All notable changes to **AgentFlow Studio** are documented here.

## [1.4.0] - 2026-12-27

### Added
- **Multi-Provider AI Engine (Zero LLM SDK bloat):** Native `fetch` SSE streaming and tool-calling adapters for **Google Gemini**, **Anthropic Claude**, **DeepSeek**, and **OpenAI**.
- **Slide-Over Settings Sidebar (`SettingsSidebar.vue`):** Per-provider key vault in `localStorage`, model selector, live key verification (`POST /api/keys/verify`), and inline format validation.
- **Dedicated `/api-guide` Route Page (`ApiGuideView.vue`):** Full setup walkthroughs, model lists, copyable `.env` snippets, and security checklist for all 4 providers.
- **SPA Routing & Persistent Chat History:** Native History API router (`/chat`, `/chat/:id`, `/playground`, `/pipeline`, `/api-guide`) with collapsible left sidebar, search, chronological grouping, inline rename, and delete confirmation dialog (`ConfirmDialog.vue`).
- **Live Voice-to-Text Preview:** Continuous interim dictation (`EN`/`HI`) with waveform indicator, timer, **Cancel** / **Done** controls, and review-before-send safety.
- **Smooth Typewriter Streaming & Cost Protection:** Adaptive client-side typing queue and `MAX_OUTPUT_TOKENS=600` hard limit across all providers.
- **Security Hardening & Test Suite:** Safe recursive-descent math parser, prototype-safe `Map` tool registry, schema-driven runtime argument validation, hardening headers, bounded sliding-window rate limiter, fetch timeouts, and 19 automated Node tests.
- **Open-Source Standards:** GitHub Actions CI workflow, Issue/PR templates, `CONTRIBUTING.md`, `SECURITY.md`, `LICENSE` (MIT), and upgraded `README.md`.

### Fixed
- Fixed Vite dev proxy collision where `/api-guide` was incorrectly forwarded to the backend (`^/api(/|$)`).
- Fixed SSE client-disconnect detection (`res.on('close')` instead of `req.on('close')` on Node 18+).
- Fixed XSS vulnerability in markdown rendering (`renderSafeMarkdown()`).
- Fixed TTS reading emojis and markdown symbols aloud (`toSpeakableText()`).
- Fixed Copy button including raw markdown markers (`toPlainCopyText()`).
- Fixed Demo Sandbox triggering simulated search tool on casual greetings.
- Fixed navbar right-edge clipping on medium viewports.
- Fixed chat auto-scroll to bottom on refresh and switching saved chats.

## [1.0.0] - Initial Release
- Initial Express + SSE backend with Google Gemini tool calling and Vue 3 + Tailwind CSS UI.
