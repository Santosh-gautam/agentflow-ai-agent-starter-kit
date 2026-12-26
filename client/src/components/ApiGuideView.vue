<template>
  <main class="relative z-10 flex-1 w-full overflow-y-auto">
    <div class="w-full max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <!-- Page Header -->
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/[0.07] pb-6">
        <div class="space-y-2">
          <div class="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] text-[10.5px] font-medium text-slate-300">
            <AppIcon name="key" :size="12" class="text-blue-400" />
            <span>Multi-Provider Setup · /api-guide</span>
          </div>
          <h2 class="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            API Key Setup Guide
          </h2>
          <p class="text-sm text-slate-400 max-w-xl leading-relaxed">
            Connect Gemini, Claude, DeepSeek, or OpenAI in seconds. Use the Settings sidebar for personal browser keys, or configure <code class="text-cyan-300 font-mono text-xs">server/.env</code> for shared deployments.
          </p>
        </div>

        <button
          type="button"
          @click="$emit('openSidebar')"
          class="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-all shadow-sm shadow-blue-600/20 flex items-center gap-2 shrink-0 self-start sm:self-auto"
        >
          <AppIcon name="sliders" :size="14" />
          <span>Open Settings Sidebar</span>
        </button>
      </div>

      <!-- Provider Tabs -->
      <div class="space-y-4">
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <button
            v-for="p in providers"
            :key="p.id"
            type="button"
            @click="selectedId = p.id"
            class="p-3.5 rounded-2xl border text-left transition-all flex flex-col gap-1"
            :class="selectedId === p.id
              ? 'bg-blue-600/12 border-blue-500/60 text-white shadow-md shadow-blue-950/30'
              : 'bg-white/[0.025] border-white/[0.07] text-slate-400 hover:bg-white/[0.05] hover:text-white'"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="text-sm font-semibold text-white flex items-center gap-2">
                <span>{{ p.icon }}</span>
                <span>{{ p.name }}</span>
              </span>
              <span
                v-if="hasKey(p.id) || p.serverKeyConfigured"
                class="w-2 h-2 rounded-full bg-emerald-400"
                title="Configured"
              ></span>
            </div>
            <span class="text-[11px] text-slate-400 truncate">{{ p.vendor }}</span>
          </button>
        </div>

        <!-- Selected Provider Walkthrough -->
        <div v-if="activeGuide" class="p-6 rounded-3xl bg-white/[0.025] border border-white/[0.08] space-y-6">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/[0.07]">
            <div class="space-y-1">
              <div class="flex items-center gap-2.5">
                <span class="text-xl">{{ activeGuide.icon }}</span>
                <h3 class="text-lg font-bold text-white">{{ activeGuide.name }} API Setup</h3>
                <span
                  class="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border"
                  :class="isConfigured(activeGuide.id)
                    ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
                    : 'bg-white/[0.04] text-slate-400 border-white/[0.08]'"
                >
                  {{ isConfigured(activeGuide.id) ? 'Connected' : 'Not Configured' }}
                </span>
              </div>
              <p class="text-xs text-slate-400">
                Expected prefix: <code class="text-cyan-300 font-mono">{{ activeGuide.keyPlaceholder }}</code> · Env variable: <code class="text-cyan-300 font-mono">{{ activeGuide.envVar }}</code>
              </p>
            </div>

            <a
              :href="activeGuide.docsUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="h-8 px-3.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-xs font-medium text-blue-300 hover:text-blue-200 flex items-center gap-1.5 transition-colors self-start"
            >
              <span>Open {{ activeGuide.vendor }} Console</span>
              <AppIcon name="arrow-ur" :size="13" />
            </a>
          </div>

          <!-- Steps -->
          <div class="grid gap-3">
            <div
              v-for="(step, idx) in activeGuide.steps"
              :key="idx"
              class="p-4 rounded-2xl bg-slate-950/60 border border-white/[0.06] flex items-start gap-3.5"
            >
              <div class="w-7 h-7 rounded-lg bg-blue-500/10 border border-blue-500/25 text-blue-300 font-mono font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                {{ idx + 1 }}
              </div>
              <div class="space-y-1 min-w-0">
                <h4 class="text-sm font-semibold text-white">{{ step.title }}</h4>
                <p class="text-xs text-slate-400 leading-relaxed">{{ step.description }}</p>
              </div>
            </div>
          </div>

          <!-- Supported Models List -->
          <div class="space-y-2.5">
            <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Available {{ activeGuide.name }} Models
            </p>
            <div class="grid sm:grid-cols-2 gap-2">
              <div
                v-for="m in activeGuide.models"
                :key="m.id"
                class="px-3.5 py-2.5 rounded-xl bg-slate-950/70 border border-white/[0.06] flex items-center justify-between gap-2"
              >
                <code class="text-xs font-mono text-cyan-300 truncate">{{ m.id }}</code>
                <span
                  v-if="m.id === activeGuide.defaultModel"
                  class="text-[9.5px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-300 border border-blue-500/25 shrink-0"
                >
                  Default
                </span>
              </div>
            </div>
          </div>

          <!-- Server .env Snippet -->
          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Optional Server <code class="font-mono text-slate-400">server/.env</code> Configuration
              </p>
              <button
                type="button"
                @click="copyEnvSnippet"
                class="h-7 px-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-[11px] font-medium text-slate-300 hover:text-white flex items-center gap-1.5 transition-colors"
              >
                <AppIcon :name="copied ? 'check' : 'copy'" :size="12" />
                <span>{{ copied ? 'Copied' : 'Copy .env line' }}</span>
              </button>
            </div>
            <pre class="p-3.5 rounded-xl bg-slate-950 border border-white/[0.06] text-xs font-mono text-emerald-300 overflow-x-auto">{{ envSnippet }}</pre>
          </div>
        </div>
      </div>

      <!-- Security Checklist -->
      <div class="p-5 rounded-2xl bg-white/[0.02] border border-white/[0.07] space-y-3">
        <div class="flex items-center gap-2 text-sm font-semibold text-white">
          <AppIcon name="shield" :size="16" class="text-emerald-400" />
          <span>Security &amp; Validation Checklist</span>
        </div>
        <div class="grid sm:grid-cols-2 gap-3 text-xs text-slate-400 leading-relaxed">
          <div class="p-3 rounded-xl bg-slate-950/50 border border-white/[0.05]">
            <p class="font-semibold text-slate-200 mb-1">Header-Only Transport</p>
            Keys are sent via <code class="text-cyan-300 font-mono">x-provider-api-key</code> and upstream auth headers — never in URL query strings or logs.
          </div>
          <div class="p-3 rounded-xl bg-slate-950/50 border border-white/[0.05]">
            <p class="font-semibold text-slate-200 mb-1">Zero Server Persistence</p>
            Keys entered in the sidebar stay strictly in your browser <code class="text-cyan-300 font-mono">localStorage</code> and are never saved to server disk.
          </div>
          <div class="p-3 rounded-xl bg-slate-950/50 border border-white/[0.05]">
            <p class="font-semibold text-slate-200 mb-1">Live Verification</p>
            Always click <strong>Verify Key</strong> in the sidebar to test authentication against the provider before chatting.
          </div>
          <div class="p-3 rounded-xl bg-slate-950/50 border border-white/[0.05]">
            <p class="font-semibold text-slate-200 mb-1">Restrict &amp; Rotate Keys</p>
            Apply API/project restrictions and spending caps in each provider's dashboard, especially for shared environments.
          </div>
        </div>
      </div>
    </div>
  </main>
