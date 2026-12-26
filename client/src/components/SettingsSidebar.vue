<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition-opacity duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="open"
        class="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm"
        @click="$emit('close')"
      ></div>
    </Transition>

    <Transition
      enter-active-class="transition-transform duration-250 ease-out"
      enter-from-class="translate-x-full"
      enter-to-class="translate-x-0"
      leave-active-class="transition-transform duration-200 ease-in"
      leave-from-class="translate-x-0"
      leave-to-class="translate-x-full"
    >
      <aside
        v-if="open"
        class="fixed top-0 right-0 z-50 h-screen w-full sm:w-[410px] bg-slate-950/95 backdrop-blur-2xl border-l border-slate-800/90 shadow-2xl flex flex-col"
        role="dialog"
        aria-label="Model Provider Settings Sidebar"
      >
        <!-- Header -->
        <div class="shrink-0 px-6 py-4 border-b border-white/[0.07] flex items-center justify-between">
          <div class="flex items-center gap-2.5">
            <div class="w-8 h-8 rounded-lg bg-blue-600/15 border border-blue-500/30 text-blue-300 flex items-center justify-center">
              <AppIcon name="sliders" :size="15" />
            </div>
            <div>
              <h3 class="text-sm font-bold text-white">AI Provider Settings</h3>
              <p class="text-[11px] text-slate-400">Switch models &amp; manage API keys</p>
            </div>
          </div>
          <button
            @click="$emit('close')"
            class="w-8 h-8 rounded-lg border border-white/[0.08] hover:bg-white/[0.07] text-slate-400 hover:text-white flex items-center justify-center transition-colors"
            title="Close Sidebar (Esc)"
          >
            <AppIcon name="x" :size="14" />
          </button>
        </div>

        <!-- Scrollable Body -->
        <div class="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          <!-- Provider Switcher (2x2 Grid) -->
          <div class="space-y-2.5">
            <div class="flex items-center justify-between">
              <label class="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Select AI Provider
              </label>
              <span class="text-[10px] font-mono text-slate-500">
                {{ connectedCount }} / {{ providers.length }} keyed
              </span>
            </div>

            <div class="grid grid-cols-2 gap-2.5">
              <button
                v-for="p in providers"
                :key="p.id"
                type="button"
                @click="switchProvider(p.id)"
                class="relative p-3 rounded-2xl border text-left transition-all"
                :class="draftProvider === p.id
                  ? 'bg-blue-600/15 border-blue-500 shadow-md shadow-blue-500/10'
                  : 'bg-slate-900/70 border-slate-800/90 hover:border-slate-700 hover:bg-slate-900'"
              >
                <span
                  v-if="hasSavedKey(p.id) || p.serverKeyConfigured"
                  class="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]"
                  :title="hasSavedKey(p.id) ? 'Browser key saved' : 'Server key configured'"
                ></span>

                <div class="flex items-center gap-2 mb-0.5">
                  <span class="text-base">{{ p.icon }}</span>
                  <span class="text-xs font-bold text-white">{{ p.name }}</span>
                </div>
                <p class="text-[10px] text-slate-400 truncate">{{ p.vendor }}</p>
              </button>
            </div>
          </div>

          <!-- Active Provider Configuration -->
          <div v-if="activeSpec" class="p-4 rounded-2xl bg-slate-900/70 border border-slate-800/90 space-y-4">
            <div class="flex items-center justify-between gap-2 pb-3 border-b border-slate-800/70">
              <div class="flex items-center gap-2">
                <span class="text-lg">{{ activeSpec.icon }}</span>
                <div>
                  <p class="text-xs font-bold text-white">{{ activeSpec.name }} API</p>
                  <p class="text-[10px] text-slate-400">{{ activeSpec.vendor }}</p>
                </div>
              </div>
              <a
                :href="activeSpec.docsUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="text-[11px] font-bold text-blue-400 hover:text-blue-300 hover:underline shrink-0"
              >
                Get Key ↗
              </a>
            </div>

            <!-- Server Key Badge -->
            <div
              v-if="activeSpec.serverKeyConfigured && !draftKey.trim()"
              class="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-[11px] text-emerald-300"
            >
              ✓ Server <code class="font-mono">.env</code> key is already configured for {{ activeSpec.name }}. You can override it below.
            </div>

            <!-- API Key Input -->
            <div class="space-y-1.5">
              <label class="text-xs font-bold text-slate-300">
                {{ activeSpec.name }} API Key
              </label>
              <div class="relative">
                <input
                  v-model="draftKey"
                  :type="showKey ? 'text' : 'password'"
                  :placeholder="activeSpec.keyPlaceholder"
                  autocomplete="off"
                  class="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-600 outline-none pr-16 font-mono"
                />
                <button
                  type="button"
                  @click="showKey = !showKey"
                  class="absolute right-2.5 top-2 text-[10px] font-bold text-slate-400 hover:text-white bg-slate-800 px-2 py-1 rounded-lg"
                >
                  {{ showKey ? 'Hide' : 'Show' }}
                </button>
              </div>
              <p v-if="keyValidationError" class="text-[11px] text-rose-400 font-medium flex items-center gap-1">
                <AppIcon name="alert" :size="12" />
                <span>{{ keyValidationError }}</span>
              </p>
              <p v-else-if="keyPrefixWarning" class="text-[11px] text-amber-300/90 flex items-center gap-1">
                <AppIcon name="alert" :size="12" />
                <span>{{ keyPrefixWarning }}</span>
              </p>
              <p class="text-[10px] text-slate-500 leading-relaxed">
                Stored per provider in your browser (<code class="text-cyan-400 font-mono">localStorage</code>) and sent via the <code class="text-cyan-400 font-mono">x-provider-api-key</code> header. Never persisted on the server.
              </p>
            </div>

            <!-- Model Selector -->
            <div class="space-y-1.5">
              <label class="text-xs font-bold text-slate-300">
                Target {{ activeSpec.name }} Model
              </label>
              <select
                v-model="draftModel"
                class="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl px-3 py-2.5 text-xs text-white outline-none cursor-pointer font-mono"
              >
                <option v-for="m in activeSpec.models" :key="m.id" :value="m.id">
                  {{ m.label }}
                </option>
              </select>
            </div>

            <!-- Verify / Status Message -->
            <div
              v-if="status"
              class="p-2.5 rounded-xl text-[11px] font-bold font-mono border leading-snug"
              :class="status.success
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                : 'bg-rose-500/10 text-rose-400 border-rose-500/30'"
            >
              {{ status.message }}
            </div>

            <!-- Verify Button inside card -->
            <div class="flex items-center justify-between gap-2 pt-1">
              <button
                v-if="hasSavedKey(draftProvider)"
                type="button"
                @click="disconnectCurrent"
                class="text-[11px] font-bold text-rose-400 hover:underline"
              >
                Disconnect {{ activeSpec.name }}
              </button>
              <div v-else></div>

              <button
                v-if="draftKey.trim()"
                type="button"
                @click="verifyKey"
                :disabled="isVerifying"
                class="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 text-[11px] font-bold border border-slate-700 disabled:opacity-50 transition-colors"
              >
                {{ isVerifying ? 'Verifying...' : '🔍 Verify Key' }}
              </button>
            </div>
          </div>

          <!-- Help Guide Link -->
          <button
            type="button"
            @click="$emit('openGuide')"
            class="w-full p-3 rounded-2xl border border-slate-800/80 bg-slate-900/40 hover:bg-slate-900 text-left flex items-center justify-between text-xs text-slate-300 hover:text-white transition-colors"
          >
            <span class="flex items-center gap-2">
              <span>📖</span>
              <span class="font-semibold">All Provider API Key Guides</span>
            </span>
            <span class="text-slate-500">→</span>
          </button>
        </div>

        <!-- Sticky Footer Actions -->
        <div class="shrink-0 px-6 py-4 border-t border-slate-800/80 bg-slate-950/90 flex items-center justify-between gap-3">
          <div class="text-[11px] text-slate-400 truncate">
            Active:
            <strong class="text-white">{{ activeSpec?.icon }} {{ activeSpec?.name }}</strong>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <button
              type="button"
              @click="$emit('close')"
              class="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white transition-colors"
            >
              Close
            </button>
            <button
              type="button"
              @click="saveAndApply"
              :disabled="Boolean(keyValidationError)"
              class="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold transition-all shadow-lg shadow-blue-500/20"
            >
              Save &amp; Apply
            </button>
          </div>
        </div>
      </aside>
    </Transition>
  </Teleport>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import AppIcon from './AppIcon.vue';

