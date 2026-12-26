<template>
  <main class="relative z-10 flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 overflow-y-auto space-y-6">
    <div class="space-y-1">
      <h2 class="text-xl font-black text-white flex items-center gap-2">
        <span>📐</span>
        <span>AgentFlow Architecture & Security Pipeline</span>
      </h2>
      <p class="text-xs text-slate-400">
        How multi-turn Gemini REST streaming, schema-validated tool execution, and XSS-safe rendering work together.
      </p>
    </div>

    <div class="grid gap-4">
      <div
        v-for="step in steps"
        :key="step.num"
        class="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-start gap-4 shadow-sm"
      >
        <div
          class="w-8 h-8 rounded-xl font-black flex items-center justify-center shrink-0 border"
          :class="step.badgeClass"
        >
          {{ step.num }}
        </div>
        <div class="space-y-1">
          <h4 class="text-sm font-bold text-white">{{ step.title }}</h4>
          <p class="text-xs text-slate-400 leading-relaxed">{{ step.description }}</p>
        </div>
      </div>
    </div>
  </main>
</template>

<script setup>
const steps = [
  {
    num: 1,
    title: 'Hardened Request & Multi-Turn Context Dispatch',
    badgeClass: 'bg-blue-600/20 border-blue-500/40 text-blue-400',
    description:
      'Requests pass security headers, strict CORS allowlisting, 64 KB body cap, and bounded sliding-window rate limiting. Prior conversation history is sanitized and sent to Gemini via the x-goog-api-key header (never URL query params).',
  },
  {
    num: 2,
    title: 'Real-Time SSE Streaming & Function Call Detection',
    badgeClass: 'bg-indigo-600/20 border-indigo-500/40 text-indigo-400',
    description:
      'The backend streams directly from Gemini\'s streamGenerateContent SSE endpoint using native Node fetch and AbortSignal cancellation when a user stops generation or disconnects.',
  },
  {
    num: 3,
    title: 'Map-Based Tool Registry & Schema Validation',
    badgeClass: 'bg-emerald-600/20 border-emerald-500/40 text-emerald-400',
    description:
      'Every tool invocation is resolved via a prototype-safe Map, validated against its JSON Schema declaration (required fields, types, enums, lengths), executed with outbound fetch timeouts or safe recursive-descent math parsing, and streamed as tool_start / tool_result events.',
  },
  {
    num: 4,
    title: 'XSS-Safe Markdown & Live/Simulated Transparency',
    badgeClass: 'bg-cyan-600/20 border-cyan-500/40 text-cyan-400',
    description:
      'All model text is HTML-escaped before formatting safe markdown constructs and http(s) links. Every tool result carries an explicit Live or Simulated badge so benchmark snapshots are never misrepresented.',
  },
];
</script>