</template>

<script setup>
import { computed, ref } from 'vue';
import AppIcon from './AppIcon.vue';

const props = defineProps({
  providers: { type: Array, required: true },
  activeProvider: { type: String, default: 'gemini' },
  providerKeys: { type: Object, default: () => ({}) },
});

defineEmits(['openSidebar']);

const selectedId = ref(props.activeProvider || 'gemini');
const copied = ref(false);

const PROVIDER_META = {
  gemini: {
    envVar: 'GEMINI_API_KEY',
    steps: [
      {
        title: 'Open Google AI Studio',
        description: 'Sign in with your Google account and open the API Keys dashboard.',
      },
      {
        title: 'Create a free API key',
        description: 'Click "Create API Key" and copy the generated key string (starts with AIzaSy...).',
      },
      {
        title: 'Paste, verify & save in Settings Sidebar',
        description: 'Click "Open Settings Sidebar", select Gemini, paste your key, click Verify Key, then Save & Apply.',
      },
    ],
  },
  claude: {
    envVar: 'ANTHROPIC_API_KEY',
    steps: [
      {
        title: 'Open Anthropic Console',
        description: 'Sign in at console.anthropic.com and navigate to Settings → API Keys.',
      },
      {
        title: 'Generate a new key',
        description: 'Click "Create Key", give it a descriptive name (e.g., AgentFlow), and copy the sk-ant-... value.',
      },
      {
        title: 'Configure Claude in the sidebar',
        description: 'Open the Settings sidebar, choose Claude, select a model (e.g. claude-sonnet-5-6), verify, and save.',
      },
    ],
  },
  deepseek: {
    envVar: 'DEEPSEEK_API_KEY',
    steps: [
      {
        title: 'Open DeepSeek Platform',
        description: 'Sign in at platform.deepseek.com and go to the API Keys section.',
      },
      {
        title: 'Create an API key',
        description: 'Click "Create new API key", copy the generated sk-... secret immediately (it is shown once).',
      },
      {
        title: 'Connect DeepSeek in AgentFlow',
        description: 'Open the Settings sidebar, select DeepSeek, pick deepseek-flash or deepseek-v4-pro, verify, and save.',
      },
    ],
  },
  openai: {
    envVar: 'OPENAI_API_KEY',
    steps: [
      {
        title: 'Open OpenAI Platform',
        description: 'Sign in at platform.openai.com and navigate to API Keys inside your project settings.',
      },
      {
        title: 'Create a project secret key',
        description: 'Generate a new secret key (starts with sk-proj-...) with appropriate usage limits.',
      },
      {
        title: 'Connect OpenAI in the sidebar',
        description: 'Open the Settings sidebar, choose OpenAI, select your GPT-6 model, verify your key, and save.',
      },
    ],
  },
};

const activeGuide = computed(() => {
  const base = props.providers.find((p) => p.id === selectedId.value) || props.providers[0];
  if (!base) return null;
  const meta = PROVIDER_META[base.id] || PROVIDER_META.gemini;
  return { ...base, ...meta };
});

const hasKey = (id) => Boolean((props.providerKeys[id] || '').trim());
const isConfigured = (id) => {
  const p = props.providers.find((x) => x.id === id);
  return hasKey(id) || Boolean(p?.serverKeyConfigured);
};

const envSnippet = computed(() => {
  if (!activeGuide.value) return '';
  return `${activeGuide.value.envVar}=your_${activeGuide.value.id}_api_key_here`;
});

const copyEnvSnippet = async () => {
  try {
    await navigator.clipboard.writeText(envSnippet.value);
    copied.value = true;
    setTimeout(() => { copied.value = false; }, 1800);
  } catch {
    // Ignore clipboard error
  }
};
</script>
