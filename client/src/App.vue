<template>
  <div class="h-screen w-screen bg-[#070a12] text-slate-100 flex flex-col font-sans selection:bg-blue-500 selection:text-white overflow-hidden">
    <!-- Refined Ambient Background -->
    <div class="fixed inset-0 pointer-events-none z-0">
      <div class="absolute inset-0 bg-[linear-gradient(to_right,#ffffff06_1px,transparent_1px),linear-gradient(to_bottom,#ffffff06_1px,transparent_1px)] bg-[size:32px_32px]"></div>
      <div class="absolute -top-40 left-1/2 -translate-x-1/2 w-[56rem] h-[26rem] bg-gradient-to-b from-blue-600/12 via-indigo-600/6 to-transparent rounded-full blur-[130px]"></div>
      <div class="absolute bottom-0 right-1/4 w-[28rem] h-[16rem] bg-cyan-500/5 rounded-full blur-[120px]"></div>
    </div>

    <TopNav
      :active-view="currentView"
      :has-api-key="Boolean(activeApiKey)"
      :provider-name="activeProviderSpec.name"
      :provider-icon="activeProviderSpec.icon"
      :has-messages="messages.length > 0"
      :tools-count="availableTools.length"
      :server-online="serverOnline"
      @update:active-view="handleNavigateView"
      @toggle-sidebar="showHistorySidebar = !showHistorySidebar"
      @open-settings="showSettingsSidebar = true"
      @open-tools="showToolsModal = true"
      @clear-chat="handleDeleteActiveOrClear"
    />

    <!-- Body Shell: Collapsible Left Chat History Sidebar + Active Route View -->
    <div class="relative z-10 flex-1 flex min-h-0 overflow-hidden">
      <ChatHistorySidebar
        :open="showHistorySidebar"
        :sessions="sortedSessions"
        :active-chat-id="currentChatId"
        @close="showHistorySidebar = false"
        @new-chat="handleNewChat"
        @select-chat="handleSelectChat"
        @rename-chat="({ id, title }) => renameSession(id, title)"
        @delete-chat="requestDeleteChat"
      />

      <div class="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
        <ChatView
          v-if="currentView === 'chat'"
          :messages="messages"
          :is-streaming="isStreaming"
          :active-tool-name="activeToolName"
          :user-api-key="activeApiKey"
          :provider-name="activeProviderSpec.name"
          :provider-icon="activeProviderSpec.icon"
          :active-provider-id="activeProvider"
          :providers="providers"
          :provider-keys="providerKeys"
          :selected-model="activeModel"
          :suggestions="promptSuggestions"
          @select-prompt="submitPrompt"
          @open-settings="showSettingsSidebar = true"
          @open-key-guide="handleNavigateView('api-guide')"
          @navigate-view="handleNavigateView"
        />

        <PlaygroundView
          v-else-if="currentView === 'playground'"
          :tools="availableTools"
        />

        <PipelineView v-else-if="currentView === 'pipeline'" />

        <ApiGuideView
          v-else-if="currentView === 'api-guide'"
          :providers="providers"
          :active-provider="activeProvider"
          :provider-keys="providerKeys"
          @open-sidebar="showSettingsSidebar = true"
        />

        <!-- Bottom Composer Dock (Chat View) -->
        <footer
          v-if="currentView === 'chat'"
          class="relative z-20 w-full shrink-0 border-t border-white/[0.06] bg-[#070a12]/85 backdrop-blur-xl px-4 sm:px-6 pt-3 pb-2.5"
        >
      <div class="max-w-3xl mx-auto space-y-2">
        <!-- Live Voice Dictation Preview Bar (NEVER auto-sends) -->
        <Transition
          enter-active-class="transition-all duration-200 ease-out"
          enter-from-class="opacity-0 translate-y-2"
          enter-to-class="opacity-100 translate-y-0"
          leave-active-class="transition-all duration-150 ease-in"
          leave-from-class="opacity-100 translate-y-0"
          leave-to-class="opacity-0 translate-y-2"
        >
          <div
            v-if="isListening"
            class="p-3 rounded-2xl bg-slate-900/95 border border-rose-500/35 shadow-lg shadow-rose-950/20 space-y-2"
          >
            <div class="flex items-center justify-between gap-2 flex-wrap">
              <div class="flex items-center gap-2.5">
                <!-- Animated waveform bars -->
                <div class="flex items-center gap-0.5 h-4 text-rose-400" aria-hidden="true">
                  <span class="voice-bar w-0.5 h-3.5 bg-current rounded-full" style="animation-delay: 0ms"></span>
                  <span class="voice-bar w-0.5 h-4 bg-current rounded-full" style="animation-delay: 140ms"></span>
                  <span class="voice-bar w-0.5 h-2.5 bg-current rounded-full" style="animation-delay: 280ms"></span>
                  <span class="voice-bar w-0.5 h-4 bg-current rounded-full" style="animation-delay: 180ms"></span>
                  <span class="voice-bar w-0.5 h-3 bg-current rounded-full" style="animation-delay: 80ms"></span>
                </div>
                <span class="text-xs font-semibold text-white">Listening</span>
                <span class="text-[11px] font-mono text-rose-300">{{ formattedDuration }}</span>
              </div>

              <div class="flex items-center gap-1.5">
                <!-- Language selector chip -->
                <button
                  type="button"
                  @click="toggleVoiceLang"
                  class="h-7 px-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-[10.5px] font-mono text-slate-300 transition-colors"
                  title="Switch speech recognition language"
                >
                  {{ voiceLangLabel }}
                </button>
                <button
                  type="button"
                  @click="cancelVoiceInput"
                  class="h-7 px-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-[11px] font-medium text-slate-300 hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  @click="finishVoiceInput"
                  class="h-7 px-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-[11px] font-semibold text-white transition-colors flex items-center gap-1"
                >
                  <AppIcon name="check" :size="12" />
                  <span>Done</span>
                </button>
              </div>
            </div>

            <!-- Live Transcript Preview -->
            <div class="px-3 py-2 rounded-xl bg-slate-950/80 border border-white/[0.06] text-xs leading-relaxed min-h-[34px]">
              <template v-if="voiceFinalText || voiceInterimText">
                <span class="text-slate-100">{{ voiceFinalText }}</span>
                <span v-if="voiceInterimText" class="text-cyan-300/90 italic">
                  {{ voiceFinalText ? ' ' : '' }}{{ voiceInterimText }}
                </span>
              </template>
              <span v-else class="text-slate-500 italic">
                Speak now — your words will appear here for review before sending...
              </span>
            </div>
          </div>
        </Transition>

        <!-- Post-Voice Review Notice -->
        <div
          v-if="voiceReviewHint && !isListening"
          class="flex items-center justify-between px-3 py-1.5 rounded-xl bg-blue-500/[0.07] border border-blue-500/20 text-[11px] text-blue-300"
        >
          <span>Transcript ready below — review or edit your message, then click Send.</span>
          <button @click="voiceReviewHint = false" class="text-blue-400 hover:text-white ml-2">
            <AppIcon name="x" :size="12" />
          </button>
        </div>

        <p v-if="composerError" class="text-[11px] text-rose-400 flex items-center gap-1.5 px-1">
          <AppIcon name="alert" :size="12" />
          <span>{{ composerError }}</span>
        </p>

        <p v-if="voiceError" class="text-[11px] text-amber-300 flex items-center gap-1.5 px-1">
          <AppIcon name="alert" :size="12" />
          <span>{{ voiceError }}</span>
        </p>

        <!-- Main Composer Form -->
        <form @submit.prevent="handleSubmit" class="relative flex items-center">
          <button
            type="button"
            @click="toggleVoiceInput"
            :disabled="isStreaming"
            class="absolute left-2.5 z-10 w-8 h-8 rounded-xl flex items-center justify-center transition-all border disabled:opacity-40"
            :class="isListening
              ? 'bg-rose-600 text-white border-rose-500 shadow-sm shadow-rose-600/30'
              : 'bg-white/[0.04] hover:bg-white/[0.09] text-slate-300 hover:text-white border-white/[0.07]'"
            :title="isListening ? 'Stop Listening (keeps transcript)' : 'Dictate Message (preview before sending)'"
          >
            <AppIcon :name="isListening ? 'mic-off' : 'mic'" :size="15" />
          </button>

          <input
            ref="composerInput"
            v-model="inputQuery"
            type="text"
            :disabled="isStreaming"
            maxlength="2000"
            :placeholder="isListening ? 'Listening… review your text here before sending' : 'Ask anything — e.g. Mumbai weather, BTC price, or sqrt(144) * 20'"
            class="w-full h-12 bg-white/[0.035] hover:bg-white/[0.05] focus:bg-slate-900/90 border border-white/[0.09] focus:border-blue-500/70 focus:ring-2 focus:ring-blue-500/15 rounded-2xl pl-12 pr-24 text-sm text-white placeholder-slate-500 outline-none transition-all shadow-lg shadow-black/20"
          />

          <div class="absolute right-2 flex items-center gap-1.5">
            <button
              v-if="isStreaming"
              type="button"
              @click="stopGeneration"
              class="h-8 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-all flex items-center gap-1.5 shadow-sm"
            >
              <AppIcon name="stop" :size="11" />
              <span>Stop</span>
            </button>
            <button
              v-else
              type="submit"
              :disabled="!inputQuery.trim() || isListening"
              class="h-8 px-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:bg-white/[0.06] disabled:text-slate-500 disabled:cursor-not-allowed text-xs font-semibold text-white transition-all flex items-center gap-1.5 shadow-sm shadow-blue-600/20 disabled:shadow-none"
              :title="isListening ? 'Finish dictating before sending' : 'Send message (Enter)'"
            >
              <span>Send</span>
              <AppIcon name="arrow-up" :size="13" :stroke-width="2.2" />
            </button>
          </div>
        </form>

        <!-- Minimal Clean Footer -->
        <div class="flex items-center justify-between text-[11px] text-slate-500 px-1 gap-2">
          <div class="flex items-center gap-1 truncate">
            <span>Built by</span>
            <a
              href="https://www.hisantosh.com/"
              target="_blank"
              rel="noopener noreferrer"
              class="text-slate-300 hover:text-white font-medium hover:underline"
            >
              Santosh Gautam
            </a>
          </div>
          <div class="flex items-center gap-3 shrink-0">
            <span v-if="inputQuery.length > 0" class="font-mono text-[10.5px] text-slate-500">
              {{ inputQuery.length }} / 2000
            </span>
            <button
              type="button"
              @click="showSettingsSidebar = true"
              class="flex items-center gap-1.5 hover:text-slate-300 transition-colors"
              title="Switch provider or model"
            >
              <span
                class="w-1.5 h-1.5 rounded-full"
                :class="activeApiKey ? 'bg-emerald-400' : 'bg-amber-400'"
              ></span>
              <span class="font-mono text-[11px] text-slate-400">{{ activeModel }}</span>
              <span
                class="text-[10px] font-medium"
                :class="activeApiKey ? 'text-emerald-400' : 'text-amber-400'"
              >
                {{ activeApiKey ? 'Live' : 'Demo' }}
              </span>
            </button>
          </div>
        </div>
      </div>
    </footer>
      </div>
    </div>

    <!-- Right Slide-Over Settings Sidebar -->
    <SettingsSidebar
      :open="showSettingsSidebar"
      :providers="providers"
      :active-provider="activeProvider"
      :provider-keys="providerKeys"
      :provider-models="providerModels"
      @close="showSettingsSidebar = false"
      @apply="handleApplyProvider"
      @disconnect="handleDisconnectProvider"
      @open-guide="showSettingsSidebar = false; handleNavigateView('api-guide')"
    />

    <ToolsModal
      v-if="showToolsModal"
      :tools="availableTools"
      @close="showToolsModal = false"
    />

    <ConfirmDialog
      :open="Boolean(pendingDeleteChat)"
      title="Delete chat?"
      :message="pendingDeleteChat ? `Are you sure you want to delete '${pendingDeleteChat.title}'? This action cannot be undone.` : ''"
      confirm-label="Delete"
      @confirm="confirmDeleteChat"
      @cancel="pendingDeleteChat = null"
    />
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import AppIcon from './components/AppIcon.vue';
import TopNav from './components/TopNav.vue';
import ChatHistorySidebar from './components/ChatHistorySidebar.vue';
import ChatView from './components/ChatView.vue';
import PlaygroundView from './components/PlaygroundView.vue';
import PipelineView from './components/PipelineView.vue';
import ApiGuideView from './components/ApiGuideView.vue';
import SettingsSidebar from './components/SettingsSidebar.vue';
import ToolsModal from './components/ToolsModal.vue';
import ConfirmDialog from './components/ConfirmDialog.vue';
import { useAgentChat } from './composables/useAgentChat.js';
import { useRouter } from './composables/useRouter.js';
import { useChatSessions } from './composables/useChatSessions.js';

