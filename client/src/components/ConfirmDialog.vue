<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition-opacity duration-150 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-120 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="open"
        class="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm"
        @click.self="$emit('cancel')"
        role="dialog"
        aria-modal="true"
        :aria-label="title"
      >
        <div class="w-full max-w-sm rounded-2xl bg-[#0b101d] border border-white/[0.1] shadow-2xl p-5 space-y-4">
          <div class="flex items-start gap-3">
            <div class="w-9 h-9 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-400 flex items-center justify-center shrink-0">
              <AppIcon name="trash" :size="16" />
            </div>
            <div class="space-y-1 min-w-0">
              <h3 class="text-sm font-bold text-white">{{ title }}</h3>
              <p class="text-xs text-slate-400 leading-relaxed break-words">{{ message }}</p>
            </div>
          </div>

          <div class="flex items-center justify-end gap-2 pt-2 border-t border-white/[0.06]">
            <button
              type="button"
              @click="$emit('cancel')"
              class="h-8 px-3.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-xs font-medium text-slate-300 hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              @click="$emit('confirm')"
              class="h-8 px-3.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white transition-colors shadow-sm shadow-rose-600/20"
            >
              {{ confirmLabel }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { onBeforeUnmount, onMounted } from 'vue';
import AppIcon from './AppIcon.vue';

const props = defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, default: 'Delete chat?' },
  message: { type: String, default: 'This conversation will be permanently removed from this browser.' },
  confirmLabel: { type: String, default: 'Delete' },
});

const emit = defineEmits(['confirm', 'cancel']);

const onKeydown = (e) => {
  if (e.key === 'Escape' && props.open) {
    emit('cancel');
  }
};

onMounted(() => window.addEventListener('keydown', onKeydown));
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown));
</script>