const props = defineProps({
  open: { type: Boolean, default: false },
  providers: { type: Array, required: true },
  activeProvider: { type: String, required: true },
  providerKeys: { type: Object, required: true },
  providerModels: { type: Object, required: true },
});

const emit = defineEmits(['close', 'apply', 'disconnect', 'openGuide']);

const draftProvider = ref(props.activeProvider);
const draftKey = ref('');
const draftModel = ref('');
const showKey = ref(false);
const isVerifying = ref(false);
const status = ref(null);

const activeSpec = computed(
  () => props.providers.find((p) => p.id === draftProvider.value) || props.providers[0] || null
);

const hasSavedKey = (id) => Boolean((props.providerKeys[id] || '').trim());

const connectedCount = computed(
  () => props.providers.filter((p) => hasSavedKey(p.id) || p.serverKeyConfigured).length
);

const loadDraftForProvider = (providerId) => {
  const spec = props.providers.find((p) => p.id === providerId);
  if (!spec) return;
  draftKey.value = props.providerKeys[providerId] || '';
  const savedModel = props.providerModels[providerId];
  draftModel.value = spec.models.some((m) => m.id === savedModel) ? savedModel : spec.defaultModel;
  showKey.value = false;
  status.value = null;
};

const switchProvider = (providerId) => {
  draftProvider.value = providerId;
  loadDraftForProvider(providerId);
};

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      draftProvider.value = props.activeProvider;
      loadDraftForProvider(props.activeProvider);
    }
  }
);

