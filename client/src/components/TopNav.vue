<template>
  <header class="relative z-30 w-full shrink-0 border-b border-white/[0.07] bg-[#070a12]/80 backdrop-blur-xl px-3 sm:px-5 h-14 flex items-center justify-between gap-2 sm:gap-3 overflow-hidden">
    <!-- Brand + Sidebar Toggle -->
    <div class="flex items-center gap-2 sm:gap-2.5 min-w-0 shrink-0">
      <button
        type="button"
        @click="$emit('toggleSidebar')"
        class="h-8 w-8 rounded-lg border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.08] text-slate-300 hover:text-white flex items-center justify-center transition-colors shrink-0"
        title="Toggle Chat History Sidebar"
      >
        <AppIcon name="sidebar" :size="15" />
      </button>

      <button
        type="button"
        @click="$emit('update:activeView', 'chat')"
        class="flex items-center gap-2 text-left min-w-0"
        title="Go to Agent Chat"
      >
        <div class="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 via-blue-600 to-cyan-500 flex items-center justify-center text-white shadow-lg shadow-blue-600/20 ring-1 ring-white/15 shrink-0">
          <AppIcon name="zap" :size="15" :stroke-width="2.2" />
        </div>
        <div class="min-w-0 leading-tight">
          <div class="flex items-center gap-2">
            <h1 class="text-sm font-bold tracking-tight text-white whitespace-nowrap">
              AgentFlow <span class="hidden sm:inline text-slate-400 font-medium">Studio</span>
            </h1>
            <span class="hidden sm:inline px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold uppercase tracking-wider bg-white/[0.05] text-slate-400 border border-white/[0.08]">
              v1.4
            </span>
          </div>
          <p class="hidden sm:flex text-[10.5px] text-slate-500 items-center gap-1.5 whitespace-nowrap">
            <span
              class="w-1.5 h-1.5 rounded-full shrink-0"
              :class="serverOnline ? 'bg-emerald-400' : 'bg-rose-400'"
            ></span>
            <span>{{ serverOnline ? 'Multi-provider engine online' : 'Backend offline' }}</span>
          </p>
        </div>
      </button>
    </div>

    <!-- Desktop Segmented Nav -->
    <nav class="hidden md:flex items-center p-1 bg-white/[0.03] border border-white/[0.07] rounded-xl shrink-0">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        @click="$emit('update:activeView', tab.id)"
        class="px-2.5 lg:px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 whitespace-nowrap"
        :class="activeView === tab.id
          ? 'bg-white/[0.1] text-white shadow-sm ring-1 ring-white/[0.08]'
          : 'text-slate-400 hover:text-slate-200'"
      >
        <AppIcon :name="tab.icon" :size="13" />
        <span class="hidden lg:inline">{{ tab.label }}</span>
        <span class="lg:hidden">{{ tab.shortLabel }}</span>
      </button>
      <div class="w-px h-4 bg-white/[0.08] mx-1"></div>
      <button
        @click="$emit('update:activeView', 'api-guide')"
        class="px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 whitespace-nowrap"
        :class="activeView === 'api-guide'
          ? 'bg-white/[0.1] text-white shadow-sm ring-1 ring-white/[0.08]'
          : 'text-slate-400 hover:text-slate-200'"
      >
        <AppIcon name="book" :size="13" />
        <span class="hidden lg:inline">API Guide</span>
        <span class="lg:hidden">Guide</span>
      </button>
    </nav>

    <!-- Right Controls -->
    <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
      <button
        @click="$emit('openTools')"
        class="hidden sm:flex h-8 px-2.5 rounded-lg border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07] text-slate-300 hover:text-white text-xs font-medium items-center gap-1.5 transition-colors whitespace-nowrap"
        title="Inspect Registered Tools"
      >
        <AppIcon name="wrench" :size="13" />
        <span class="hidden xl:inline">Tools</span>
        <span class="text-[10px] font-mono text-slate-400 bg-white/[0.06] px-1.5 rounded">{{ toolsCount }}</span>
      </button>

      <a
        href="https://github.com/Santosh-gautam/agentflow-ai-agent-starter-kit"
        target="_blank"
        rel="noopener noreferrer"
        class="hidden xl:flex h-8 px-2.5 rounded-lg border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07] text-slate-300 hover:text-white text-xs font-medium items-center gap-1.5 transition-colors whitespace-nowrap"
        title="Star on GitHub"
      >
        <AppIcon name="star" :size="13" />
        <span>Star</span>
      </a>

      <button
        @click="$emit('openSettings')"
        class="h-8 px-2.5 sm:px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all border whitespace-nowrap"
        :class="hasApiKey
          ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/15'
          : 'bg-blue-600 hover:bg-blue-500 text-white border-blue-500/40 shadow-sm shadow-blue-600/20'"
        title="Open AI Provider Settings Sidebar"
      >
        <template v-if="hasApiKey">
          <span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
          <span>{{ providerName }}</span>
        </template>
        <template v-else>
          <AppIcon name="sliders" :size="13" />
          <span class="hidden sm:inline">Models &amp; Keys</span>
          <span class="sm:hidden">Models</span>
        </template>
      </button>

      <button
        v-if="activeView === 'chat' && hasMessages"
        @click="$emit('clearChat')"
        class="h-8 w-8 rounded-lg border border-white/[0.08] bg-white/[0.03] hover:border-rose-500/40 hover:bg-rose-500/10 text-slate-400 hover:text-rose-400 flex items-center justify-center transition-colors shrink-0"
        title="Clear Conversation"
      >
        <AppIcon name="trash" :size="13" />
      </button>
    </div>
  </header>

  <!-- Mobile Nav -->
  <div class="md:hidden shrink-0 flex items-center justify-center px-3 py-2 bg-[#070a12] border-b border-white/[0.07] gap-1 text-xs z-20">
    <button
      v-for="tab in tabs"
      :key="tab.id"
      @click="$emit('update:activeView', tab.id)"
      class="px-3 py-1.5 rounded-lg font-medium flex items-center gap-1.5"
      :class="activeView === tab.id ? 'bg-white/[0.1] text-white' : 'text-slate-400'"
    >
      <AppIcon :name="tab.icon" :size="13" />
      <span>{{ tab.shortLabel }}</span>
    </button>
    <button
      @click="$emit('update:activeView', 'api-guide')"
      class="px-2.5 py-1.5 rounded-lg font-medium flex items-center gap-1"
      :class="activeView === 'api-guide' ? 'bg-white/[0.1] text-white' : 'text-slate-400'"
    >
      <AppIcon name="book" :size="13" />
      <span>Guide</span>
    </button>
  </div>
</template>

<script setup>
import AppIcon from './AppIcon.vue';

defineProps({
  activeView: { type: String, required: true },
  hasApiKey: { type: Boolean, default: false },
  providerName: { type: String, default: 'Gemini' },
  providerIcon: { type: String, default: '✨' },
  hasMessages: { type: Boolean, default: false },
  toolsCount: { type: Number, default: 0 },
  serverOnline: { type: Boolean, default: true },
});

defineEmits(['update:activeView', 'toggleSidebar', 'openSettings', 'openTools', 'clearChat']);

const tabs = [
  { id: 'chat', label: 'Agent Chat', shortLabel: 'Chat', icon: 'chat' },
  { id: 'playground', label: 'Playground', shortLabel: 'Playground', icon: 'flask' },
  { id: 'pipeline', label: 'Pipeline', shortLabel: 'Pipeline', icon: 'pipeline' },
];
</script>
