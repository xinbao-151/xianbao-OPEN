<script setup lang="ts">
import Icon from './Icon.vue';
import { uiState } from '@/stores/ui';
</script>

<template>
  <div class="toast-host">
    <TransitionGroup name="toast">
      <div
        v-for="item in uiState.toasts"
        :key="item.id"
        class="toast"
        :class="`is-${item.kind}`"
        role="status"
      >
        <Icon :name="item.kind === 'error' ? 'info' : item.kind === 'success' ? 'check' : 'info'" :size="15" />
        <span>{{ item.message }}</span>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.toast-host {
  position: fixed;
  right: 24px;
  bottom: calc(var(--player-h) + 18px);
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
  z-index: 80;
  pointer-events: none;
}

.toast {
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: 360px;
  padding: 9px 14px;
  border-radius: 999px;
  background: var(--glass);
  border: 1px solid var(--line);
  box-shadow: var(--shadow);
  backdrop-filter: blur(14px);
  font-size: 12.5px;
  color: var(--text);
}

.toast.is-error {
  border-color: rgba(248, 113, 113, 0.4);
  color: #fca5a5;
}

.toast.is-success {
  border-color: rgba(52, 211, 153, 0.35);
}

.toast-enter-active,
.toast-leave-active {
  transition: all 220ms var(--ease);
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(8px) scale(0.98);
}
</style>