const STORAGE_KEYS_MAP = 'agentflow_provider_keys';
const STORAGE_MODELS_MAP = 'agentflow_provider_models';
const STORAGE_ACTIVE_PROVIDER = 'agentflow_active_provider';

const FALLBACK_PROVIDERS = [
  {
    id: 'gemini',
    name: 'Gemini',
    vendor: 'Google AI',
    icon: '✨',
    keyPlaceholder: 'AIzaSy...',
    docsUrl: 'https://aistudio.google.com/app/apikey',
    defaultModel: 'gemini-3.8-flash',
    serverKeyConfigured: false,
    models: [
      { id: 'gemini-3.8-flash', label: 'gemini-3.8-flash (Recommended · Balanced & Tools)' },
      { id: 'gemini-3.7-flash', label: 'gemini-3.7-flash (High Precision Reasoning)' },
      { id: 'gemini-3.5-flash-lite', label: 'gemini-3.5-flash-lite (Ultra Low Latency)' },
      { id: 'gemini-flash-latest', label: 'gemini-flash-latest (Auto-updating Stable)' },
    ],
  },
  {
    id: 'claude',
    name: 'Claude',
    vendor: 'Anthropic',
    icon: '🟠',
    keyPlaceholder: 'sk-ant-api03-...',
    docsUrl: 'https://console.anthropic.com/settings/keys',
    defaultModel: 'claude-sonnet-5-6',
    serverKeyConfigured: false,
    models: [
      { id: 'claude-sonnet-5-6', label: 'claude-sonnet-5-6 (Recommended · Fast & Smart)' },
      { id: 'claude-opus-5-6', label: 'claude-opus-5-6 (Flagship Agentic Coding)' },
      { id: 'claude-fable-5-2', label: 'claude-fable-5-2 (Deep Multi-Step Reasoning)' },
      { id: 'claude-haiku-5-5', label: 'claude-haiku-5-5 (Ultra Fast & Lightweight)' },
    ],
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    vendor: 'DeepSeek AI',
    icon: '🐋',
    keyPlaceholder: 'sk-...',
    docsUrl: 'https://platform.deepseek.com/api_keys',
    defaultModel: 'deepseek-flash',
    serverKeyConfigured: false,
    models: [
      { id: 'deepseek-flash', label: 'deepseek-flash (Recommended · V4.1 Flash Multimodal)' },
      { id: 'deepseek-v4-pro', label: 'deepseek-v4-pro (Flagship Reasoning & Coding)' },
    ],
  },
  {
    id: 'openai',
    name: 'OpenAI',
    vendor: 'OpenAI',
    icon: '🟢',
    keyPlaceholder: 'sk-proj-...',
    docsUrl: 'https://platform.openai.com/api-keys',
    defaultModel: 'gpt-6.2-sol',
    serverKeyConfigured: false,
    models: [
      { id: 'gpt-6.2-sol', label: 'gpt-6.2-sol (Recommended · Balanced Workhorse)' },
      { id: 'gpt-6.3-astra', label: 'gpt-6.3-astra (Flagship Reasoning & Agentic)' },
      { id: 'gpt-6.1-terra', label: 'gpt-6.1-terra (Visual Reasoning & Data)' },
      { id: 'gpt-6-luna', label: 'gpt-6-luna (Fast & Cost-Effective)' },
    ],
  },
];

