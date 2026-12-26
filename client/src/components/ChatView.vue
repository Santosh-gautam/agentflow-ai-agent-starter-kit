<template>
  <main ref="scrollContainer" class="relative z-10 flex-1 w-full overflow-y-auto flex flex-col">
    <div class="w-full max-w-3xl mx-auto px-4 sm:px-6 flex-1 flex flex-col" :class="messages.length === 0 ? 'justify-center py-6' : 'py-5 space-y-5'">
      <!-- Executive-Grade New Chat Empty State -->
      <div v-if="messages.length === 0" class="w-full space-y-6">
        <div class="text-center space-y-3.5">
          <!-- Minimal Provider Compatibility Strip -->
          <div class="inline-flex flex-wrap items-center justify-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.03] border border-white/[0.08] text-[11px] text-slate-400">
            <span
              v-for="p in providers"
              :key="p.id"
              class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full transition-colors"
              :class="p.id === activeProviderId ? 'bg-white/[0.08] text-white font-medium' : 'text-slate-400'"
            >
              <span
                class="w-1.5 h-1.5 rounded-full"
                :class="hasProviderKey(p.id) || p.serverKeyConfigured ? 'bg-emerald-400' : 'bg-slate-600'"
              ></span>
              <span>{{ p.name }}</span>
            </span>
          </div>

          <div class="space-y-2">
            <h2 class="text-3xl sm:text-4xl font-bold tracking-tight bg-gradient-to-b from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
              What would you like to run?
            </h2>
            <p class="text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
              Multi-step tool calling, live SSE streaming, and real-time voice preview across your favorite AI models.
            </p>
          </div>
        </div>

        <!-- Compact Status Strip -->
        <div
          class="p-3 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors"
          :class="userApiKey
            ? 'bg-emerald-500/[0.045] border-emerald-500/20'
            : 'bg-white/[0.02] border-white/[0.07]'"
        >
          <div class="flex items-center gap-3 min-w-0">
            <div
              class="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border"
              :class="userApiKey
                ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                : 'bg-blue-500/10 border-blue-500/20 text-blue-300'"
            >
              <AppIcon :name="userApiKey ? 'shield' : 'key'" :size="15" />
            </div>
            <div class="min-w-0">
              <p class="text-xs font-semibold text-white flex items-center gap-2 flex-wrap">
                <span>{{ userApiKey ? `${providerName} Live` : 'Sandbox Demo Mode' }}</span>
                <span class="text-[10px] font-mono text-slate-400 bg-white/[0.05] border border-white/[0.07] px-1.5 py-0.5 rounded">
                  {{ selectedModel }}
                </span>
              </p>
              <p class="text-[11px] text-slate-400 truncate">
                {{ userApiKey
                  ? 'Live multi-turn streaming & parallel tool calling enabled.'
                  : 'Try prompts now, or connect an API key in the sidebar for live models.' }}
              </p>
            </div>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            <button
              @click="$emit('openKeyGuide')"
              class="h-8 px-3 rounded-lg text-xs font-medium text-slate-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] transition-colors flex items-center gap-1.5"
            >
              <AppIcon name="book" :size="13" />
              <span>API Guide</span>
            </button>
            <button
              @click="$emit('openSettings')"
              class="h-8 px-3 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5"
              :class="userApiKey
                ? 'bg-white/[0.08] hover:bg-white/[0.12] text-white border border-white/[0.1]'
                : 'bg-blue-600 hover:bg-blue-500 text-white shadow-sm shadow-blue-600/25'"
            >
              <AppIcon name="sliders" :size="13" />
              <span>{{ userApiKey ? 'Switch' : 'Connect Key' }}</span>
            </button>
          </div>
        </div>

        <!-- Refined Prompt Cards -->
        <div class="space-y-2.5">
          <div class="flex items-center justify-between px-0.5">
            <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Suggested actions
            </p>
            <span class="text-[11px] text-slate-500">Click to run</span>
          </div>

          <div class="grid sm:grid-cols-2 gap-2.5">
            <button
              v-for="s in suggestions"
              :key="s.title"
              @click="$emit('selectPrompt', s.prompt)"
              class="group p-4 rounded-2xl bg-white/[0.02] hover:bg-white/[0.045] border border-white/[0.07] hover:border-blue-500/35 text-left transition-all duration-150 flex flex-col gap-2"
            >
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2.5 min-w-0">
                  <div class="w-8 h-8 rounded-xl bg-white/[0.04] border border-white/[0.07] group-hover:bg-blue-500/10 group-hover:border-blue-500/25 group-hover:text-blue-300 text-slate-300 flex items-center justify-center transition-colors shrink-0">
                    <AppIcon :name="s.iconName" :size="15" />
                  </div>
                  <div class="min-w-0">
                    <p class="text-xs font-semibold text-slate-100 group-hover:text-white truncate">
                      {{ s.title }}
                    </p>
                    <p class="text-[10px] font-mono text-slate-500 truncate">{{ s.tool }}</p>
                  </div>
                </div>
                <AppIcon
                  name="arrow-ur"
                  :size="14"
                  class="text-slate-600 group-hover:text-blue-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0"
                />
              </div>

              <p class="text-[11.5px] text-slate-400 leading-relaxed line-clamp-2">
                {{ s.prompt }}
              </p>
            </button>
          </div>
        </div>

        <!-- Subtle Quick Links -->
        <div class="flex flex-wrap items-center justify-center gap-4 pt-1 text-[11px] text-slate-500">
          <button
            type="button"
            @click="$emit('navigateView', 'playground')"
            class="hover:text-slate-200 transition-colors flex items-center gap-1.5"
          >
            <AppIcon name="flask" :size="12" />
            <span>Test tools in Playground</span>
          </button>
          <span class="text-slate-700">·</span>
          <button
            type="button"
            @click="$emit('navigateView', 'pipeline')"
            class="hover:text-slate-200 transition-colors flex items-center gap-1.5"
          >
            <AppIcon name="pipeline" :size="12" />
            <span>Inspect Pipeline</span>
          </button>
          <span class="text-slate-700">·</span>
          <button
            type="button"
            @click="$emit('openKeyGuide')"
            class="hover:text-slate-200 transition-colors flex items-center gap-1.5"
          >
            <AppIcon name="book" :size="12" />
            <span>Read API Guide</span>
          </button>
        </div>
      </div>

      <!-- Messages Stream -->
      <template v-else>
        <div v-for="(msg, mIdx) in messages" :key="mIdx" class="space-y-3">
          <!-- User -->
          <div v-if="msg.role === 'user'" class="flex justify-end">
            <div class="max-w-[85%] sm:max-w-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white rounded-2xl rounded-tr-sm px-4 py-3 text-sm leading-relaxed shadow-md shadow-blue-950/40 break-words">
              {{ msg.text }}
            </div>
          </div>

          <!-- Assistant -->
          <div v-else class="flex gap-3 items-start">
            <div class="w-8 h-8 rounded-xl bg-white/[0.05] border border-white/[0.1] text-blue-300 flex items-center justify-center shrink-0 mt-0.5">
              <AppIcon name="sparkles" :size="15" />
            </div>

            <div class="flex-1 min-w-0 space-y-2.5">
              <div
                v-if="msg.statusText && isStreaming && mIdx === messages.length - 1"
                class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/25 text-blue-300 text-[11px] font-mono"
              >
                <span class="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse"></span>
                <span>{{ msg.statusText }}</span>
              </div>

              <div
                v-if="activeToolName && mIdx === messages.length - 1"
                class="px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-200 text-xs font-mono flex items-center gap-2.5"
              >
                <span class="w-3.5 h-3.5 border-2 border-amber-400 border-t-transparent rounded-full animate-spin shrink-0"></span>
                <span>Running <strong class="text-white">{{ activeToolName }}</strong>...</span>
              </div>

              <div v-if="msg.tools && msg.tools.length > 0" class="space-y-2.5">
                <ToolResultCard v-for="(tool, tIdx) in msg.tools" :key="tIdx" :tool="tool" />
              </div>

              <div
                v-if="msg.text || (isStreaming && mIdx === messages.length - 1)"
                class="relative p-4 sm:p-5 rounded-2xl rounded-tl-sm border text-sm leading-relaxed"
                :class="msg.isError
                  ? 'bg-rose-950/25 border-rose-500/35 text-rose-200'
                  : 'bg-white/[0.025] border-white/[0.08] text-slate-200'"
              >
                <div v-if="msg.isError" class="flex items-start gap-2.5 text-sm">
                  <AppIcon name="alert" :size="16" class="text-rose-400 mt-0.5" />
                  <span>{{ msg.text }}</span>
                </div>
                <!-- Safe: renderSafeMarkdown escapes all HTML before applying formatting -->
                <div v-else class="break-words" v-html="renderSafeMarkdown(msg.text)"></div>
                <span v-if="isStreaming && mIdx === messages.length - 1" class="inline-block w-1.5 h-4 bg-blue-400 ml-1 align-middle animate-pulse"></span>

                <div v-if="msg.text && !isStreaming" class="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-white/[0.06]">
                  <div class="flex items-center gap-1.5">
                    <button
                      @click="toggleSpeak(msg.text, mIdx)"
                      class="h-7 px-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] text-[11px] font-medium text-slate-300 hover:text-white transition-colors flex items-center gap-1.5"
                    >
                      <AppIcon :name="speakingIndex === mIdx ? 'volume-off' : 'volume'" :size="12" />
                      <span>{{ speakingIndex === mIdx ? 'Stop' : 'Speak' }}</span>
                    </button>
                    <button
                      @click="copyResponse(msg.text, mIdx)"
                      class="h-7 px-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] text-[11px] font-medium text-slate-300 hover:text-white transition-colors flex items-center gap-1.5"
                    >
                      <AppIcon :name="copiedIndex === mIdx ? 'check' : 'copy'" :size="12" />
                      <span>{{ copiedIndex === mIdx ? 'Copied' : 'Copy' }}</span>
                    </button>
                  </div>
                  <span
                    v-if="msg.mode"
                    class="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded border"
                    :class="msg.mode === 'live'
                      ? 'text-emerald-300 border-emerald-500/25 bg-emerald-500/10'
                      : 'text-amber-300 border-amber-500/25 bg-amber-500/10'"
                  >
                    {{ msg.mode === 'live' ? `${msg.provider || 'AI'} Live` : 'Demo Sandbox' }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </template>
    </div>
  </main>
</template>

<script setup>
import { nextTick, onMounted, ref, watch } from 'vue';
import AppIcon from './AppIcon.vue';
import ToolResultCard from './ToolResultCard.vue';
import { renderSafeMarkdown, toPlainCopyText, toSpeakableText } from '../utils/markdown.js';

const props = defineProps({
  messages: { type: Array, required: true },
  isStreaming: { type: Boolean, default: false },
  activeToolName: { type: String, default: null },
  userApiKey: { type: String, default: '' },
  providerName: { type: String, default: 'Gemini' },
  providerIcon: { type: String, default: '✨' },
  activeProviderId: { type: String, default: 'gemini' },
  providers: { type: Array, default: () => [] },
  providerKeys: { type: Object, default: () => ({}) },
  selectedModel: { type: String, required: true },
  suggestions: { type: Array, required: true },
});

defineEmits(['selectPrompt', 'openSettings', 'openKeyGuide', 'navigateView']);

const hasProviderKey = (id) => Boolean((props.providerKeys[id] || '').trim());

const scrollContainer = ref(null);
const copiedIndex = ref(null);
const speakingIndex = ref(null);

const scrollToBottom = async () => {
  await nextTick();
  requestAnimationFrame(() => {
    if (scrollContainer.value) {
      scrollContainer.value.scrollTop = scrollContainer.value.scrollHeight;
    }
  });
};

onMounted(() => {
  if (props.messages.length > 0) {
    scrollToBottom();
  }
});

watch(
  () => [
    props.messages.length,
    props.messages.map((m) => `${m.text.length}:${m.tools?.length || 0}`).join('|'),
  ],
  () => {
    if (props.messages.length > 0) {
      scrollToBottom();
    }
  },
  { immediate: true, flush: 'post' }
);

const copyResponse = async (text, idx) => {
  try {
    await navigator.clipboard.writeText(toPlainCopyText(text));
    copiedIndex.value = idx;
    setTimeout(() => { copiedIndex.value = null; }, 2000);
  } catch {
    // Clipboard blocked
  }
};

const toggleSpeak = (text, idx) => {
  if (!('speechSynthesis' in window)) return;
  if (speakingIndex.value === idx) {
    window.speechSynthesis.cancel();
    speakingIndex.value = null;
    return;
  }
  window.speechSynthesis.cancel();

  const cleanText = toSpeakableText(text).slice(0, 2000);
  if (!cleanText) return;

  speakingIndex.value = idx;
  const utterance = new SpeechSynthesisUtterance(cleanText);
  // Prefer a Hindi voice automatically when Devanagari script is present
  const hasDevanagari = /[\u0900-\u097F]/.test(cleanText);
  const voices = window.speechSynthesis.getVoices();
  if (hasDevanagari) {
    const hiVoice = voices.find((v) => v.lang.toLowerCase().startsWith('hi'));
    if (hiVoice) {
      utterance.voice = hiVoice;
      utterance.lang = hiVoice.lang;
    } else {
      utterance.lang = 'hi-IN';
    }
  } else {
    utterance.lang = 'en-IN';
  }
  utterance.rate = 1.0;
  utterance.onend = () => { speakingIndex.value = null; };
  utterance.onerror = () => { speakingIndex.value = null; };
  window.speechSynthesis.speak(utterance);
};
</script>