const onKeydown = (e) => {
  if (e.key === 'Escape' && props.open) {
    emit('close');
  }
};

onMounted(() => window.addEventListener('keydown', onKeydown));
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown));

const KEY_PREFIX_HINTS = {
  gemini: { prefix: 'AIza', label: 'Google Gemini keys usually start with "AIza".' },
  claude: { prefix: 'sk-ant-', label: 'Anthropic Claude keys usually start with "sk-ant-".' },
  openai: { prefix: 'sk-', label: 'OpenAI keys usually start with "sk-".' },
  deepseek: { prefix: 'sk-', label: 'DeepSeek keys usually start with "sk-".' },
};

const keyValidationError = computed(() => {
  const val = draftKey.value.trim();
  if (!val) return '';
  if (/[\s\u0000-\u001f]/.test(val)) return 'API key cannot contain spaces or control characters.';
  if (val.length < 12) return 'API key looks too short (minimum 12 characters).';
  if (val.length > 512) return 'API key exceeds maximum allowed length (512 characters).';
  return '';
});

const keyPrefixWarning = computed(() => {
  const val = draftKey.value.trim();
  if (!val || keyValidationError.value || !activeSpec.value) return '';
  const hint = KEY_PREFIX_HINTS[activeSpec.value.id];
  if (hint && !val.startsWith(hint.prefix)) {
    return `${hint.label} Double-check before saving.`;
  }
  return '';
});

const verifyKey = async () => {
  if (!activeSpec.value) return;
  const cleaned = draftKey.value.trim();
  if (!cleaned) {
    status.value = { success: false, message: '✕ Please enter an API key before verifying.' };
    return;
  }
  if (keyValidationError.value) {
    status.value = { success: false, message: `✕ ${keyValidationError.value}` };
    return;
  }
  status.value = null;
  isVerifying.value = true;
  try {
    const res = await fetch('/api/keys/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        provider: activeSpec.value.id,
        apiKey: cleaned,
        model: draftModel.value,
      }),
    });
    const data = await res.json();
    status.value = {
      success: Boolean(data.valid),
      message: data.valid ? `✓ ${data.message}` : `✕ ${data.message || 'Verification failed.'}`,
    };
  } catch (err) {
    status.value = { success: false, message: `✕ Could not reach server: ${err.message}` };
  } finally {
    isVerifying.value = false;
  }
};

const saveAndApply = () => {
  if (!activeSpec.value) return;
  if (keyValidationError.value) {
    status.value = { success: false, message: `✕ ${keyValidationError.value}` };
    return;
  }
  const cleanKey = draftKey.value.trim();
  emit('apply', {
    provider: activeSpec.value.id,
    apiKey: cleanKey,
    model: draftModel.value,
  });
  status.value = {
    success: true,
    message: cleanKey
      ? `✓ Active provider set to ${activeSpec.value.name} (${draftModel.value}).`
      : `✓ Switched to ${activeSpec.value.name} (Demo mode until key is added).`,
  };
  setTimeout(() => emit('close'), 450);
};

const disconnectCurrent = () => {
  if (!activeSpec.value) return;
  emit('disconnect', activeSpec.value.id);
  draftKey.value = '';
  status.value = {
    success: true,
    message: `Removed ${activeSpec.value.name} API key from browser storage.`,
  };
};
</script>
