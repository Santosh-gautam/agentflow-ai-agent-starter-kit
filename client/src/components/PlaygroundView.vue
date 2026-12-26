<template>
  <main class="relative z-10 flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 overflow-y-auto space-y-6">
    <div class="flex items-center justify-between gap-4">
      <div>
        <h2 class="text-xl font-black text-white flex items-center gap-2">
          <span>🧪</span>
          <span>Interactive Tool Calling Playground</span>
        </h2>
        <p class="text-xs text-slate-400">
          Directly invoke registered backend tools and inspect latency, source type, and runtime schema validation.
        </p>
      </div>
      <span class="px-2.5 py-1 rounded-full text-xs font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 shrink-0">
        {{ tools.length }} Tools Ready
      </span>
    </div>

    <div v-if="tools.length === 0" class="p-8 rounded-3xl bg-slate-900/70 border border-slate-800 text-center text-xs text-slate-400">
      No tools loaded yet. Make sure the backend server is running on port 3001.
    </div>

    <div v-else class="grid md:grid-cols-3 gap-6">
      <!-- Tool List -->
      <div class="space-y-2">
        <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Select Tool to Test</p>
        <div class="space-y-1.5">
          <button
            v-for="t in tools"
            :key="t.name"
            @click="selectTool(t)"
            class="w-full p-3 rounded-2xl border text-left transition-all"
            :class="selectedTool?.name === t.name
              ? 'bg-blue-600/15 border-blue-500 text-white shadow-md'
              : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-white hover:bg-slate-900'"
          >
            <div class="flex items-center justify-between mb-1 gap-2">
              <span class="text-xs font-bold font-mono truncate">{{ t.name }}</span>
              <span>{{ t.icon }}</span>
            </div>
            <p class="text-[11px] text-slate-400 line-clamp-2">{{ t.description }}</p>
          </button>
        </div>
      </div>

      <!-- Runner -->
      <div v-if="selectedTool" class="md:col-span-2 space-y-4">
        <div class="p-5 rounded-3xl bg-slate-900/90 border border-slate-800 space-y-4 shadow-xl">
          <div class="flex items-start justify-between gap-4 border-b border-slate-800 pb-3">
            <div class="space-y-1">
              <h3 class="text-sm font-bold text-white font-mono flex items-center gap-2 flex-wrap">
                <span>⚡</span>
                <span>{{ selectedTool.name }}</span>
                <span
                  class="px-1.5 py-0.5 rounded text-[9px] font-sans font-bold uppercase tracking-wider border"
                  :class="selectedTool.source === 'live'
                    ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                    : 'bg-amber-500/10 text-amber-300 border-amber-500/30'"
                >
                  {{ selectedTool.source }}
                </span>
              </h3>
              <p class="text-[11px] text-slate-400">{{ selectedTool.description }}</p>
            </div>
            <button
              @click="execute"
              :disabled="isExecuting"
              class="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-lg shadow-emerald-600/20 disabled:opacity-50 shrink-0"
            >
              <span v-if="isExecuting" class="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              <span>{{ isExecuting ? 'Calling...' : '⚡ Execute' }}</span>
            </button>
          </div>

          <div class="space-y-2">
            <div class="flex items-center justify-between gap-2">
              <label class="text-xs font-bold text-slate-300">Tool Input Arguments (JSON)</label>
              <div class="flex items-center gap-1.5">
                <button
                  type="button"
                  @click="formatJson"
                  class="px-2 py-0.5 rounded-md bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-[10.5px] font-medium text-slate-300 hover:text-white transition-colors"
                >
                  Format JSON
                </button>
                <button
                  type="button"
                  @click="resetSample"
                  class="px-2 py-0.5 rounded-md bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-[10.5px] font-medium text-slate-300 hover:text-white transition-colors"
                >
                  Reset Sample
                </button>
              </div>
            </div>
            <textarea
              v-model="argsJson"
              rows="5"
              class="w-full bg-slate-950 border focus:border-blue-500 rounded-xl p-3 text-xs font-mono text-cyan-300 outline-none"
              :class="jsonError ? 'border-rose-500/60' : 'border-slate-800'"
            ></textarea>
            <p v-if="jsonError" class="text-[11px] text-rose-400 font-mono">⚠️ {{ jsonError }}</p>

            <!-- Expected Schema Reference -->
            <div v-if="paramEntries.length > 0" class="flex flex-wrap gap-1.5 pt-0.5">
              <span
                v-for="param in paramEntries"
                :key="param.key"
                class="text-[10px] font-mono px-2 py-0.5 rounded-md bg-slate-950/80 border border-white/[0.06] text-slate-400"
              >
                <span class="text-slate-200">{{ param.key }}</span>:
                <span class="text-cyan-400">{{ param.type }}</span>
                <span v-if="param.required" class="text-rose-400 ml-0.5">*</span>
              </span>
            </div>
          </div>

          <div class="space-y-1.5">
            <div class="flex items-center justify-between">
              <label class="text-xs font-bold text-slate-300">Execution Output & Telemetry</label>
              <span
                v-if="latency !== null"
                class="text-[10px] font-mono text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-500/30"
              >
                Latency: {{ latency }}ms
              </span>
            </div>
            <div
              class="p-4 rounded-2xl bg-slate-950 border font-mono text-xs min-h-[160px] max-h-[260px] overflow-auto"
              :class="hasError ? 'border-rose-500/40 text-rose-300' : 'border-slate-800/90 text-emerald-300'"
            >
              <pre v-if="result">{{ JSON.stringify(result, null, 2) }}</pre>
              <p v-else class="text-slate-600 italic">Click "Execute" to invoke the backend tool runner and inspect live JSON output...</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </main>
