<template>
  <div class="rounded-2xl border border-slate-800 bg-slate-900/90 overflow-hidden shadow-md">
    <!-- Header Bar -->
    <div class="px-4 py-3 bg-slate-950/70 border-b border-slate-800/80 flex items-center justify-between text-xs gap-2">
      <div class="flex items-center flex-wrap gap-2 font-mono min-w-0">
        <span
          class="w-2 h-2 rounded-full shrink-0"
          :class="tool.result?.error ? 'bg-rose-400' : 'bg-emerald-400'"
        ></span>
        <span class="font-bold truncate" :class="tool.result?.error ? 'text-rose-400' : 'text-emerald-400'">
          {{ tool.name }}
        </span>
        <span
          v-if="tool.result?.source"
          class="px-1.5 py-0.5 rounded text-[9px] font-sans font-bold uppercase tracking-wider border"
          :class="tool.result.source === 'live'
            ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
            : 'bg-amber-500/10 text-amber-300 border-amber-500/30'"
        >
          {{ tool.result.source === 'live' ? 'Live' : 'Simulated' }}
        </span>
        <span
          v-if="tool.latencyMs !== undefined"
          class="text-[10px] text-slate-500 px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800"
        >
          {{ tool.latencyMs }}ms
        </span>
      </div>
      <button
        @click="tool.expanded = !tool.expanded"
        class="text-[11px] font-bold text-slate-400 hover:text-white transition-colors flex items-center gap-1 shrink-0"
      >
        <span>{{ tool.expanded ? 'Hide JSON' : 'Inspect JSON' }}</span>
        <span>{{ tool.expanded ? '▲' : '▼' }}</span>
      </button>
    </div>

    <!-- Error Notice -->
    <div v-if="tool.result?.error" class="p-4 bg-rose-950/20 text-xs text-rose-300 font-mono">
      ⚠️ {{ tool.result.error }}
    </div>

    <!-- Weather Card -->
    <div
      v-else-if="tool.name === 'getLiveWeather' && tool.result"
      class="p-4 bg-slate-950/40 flex items-center justify-between gap-4"
    >
      <div class="space-y-1">
        <p class="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Open-Meteo Weather Feed</p>
        <h4 class="text-base font-black text-white">{{ tool.result.city }}</h4>
        <p class="text-xs text-slate-300">{{ tool.result.condition }}</p>
      </div>
      <div class="text-right shrink-0">
        <div class="text-2xl font-black text-white">{{ tool.result.temperatureCelsius }}°C</div>
        <p class="text-[11px] text-slate-400 font-mono">
          Humidity: {{ tool.result.humidityPercent }}% · Wind: {{ tool.result.windSpeedKmH }} km/h
        </p>
      </div>
    </div>

    <!-- Stock / Crypto Card -->
    <div
      v-else-if="tool.name === 'fetchStockPrice' && tool.result"
      class="p-4 bg-slate-950/40 flex items-center justify-between gap-4"
    >
      <div class="space-y-1">
        <div class="flex items-center gap-2">
          <span class="px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/30 text-xs font-mono font-bold">
            {{ tool.result.symbol }}
          </span>
          <span class="text-xs font-bold text-white">{{ tool.result.assetName || tool.result.type }}</span>
        </div>
        <p class="text-[11px] text-slate-400">
          {{ tool.result.exchange }}<span v-if="tool.result.marketCap"> · Cap: {{ tool.result.marketCap }}</span>
        </p>
      </div>
      <div class="text-right shrink-0">
        <div class="text-lg font-black text-white">
          {{ tool.result.currency === 'INR' ? '₹' : '$' }}{{ Number(tool.result.priceUSD ?? tool.result.price).toLocaleString() }}
        </div>
        <span
          class="text-xs font-bold font-mono px-1.5 py-0.5 rounded"
          :class="changeText.includes('-') ? 'bg-rose-500/10 text-rose-400' : 'bg-emerald-500/10 text-emerald-400'"
        >
          {{ changeText }}
        </span>
      </div>
    </div>

    <!-- Chart Card (Scaled properly against maxValue) -->
    <div
      v-else-if="tool.name === 'generate_chart_visualization' && Array.isArray(tool.result?.data)"
      class="p-4 bg-slate-950/40"
    >
      <p class="text-xs font-bold text-white mb-3 flex items-center justify-between gap-2">
        <span class="flex items-center gap-2">
          <span>📊</span>
          <span>{{ tool.result.title }}</span>
        </span>
        <span class="text-[10px] font-mono text-slate-400 uppercase">{{ tool.result.chartType }}</span>
      </p>
      <div class="space-y-2.5">
        <div v-for="point in tool.result.data" :key="point.label" class="space-y-1">
          <div class="flex justify-between text-[11px] font-mono text-slate-400">
            <span>{{ point.label }}</span>
            <span class="text-blue-400 font-bold">{{ Number(point.value).toLocaleString() }}</span>
          </div>
          <div class="w-full h-2.5 bg-slate-800/80 rounded-full overflow-hidden">
            <div
              class="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-cyan-400 rounded-full transition-all duration-700"
              :style="{ width: `${computeBarWidth(point.value)}%` }"
            ></div>
          </div>
        </div>
      </div>
    </div>

    <!-- Calculator Card -->
    <div
      v-else-if="tool.name === 'calculate_expression' && tool.result && tool.result.result !== undefined"
      class="p-4 bg-slate-950/40 flex items-center justify-between gap-4"
    >
      <code class="text-xs font-mono text-cyan-300 truncate">{{ tool.result.expression }}</code>
      <span class="text-lg font-black text-emerald-300 font-mono shrink-0">
        = {{ Number(tool.result.result).toLocaleString(undefined, { maximumFractionDigits: 6 }) }}
      </span>
    </div>

    <!-- Expanded Raw JSON Payload -->
    <div v-show="tool.expanded" class="p-3 bg-slate-950 font-mono text-[11px] text-slate-300 overflow-x-auto border-t border-slate-800/60 space-y-2">
      <div>
        <span class="text-slate-500">// Function Arguments</span>
        <pre class="text-cyan-300 mt-1">{{ JSON.stringify(tool.args, null, 2) }}</pre>
      </div>
      <div>
        <span class="text-slate-500">// Execution Output</span>
        <pre class="text-emerald-300 mt-1">{{ JSON.stringify(tool.result, null, 2) }}</pre>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  tool: { type: Object, required: true },
});

const changeText = computed(
  () => String(props.tool.result?.change24hPercent || props.tool.result?.dailyChange || '0.00%')
);

const maxChartValue = computed(() => {
  const data = props.tool.result?.data;
  if (!Array.isArray(data) || data.length === 0) return 1;
  return Math.max(...data.map((d) => Math.abs(Number(d.value) || 0)), 1);
});

const computeBarWidth = (val) => {
  const num = Math.abs(Number(val) || 0);
  return Math.max(2, Math.min(100, (num / maxChartValue.value) * 100));
};
</script>
