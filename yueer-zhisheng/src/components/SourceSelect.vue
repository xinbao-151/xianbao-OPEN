<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import type { SourceMeta } from '@/engine/format';
import { sourceMeta } from '@/engine/format';
import Icon from './Icon.vue';

const props = withDefaults(
  defineProps<{
    modelValue: string;
    sources: SourceMeta[];
    size?: 'sm' | 'md';
  }>(),
  { size: 'md' },
);

const emit = defineEmits<{ (event: 'update:modelValue', value: string): void }>();

const open = ref(false);
const trigger = ref<HTMLElement | null>(null);
const menu = ref<HTMLElement | null>(null);
const position = ref({ top: 0, left: 0, minWidth: 200 });

const current = computed(() => sourceMeta(props.modelValue));
const menuWidth = computed(() => Math.max(216, position.value.minWidth));

function place(): void {
  const rect = trigger.value?.getBoundingClientRect();
  if (!rect) return;
  const left = Math.min(rect.left, window.innerWidth - menuWidth.value - 12);
  const maxTop = window.innerHeight - 320;
  position.value = {
    top: Math.min(rect.bottom + 6, Math.max(12, maxTop)),
    left: Math.max(12, left),
    minWidth: rect.width,
  };
}

function close(): void {
  open.value = false;
}

function onDocPointerDown(event: PointerEvent): void {
  const target = event.target as Node;
  if (trigger.value?.contains(target) || menu.value?.contains(target)) return;
  close();
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') close();
}

watch(open, async (value) => {
  if (value) {
    await nextTick();
    place();
    window.addEventListener('pointerdown', onDocPointerDown, true);
    window.addEventListener('keydown', onKeydown);
  } else {
    window.removeEventListener('pointerdown', onDocPointerDown, true);
    window.removeEventListener('keydown', onKeydown);
  }
});

onBeforeUnmount(() => {
  window.removeEventListener('pointerdown', onDocPointerDown, true);
  window.removeEventListener('keydown', onKeydown);
});

function choose(id: string): void {
  emit('update:modelValue', id);
  close();
}
</script>

<template>
  <div class="source-select">
    <button
      ref="trigger"
      class="trigger"
      :class="size"
      data-testid="source-trigger"
      :title="`音源：${current.label}`"
      @click="open = !open"
    >
      <i class="dot" :style="{ background: current.color }" />
      <span class="label">{{ current.short }}</span>
      <Icon name="chevron-down" :size="13" class="chev" :class="{ open }" />
    </button>

    <Teleport to="body">
      <div
        v-if="open"
        ref="menu"
        class="menu"
        :style="{ top: `${position.top}px`, left: `${position.left}px`, width: `${menuWidth}px` }"
      >
        <button
          v-for="source in sources"
          :key="source.id"
          class="menu-item"
          :class="{ 'is-active': source.id === modelValue }"
          :data-testid="`source-${source.id}`"
          @click="choose(source.id)"
        >
          <i class="dot" :style="{ background: source.color }" />
          <span class="menu-label">{{ source.label }}</span>
          <Icon v-if="source.id === modelValue" name="check" :size="14" />
        </button>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.source-select {
  flex: none;
}

.trigger {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 40px;
  padding: 0 12px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--elev);
  color: var(--text);
  font-size: 12.5px;
  font-weight: 550;
  transition: border-color var(--dur) var(--ease), background var(--dur) var(--ease);
  white-space: nowrap;
}

.trigger.sm {
  height: 32px;
  padding: 0 10px;
  font-size: 12px;
}

.trigger:hover {
  border-color: var(--line-strong);
  background: var(--hover);
}

.dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex: none;
}

.chev {
  color: var(--text-3);
  transition: transform var(--dur) var(--ease);
}

.chev.open {
  transform: rotate(180deg);
}

.menu {
  position: fixed;
  z-index: 130;
  max-height: 320px;
  overflow-y: auto;
  padding: 5px;
  border-radius: 12px;
  border: 1px solid var(--line);
  background: var(--glass);
  backdrop-filter: blur(18px);
  box-shadow: var(--shadow);
  animation: fade-up 140ms var(--ease) both;
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  height: 32px;
  padding: 0 9px;
  border-radius: 8px;
  color: var(--text-2);
  font-size: 12.5px;
  text-align: left;
  transition: background var(--dur) var(--ease), color var(--dur) var(--ease);
}

.menu-item:hover {
  background: var(--hover);
  color: var(--text);
}

.menu-item.is-active {
  color: var(--text);
  background: var(--accent-soft);
}

.menu-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
