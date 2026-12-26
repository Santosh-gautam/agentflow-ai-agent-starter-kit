<template>
  <!-- Mobile Backdrop -->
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
      class="lg:hidden fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm"
      @click="$emit('close')"
    ></div>
  </Transition>

  <!-- Docked (Desktop) / Slide-over (Mobile) Left Sidebar -->
  <aside
    class="z-40 shrink-0 bg-[#060911]/95 backdrop-blur-xl border-r border-white/[0.07] flex flex-col transition-all duration-200 ease-out overflow-hidden"
    :class="[
      open
        ? 'fixed lg:relative inset-y-0 left-0 w-64 translate-x-0 shadow-2xl lg:shadow-none'
        : 'fixed lg:relative inset-y-0 left-0 w-64 lg:w-0 -translate-x-full lg:translate-x-0 lg:border-r-0 pointer-events-none lg:pointer-events-none',
    ]"
    :aria-hidden="!open"
  >
    <div class="w-64 h-full flex flex-col">
      <!-- Top Action: New Chat + Close -->
      <div class="shrink-0 p-3 flex items-center gap-2 border-b border-white/[0.06]">
        <button
          type="button"
          @click="$emit('newChat')"
          class="flex-1 h-9 px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.09] text-xs font-semibold text-white flex items-center gap-2 transition-colors"
        >
          <AppIcon name="plus" :size="14" />
          <span>New Chat</span>
        </button>

        <button
          type="button"
          @click="$emit('close')"
          class="lg:hidden h-9 w-9 rounded-xl border border-white/[0.08] hover:bg-white/[0.07] text-slate-400 hover:text-white flex items-center justify-center shrink-0"
          title="Close sidebar"
        >
          <AppIcon name="x" :size="14" />
        </button>
      </div>

      <!-- Search Filter -->
      <div class="shrink-0 px-3 pt-2.5 pb-2">
        <div class="relative">
          <AppIcon
            name="search"
            :size="13"
            class="absolute left-2.5 top-2.5 text-slate-500 pointer-events-none"
          />
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Search chats..."
            class="w-full h-8 pl-8 pr-7 rounded-lg bg-white/[0.03] border border-white/[0.06] focus:border-blue-500/50 focus:bg-slate-900/80 text-xs text-slate-200 placeholder-slate-500 outline-none transition-colors"
          />
          <button
            v-if="searchQuery"
            type="button"
            @click="searchQuery = ''"
            class="absolute right-2 top-2 text-slate-500 hover:text-slate-300"
            title="Clear search"
          >
            <AppIcon name="x" :size="12" />
          </button>
        </div>
      </div>

      <!-- Grouped Chat List -->
      <div class="flex-1 overflow-y-auto px-2 pb-3 space-y-4">
        <div v-if="groupedSessions.length === 0" class="px-3 py-8 text-center space-y-1.5">
          <p class="text-xs font-medium text-slate-400">
            {{ searchQuery ? 'No matching chats' : 'No chats yet' }}
          </p>
          <p class="text-[11px] text-slate-500">
            {{ searchQuery ? 'Try a different keyword.' : 'Send a message to start a thread.' }}
          </p>
        </div>

        <div v-for="group in groupedSessions" :key="group.label" class="space-y-1">
          <p class="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            {{ group.label }}
          </p>

          <div
            v-for="session in group.items"
            :key="session.id"
            class="group relative rounded-xl transition-colors"
            :class="session.id === activeChatId
              ? 'bg-white/[0.09] text-white'
              : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-200'"
          >
            <!-- Inline Rename Mode -->
            <form
              v-if="editingId === session.id"
              @submit.prevent="commitRename(session.id)"
              class="p-1.5 space-y-1"
            >
              <input
                ref="renameInput"
                v-model="editingTitle"
                type="text"
                maxlength="80"
                @keydown.esc="cancelRename"
                @blur="commitRename(session.id)"
                class="w-full h-7 px-2 rounded-lg bg-slate-950 border text-xs text-white outline-none"
                :class="renameError ? 'border-rose-500/70' : 'border-blue-500/60'"
              />
              <p v-if="renameError" class="text-[10px] text-rose-400 px-1">{{ renameError }}</p>
            </form>

            <!-- Normal Row -->
            <button
              v-else
              type="button"
              @click="$emit('selectChat', session.id)"
              class="w-full px-2.5 py-2 pr-14 text-left flex items-center gap-2 min-w-0"
            >
              <AppIcon
                name="chat"
                :size="13"
                :class="session.id === activeChatId ? 'text-blue-400' : 'text-slate-500'"
              />
              <span class="text-xs font-medium truncate flex-1">{{ session.title }}</span>
            </button>

            <!-- Hover Actions -->
            <div
              v-if="editingId !== session.id"
              class="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5 transition-opacity"
              :class="session.id === activeChatId ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'"
            >
              <button
                type="button"
                @click.stop="startRename(session)"
                class="w-6 h-6 rounded-md hover:bg-white/[0.1] text-slate-400 hover:text-white flex items-center justify-center"
                title="Rename chat"
              >
                <AppIcon name="edit" :size="11" />
              </button>
              <button
                type="button"
                @click.stop="$emit('deleteChat', session.id)"
                class="w-6 h-6 rounded-md hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 flex items-center justify-center"
                title="Delete chat"
              >
                <AppIcon name="trash" :size="11" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Footer -->
      <div class="shrink-0 px-3 py-2.5 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-slate-500">
        <span>{{ sessions.length }} {{ sessions.length === 1 ? 'chat' : 'chats' }}</span>

        <template v-if="sessions.length > 0">
          <div v-if="confirmingClear" class="flex items-center gap-1.5">
            <button
              type="button"
              @click="confirmClearAll"
              class="text-rose-400 hover:text-rose-300 font-semibold"
            >
              Confirm
            </button>
            <span>·</span>
            <button
              type="button"
              @click="confirmingClear = false"
              class="text-slate-400 hover:text-white"
            >
              Cancel
            </button>
          </div>
          <button
            v-else
            type="button"
            @click="confirmingClear = true"
            class="hover:text-rose-400 transition-colors"
          >
            Clear all
          </button>
        </template>
      </div>
    </div>
  </aside>