</template>

<script setup>
import { computed, ref, watch } from 'vue';

const props = defineProps({
  tools: { type: Array, required: true },
});

const selectedTool = ref(null);
const argsJson = ref('{}');
const jsonError = ref('');
const result = ref(null);
const hasError = ref(false);
const latency = ref(null);
const isExecuting = ref(false);

const selectTool = (tool) => {
  selectedTool.value = tool;
  argsJson.value = JSON.stringify(tool.sampleArgs || {}, null, 2);
  jsonError.value = '';
  result.value = null;
  hasError.value = false;
  latency.value = null;
};

watch(
  () => props.tools,
  (list) => {
    if (list.length > 0 && !selectedTool.value) {
      selectTool(list[0]);
    }
  },
  { immediate: true }
);

const paramEntries = computed(() => {
  const propsSchema = selectedTool.value?.parameters?.properties || {};
  const requiredSet = new Set(selectedTool.value?.parameters?.required || []);
  return Object.entries(propsSchema).map(([key, spec]) => ({
    key,
    type: String(spec?.type || 'any').toLowerCase(),
    required: requiredSet.has(key),
  }));
});

const resetSample = () => {
  if (!selectedTool.value) return;
  argsJson.value = JSON.stringify(selectedTool.value.sampleArgs || {}, null, 2);
  jsonError.value = '';
};

const formatJson = () => {
  jsonError.value = '';
  try {
    const parsed = JSON.parse(argsJson.value);
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      jsonError.value = 'Arguments must be a JSON object ({ ... }).';
      return;
    }
    argsJson.value = JSON.stringify(parsed, null, 2);
  } catch (err) {
    jsonError.value = `Invalid JSON: ${err.message}`;
  }
};

const execute = async () => {
  if (!selectedTool.value) return;
  jsonError.value = '';
  result.value = null;
  hasError.value = false;
  latency.value = null;

  if (!argsJson.value.trim()) {
    jsonError.value = 'Arguments JSON cannot be empty. Use {} for no arguments.';
    return;
  }

  let parsedArgs;
  try {
    parsedArgs = JSON.parse(argsJson.value);
  } catch (err) {
    jsonError.value = `Invalid JSON: ${err.message}`;
    return;
  }

  if (parsedArgs === null || typeof parsedArgs !== 'object' || Array.isArray(parsedArgs)) {
    jsonError.value = 'Tool arguments must be a JSON object (e.g. { "city": "Mumbai" }), not an array or primitive.';
    return;
  }

  isExecuting.value = true;
  try {
    const res = await fetch('/api/tools/execute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ toolName: selectedTool.value.name, args: parsedArgs }),
    });
    const data = await res.json();
    latency.value = data.latencyMs ?? null;
    if (!res.ok || data.success === false) {
      hasError.value = true;
      result.value = data;
    } else {
      result.value = data.result ?? data;
    }
  } catch (err) {
    hasError.value = true;
    result.value = { error: err.message };
  } finally {
    isExecuting.value = false;
  }
};
</script>