const { currentView, currentChatId, goToView, goToChat } = useRouter();
const {
  sortedSessions,
  findSession,
  createSession,
  syncSessionMessages,
  renameSession,
  deleteSession,
} = useChatSessions();

const inputQuery = ref('');
const composerInput = ref(null);
const serverOnline = ref(true);
const availableTools = ref([]);
const providers = ref(FALLBACK_PROVIDERS);

// Docked open on desktop (lg+), collapsed by default on mobile
const showHistorySidebar = ref(typeof window !== 'undefined' ? window.innerWidth >= 1024 : true);
const showSettingsSidebar = ref(false);
const showToolsModal = ref(false);
const pendingDeleteChat = ref(null);
const composerError = ref('');

const activeProvider = ref('gemini');
const providerKeys = ref({});
const providerModels = ref({});

const activeProviderSpec = computed(
  () => providers.value.find((p) => p.id === activeProvider.value) || providers.value[0]
);
const activeApiKey = computed(() => (providerKeys.value[activeProvider.value] || '').trim());
const activeModel = computed(() => {
  const saved = providerModels.value[activeProvider.value];
  return activeProviderSpec.value?.models.some((m) => m.id === saved)
    ? saved
    : activeProviderSpec.value?.defaultModel || 'gemini-3.8-flash';
});

