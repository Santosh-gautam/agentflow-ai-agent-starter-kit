# Contributing to AgentFlow Studio

Thank you for helping improve AgentFlow Studio! Contributions of bug fixes, new tools, provider adapters, security improvements, and documentation updates are welcome.

## Development Setup

```bash
git clone https://github.com/Santosh-gautam/agentflow-ai-agent-starter-kit.git
cd agentflow-ai-agent-starter-kit
npm run install:all
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:3001`

## Quality Guidelines

1. **Zero unnecessary runtime dependencies:** Prefer native Node 20+ APIs (`fetch`, `node:test`, `AbortSignal.timeout`).
2. **Security first:**
   - Never use `eval()` or `Function()`.
   - Never commit `.env` files or API keys.
   - Always validate runtime tool inputs through `server/utils/validateArgs.js`.
   - Always escape untrusted content before rendering HTML (`client/src/utils/markdown.js`).
3. **Honest tool metadata:** Mark every tool explicitly as `live`, `hybrid`, or `simulated`.
4. **Keep PRs focused:** One feature or fix per pull request makes reviews fast and clean.

## Before Opening a PR

Run both checks and ensure they pass:

```bash
npm test
npm run build
```

Use conventional commit messages such as `feat: ...`, `fix: ...`, `docs: ...`, `security: ...`, or `refactor: ...`.
