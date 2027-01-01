<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import Icon from './Icon.vue';
import { toggleTheme, settingsState } from '@/stores/settings';
import { goBack, goForward, uiState } from '@/stores/ui';

const maximized = ref(false);
let unsubscribe: (() => void) | undefined;

onMounted(async () => {
  if (!window.l1) return;
  maximized.value = await window.l1.win.isMaximized();
  unsubscribe = window.l1.win.onMaximizeChange((value) => {
    maximized.value = value;
  });
});

onBeforeUnmount(() => unsubscribe?.());

function minimize(): void {
  void window.l1?.win.minimize();
}

function toggleMaximize(): void {
  void window.l1?.win.toggleMaximize();
}

function close(): void {
  void window.l1?.win.close();
}
</script>

<template>
  <header class="titlebar drag-region">
    <div class="brand">
      <span class="mark"><Icon name="music" :size="15" /></span>
      <span class="name">悦耳之声</span>
    </div>

    <div class="nav no-drag">
      <button
        class="icon-btn"
        :disabled="!uiState.stack.length"
        title="后退"
        @click="goBack()"
      >
        <Icon name="chevron-left" :size="17" />
      </button>
      <button
        class="icon-btn"
        :disabled="!uiState.forward.length"
        title="前进"
        @click="goForward()"
      >
        <Icon name="chevron-right" :size="17" />
      </button>
    </div>

    <div class="spacer" />

    <div class="actions no-drag">
      <button class="icon-btn" :title="settingsState.theme === 'dark' ? '切换浅色' : '切换深色'" @click="toggleTheme()">
        <Icon :name="settingsState.theme === 'dark' ? 'sun' : 'moon'" :size="17" />
      </button>
    </div>

    <div class="window-controls no-drag">
      <button class="win-btn" title="最小化" @click="minimize()">
        <Icon name="minimize" :size="15" />
      </button>
      <button class="win-btn" :title="maximized ? '还原' : '最大化'" @click="toggleMaximize()">
        <Icon :name="maximized ? 'restore' : 'maximize'" :size="14" />
      </button>
      <button class="win-btn close" title="关闭" @click="close()">
        <Icon name="close" :size="15" />
      </button>
    </div>
  </header>
</template>

<style scoped>
.titlebar {
  height: var(--titlebar-h);
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 8px 0 16px;
  border-bottom: 1px solid var(--line);
  background: var(--bg-2);
  user-select: none;
  flex: none;
}

.brand {
  display: flex;
  align-items: center;
  gap: 9px;
}

.mark {
  width: 24px;
  height: 24px;
  border-radius: 8px;
  display: grid;
  place-items: center;
  color: #fff;
  background: var(--accent-gradient);
  box-shadow: 0 4px 14px rgba(124, 92, 255, 0.4);
}

.name {
  font-size: 13px;
  font-weight: 650;
  letter-spacing: 0.01em;
}

.nav {
  display: flex;
  gap: 2px;
  margin-left: 10px;
}

.spacer {
  flex: 1;
}

.actions {
  display: flex;
  gap: 4px;
}

.window-controls {
  display: flex;
  margin-left: 4px;
}

.win-btn {
  width: 40px;
  height: 30px;
  display: grid;
  place-items: center;
  color: var(--text-2);
  border-radius: 7px;
  transition: background var(--dur) var(--ease), color var(--dur) var(--ease);
}

.win-btn:hover {
  background: var(--hover);
  color: var(--text);
}

.win-btn.close:hover {
  background: #e5484d;
  color: #fff;
}
</style>