// Voice Dictation State (live preview — NEVER auto-sends to AI)
const isListening = ref(false);
const voiceError = ref('');
const voiceFinalText = ref('');
const voiceInterimText = ref('');
const voiceBaseText = ref('');
const voiceReviewHint = ref(false);
const voiceSeconds = ref(0);
const voiceLang = ref('en-IN'); // Supports English + Indian accents; toggleable to Hindi
let recognition = null;
let voiceTimer = null;
let wasCancelled = false;

const voiceLangLabel = computed(() => (voiceLang.value === 'hi-IN' ? 'HI' : 'EN'));
const formattedDuration = computed(() => {
  const mins = Math.floor(voiceSeconds.value / 60);
  const secs = String(voiceSeconds.value % 60).padStart(2, '0');
  return `${mins}:${secs}`;
});

const { messages, isStreaming, activeToolName, sendMessage, stopGeneration, clearChat, loadMessages } =
  useAgentChat({
    activeProvider,
    activeApiKey,
    activeModel,
    onMessagesUpdated: (list) => {
      if (currentChatId.value) {
        syncSessionMessages(currentChatId.value, list, {
          provider: activeProvider.value,
          model: activeModel.value,
        });
      }
    },
  });

// Sync route -> chat messages & document.title
watch(
  [currentView, currentChatId],
  ([view, chatId]) => {
    if (view === 'playground') {
      document.title = 'Tool Playground — AgentFlow Studio';
      return;
    }
    if (view === 'pipeline') {
      document.title = 'Pipeline — AgentFlow Studio';
      return;
    }
    if (view === 'api-guide') {
      document.title = 'API Guide — AgentFlow Studio';
      return;
    }
    if (chatId) {
      const session = findSession(chatId);
      if (!session) {
        clearChat();
        goToChat(null, { replace: true });
        document.title = 'AgentFlow Studio — Autonomous AI Agent';
        return;
      }
      // Avoid overwriting live stream messages when URL just changed on chat creation
      if (!isStreaming.value) {
        loadMessages(session.messages);
      }
      document.title = `${session.title} — AgentFlow Studio`;
    } else {
      if (!isStreaming.value) {
        clearChat();
      }
      document.title = 'AgentFlow Studio — Autonomous AI Agent';
    }
  },
  { immediate: true }
);

