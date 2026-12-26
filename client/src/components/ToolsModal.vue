<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
    <div class="w-full max-w-xl rounded-3xl border border-slate-800 bg-slate-900 p-6 sm:p-8 shadow-2xl space-y-6 relative max-h-[85vh] overflow-y-auto">
      <div class="flex items-center justify-between border-b border-slate-800 pb-4">
        <div class="flex items-center gap-2.5">
          <span class="text-xl">🧰</span>
          <div>
            <h3 class="text-base font-black text-white">Registered Tool Catalog</h3>
            <p class="text-[11px] text-slate-400">{{ tools.length }} schema-validated tools exposed by /api/tools</p>
          </div>
        </div>
        <button @click="$emit('close')" class="text-slate-400 hover:text-white text-sm">✕</button>
      </div>

      <div class="space-y-3">
        <div
          v-for="tool in tools"
          :key="tool.name"
          class="p-4 rounded-2xl bg-slate-950 border border-slate-800/90 space-y-2"
        >
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <span>{{ tool.icon }}</span>
              <span class="text-xs font-bold text-emerald-400 font-mono">{{ tool.name }}</span>
            </div>
            <div class="flex items-center gap-1.5">
              <span
                class="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase border"
                :class="tool.source === 'live'
                  ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                  : 'bg-amber-500/10 text-amber-300 border-amber-500/30'"
              >
                {{ tool.source }}
              </span>
              <span class="px-2 py-0.5 rounded-full text-[9px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/30">
                JSON Schema
              </span>
            </div>
          </div>
          <p class="text-xs text-slate-300 leading-relaxed">{{ tool.description }}</p>
        </div>
      </div>

      <div class="pt-4 border-t border-slate-800 text-right">
        <button
          @click="$emit('close')"
          class="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold"
        >
          Close
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  tools: { type: Array, required: true },
});
defineEmits(['close']);
</script>
