# Security Policy

## Supported Versions

| Version | Supported |
| :--- | :---: |
| `1.4.x` (`main`) | ✅ |
| `< 1.4.0` | ❌ |

## Reporting a Vulnerability

If you discover a security vulnerability in AgentFlow Studio, **please do not open a public issue**.

Instead, report it privately via GitHub Security Advisories or email the maintainer directly through [hisantosh.com](https://www.hisantosh.com/). Please include:
- A clear description of the vulnerability and potential impact
- Steps to reproduce (or a minimal proof of concept)
- Any suggested fix if available

We aim to acknowledge reports within **48 hours** and release fixes promptly.

## Built-in Security Controls

- Zero `eval()` / `Function()` usage (custom recursive-descent math parser)
- Prototype-safe `Map`-based tool registry
- JSON Schema runtime validation on all tool executions
- XSS-safe HTML-escaping Markdown renderer
- Header-only API key transport (never in URL query strings)
- Security response headers, strict CORS allowlisting, `64 KB` body limit, and bounded sliding-window rate limiting
- Outbound fetch timeouts & `MAX_OUTPUT_TOKENS` caps across all providers