const closeMobileHistory = () => {
  if (typeof window !== 'undefined' && window.innerWidth < 1024) {
    showHistorySidebar.value = false;
  }
};

const handleNavigateView = (view) => {
  goToView(view);
  closeMobileHistory();
};

const handleNewChat = () => {
  clearChat();
  voiceReviewHint.value = false;
  inputQuery.value = '';
  goToChat(null);
  closeMobileHistory();
  nextTick(() => composerInput.value?.focus());
};

const handleSelectChat = (chatId) => {
  goToChat(chatId);
  closeMobileHistory();
};

const requestDeleteChat = (chatId) => {
  const session = findSession(chatId);
  if (!session) return;
  pendingDeleteChat.value = { id: session.id, title: session.title };
};

const confirmDeleteChat = () => {
  if (!pendingDeleteChat.value) return;
  const chatId = pendingDeleteChat.value.id;
  const wasActive = currentChatId.value === chatId;
  pendingDeleteChat.value = null;
  deleteSession(chatId);
  if (wasActive) {
    clearChat();
    goToChat(null, { replace: true });
  }
};

const handleDeleteActiveOrClear = () => {
  if (currentChatId.value) {
    requestDeleteChat(currentChatId.value);
  } else {
    clearChat();
  }
};

const promptSuggestions = [
  {
    title: 'Live Weather',
    iconName: 'cloud',
    tool: 'getLiveWeather',
    prompt: 'What is the live weather and temperature in Mumbai today?',
  },
  {
    title: 'Market & Crypto',
    iconName: 'trending',
    tool: 'fetchStockPrice',
    prompt: 'Fetch the latest price and 24h change of Bitcoin (BTC) and NVIDIA (NVDA).',
  },
  {
    title: 'Interactive Chart',
    iconName: 'chart',
    tool: 'generate_chart_visualization',
    prompt: 'Generate a quarterly performance chart for 2026 product revenues.',
  },
  {
    title: 'Safe Math',
    iconName: 'calc',
    tool: 'calculate_expression',
    prompt: 'Calculate 1500 * 86.85 + sqrt(144) * 20',
  },
];