</template>

<script setup>
import { computed, nextTick, ref } from 'vue';
import AppIcon from './AppIcon.vue';

const props = defineProps({
  open: { type: Boolean, default: true },
  sessions: { type: Array, required: true },
  activeChatId: { type: String, default: null },
});

const emit = defineEmits(['close', 'newChat', 'selectChat', 'renameChat', 'deleteChat', 'clearAll']);

const searchQuery = ref('');
const editingId = ref(null);
const editingTitle = ref('');
const renameError = ref('');
const renameInput = ref(null);
const confirmingClear = ref(false);

const filteredSessions = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  if (!q) return props.sessions;
  return props.sessions.filter((s) => {
    if (s.title.toLowerCase().includes(q)) return true;
    return s.messages?.some((m) => (m.text || '').toLowerCase().includes(q));
  });
});

const groupedSessions = computed(() => {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 86_400_000;
  const startOfWeek = startOfToday - 7 * 86_400_000;

  const buckets = {
    Today: [],
    Yesterday: [],
    'Previous 7 Days': [],
    Older: [],
  };

  for (const s of filteredSessions.value) {
    const t = new Date(s.updatedAt).getTime();
    if (t >= startOfToday) buckets.Today.push(s);
    else if (t >= startOfYesterday) buckets.Yesterday.push(s);
    else if (t >= startOfWeek) buckets['Previous 7 Days'].push(s);
    else buckets.Older.push(s);
  }

  return Object.entries(buckets)
    .filter(([, items]) => items.length > 0)
    .map(([label, items]) => ({ label, items }));
});

const startRename = async (session) => {
  editingId.value = session.id;
  editingTitle.value = session.title;
  renameError.value = '';
  await nextTick();
  const el = Array.isArray(renameInput.value) ? renameInput.value[0] : renameInput.value;
  el?.focus();
  el?.select();
};

const commitRename = (id) => {
  if (editingId.value !== id) return;
  const trimmed = editingTitle.value.trim();
  if (!trimmed) {
    renameError.value = 'Title cannot be empty';
    editingId.value = null;
    setTimeout(() => { renameError.value = ''; }, 1500);
    return;
  }
  emit('renameChat', { id, title: trimmed.slice(0, 80) });
  editingId.value = null;
  renameError.value = '';
};

const cancelRename = () => {
  editingId.value = null;
  renameError.value = '';
};

const confirmClearAll = () => {
  confirmingClear.value = false;
  emit('clearAll');
};
</script>