const readJsonStorage = (key) => {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

const loadBackendMetadata = async () => {
  try {
    const [healthRes, toolsRes, providersRes] = await Promise.all([
      fetch('/api/health'),
      fetch('/api/tools'),
      fetch('/api/providers'),
    ]);
    serverOnline.value = healthRes.ok;

    if (toolsRes.ok) {
      const toolsData = await toolsRes.json();
      if (Array.isArray(toolsData.tools)) availableTools.value = toolsData.tools;
    }

    if (providersRes.ok) {
      const provData = await providersRes.json();
      if (Array.isArray(provData.providers) && provData.providers.length > 0) {
        providers.value = provData.providers;
      }
    }
  } catch {
    serverOnline.value = false;
  }
};

const clearVoiceTimer = () => {
  if (voiceTimer) {
    clearInterval(voiceTimer);
    voiceTimer = null;
  }
};

const initSpeechRecognition = () => {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) return null;

  const rec = new SpeechRec();
  rec.continuous = true;
  rec.interimResults = true;
  rec.lang = voiceLang.value;

  rec.onresult = (event) => {
    let interim = '';
    let finalSegment = '';
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const transcript = event.results[i][0].transcript;
      if (event.results[i].isFinal) {
        finalSegment += transcript;
      } else {
        interim += transcript;
      }
    }
    if (finalSegment) {
      voiceFinalText.value = `${voiceFinalText.value} ${finalSegment}`.trim();
    }
    voiceInterimText.value = interim.trim();

    // Mirror live spoken words straight into the input box so user can see everything clearly
    const combined = [voiceBaseText.value, voiceFinalText.value, voiceInterimText.value]
      .filter(Boolean)
      .join(' ')
      .trim();
    inputQuery.value = combined.slice(0, 2000);
  };

  rec.onerror = (event) => {
    if (event.error !== 'no-speech' && event.error !== 'aborted') {
      voiceError.value = `Voice recognition error: ${event.error}`;
    }
    isListening.value = false;
    clearVoiceTimer();
  };

  rec.onend = () => {
    isListening.value = false;
    clearVoiceTimer();

    if (wasCancelled) {
      wasCancelled = false;
      return;
    }

    // Keep final + interim transcript in the input box for review — NEVER auto-send!
    const finalCombined = [voiceBaseText.value, voiceFinalText.value, voiceInterimText.value]
      .filter(Boolean)
      .join(' ')
      .trim();
    if (finalCombined) {
      inputQuery.value = finalCombined.slice(0, 2000);
      if (voiceFinalText.value || voiceInterimText.value) {
        voiceReviewHint.value = true;
      }
    }
    voiceInterimText.value = '';

    nextTick(() => {
      composerInput.value?.focus();
    });
  };

  return rec;
};

onMounted(() => {
  const savedKeys = readJsonStorage(STORAGE_KEYS_MAP);
  const savedModels = readJsonStorage(STORAGE_MODELS_MAP);

  const legacyGeminiKey = localStorage.getItem('agentflow_gemini_key');
  if (legacyGeminiKey && !savedKeys.gemini) {
    savedKeys.gemini = legacyGeminiKey;
    localStorage.setItem(STORAGE_KEYS_MAP, JSON.stringify(savedKeys));
    localStorage.removeItem('agentflow_gemini_key');
  }

  const savedProvider = localStorage.getItem(STORAGE_ACTIVE_PROVIDER) || 'gemini';
  activeProvider.value = FALLBACK_PROVIDERS.some((p) => p.id === savedProvider) ? savedProvider : 'gemini';
  providerKeys.value = savedKeys;
  providerModels.value = savedModels;

  loadBackendMetadata();
  recognition = initSpeechRecognition();
});

onBeforeUnmount(() => {
  clearVoiceTimer();
  if (recognition && isListening.value) {
    wasCancelled = true;
    recognition.stop();
  }
});

const startVoiceInput = () => {
  if (!recognition) {
    voiceError.value = 'Speech recognition is not supported in this browser (try Chrome or Edge).';
    return;
  }
  voiceError.value = '';
  voiceReviewHint.value = false;
  wasCancelled = false;
  voiceBaseText.value = inputQuery.value.trim();
  voiceFinalText.value = '';
  voiceInterimText.value = '';
  voiceSeconds.value = 0;
  recognition.lang = voiceLang.value;

  try {
    recognition.start();
    isListening.value = true;
    voiceTimer = setInterval(() => {
      voiceSeconds.value += 1;
    }, 1000);
  } catch {
    voiceError.value = 'Microphone is already active or permission was denied.';
  }
};

const finishVoiceInput = () => {
  if (recognition && isListening.value) {
    recognition.stop();
  } else {
    isListening.value = false;
    clearVoiceTimer();
  }
};

const cancelVoiceInput = () => {
  wasCancelled = true;
  if (recognition && isListening.value) {
    recognition.stop();
  }
  isListening.value = false;
  clearVoiceTimer();
  inputQuery.value = voiceBaseText.value;
  voiceFinalText.value = '';
  voiceInterimText.value = '';
  voiceReviewHint.value = false;
};

const toggleVoiceInput = () => {
  if (isListening.value) {
    finishVoiceInput();
  } else {
    startVoiceInput();
  }
};

const toggleVoiceLang = () => {
  voiceLang.value = voiceLang.value === 'en-IN' ? 'hi-IN' : 'en-IN';
  if (isListening.value && recognition) {
    // Restart smoothly with the newly selected language, preserving finalized text
    const captured = [voiceBaseText.value, voiceFinalText.value].filter(Boolean).join(' ').trim();
    wasCancelled = true;
    recognition.stop();
    setTimeout(() => {
      inputQuery.value = captured;
      startVoiceInput();
    }, 180);
  }
};

const handleApplyProvider = ({ provider, apiKey, model }) => {
  activeProvider.value = provider;
  providerKeys.value = { ...providerKeys.value, [provider]: apiKey };
  providerModels.value = { ...providerModels.value, [provider]: model };
  localStorage.setItem(STORAGE_ACTIVE_PROVIDER, provider);
  localStorage.setItem(STORAGE_KEYS_MAP, JSON.stringify(providerKeys.value));
  localStorage.setItem(STORAGE_MODELS_MAP, JSON.stringify(providerModels.value));
};

const handleDisconnectProvider = (providerId) => {
  const nextKeys = { ...providerKeys.value };
  delete nextKeys[providerId];
  providerKeys.value = nextKeys;
  localStorage.setItem(STORAGE_KEYS_MAP, JSON.stringify(nextKeys));
};

const submitPrompt = (text) => {
  inputQuery.value = text;
  handleSubmit();
};

const handleSubmit = async () => {
  composerError.value = '';
  const query = inputQuery.value.trim();
  if (!query) {
    composerError.value = 'Please enter a message before sending.';
    return;
  }
  if (query.length > 2000) {
    composerError.value = 'Message exceeds the 2,000 character limit.';
    return;
  }
  if (!serverOnline.value) {
    composerError.value = 'Backend server appears offline (port 3001). Start it with npm run dev.';
    return;
  }
  if (isStreaming.value || isListening.value) return;

  voiceReviewHint.value = false;
  inputQuery.value = '';

  // Create a persistent chat session & update URL to /chat/:id on first message
  if (!currentChatId.value) {
    const created = createSession({
      firstPrompt: query,
      provider: activeProvider.value,
      model: activeModel.value,
    });
    goToChat(created.id);
    document.title = `${created.title} — AgentFlow Studio`;
  } else if (currentView.value !== 'chat') {
    goToChat(currentChatId.value);
  }

  await sendMessage(query);
};
</script>
