<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import Icon from './Icon.vue';

export interface MenuItem {
  id: string;
  label: string;
  icon?: string;
  danger?: boolean;
  divider?: boolean;
  disabled?: boolean;
}

const props = defineProps<{
  x: number;
  y: number;
  items: MenuItem[];
}>();

const emit = defineEmits<{
  (event: 'select', id: string): void;
  (event: 'close'): void;
}>();

const element = ref<HTMLDivElement | null>(null);
const position = ref({ left: props.x, top: props.y });

function measure(): void {
  const node = element.value;
  if (!node) return;
  const rect = node.getBoundingClientRect();
  const margin = 8;
  position.value = {
    left: Math.min(props.x, window.innerWidth - rect.width - margin),
    top: Math.min(props.y, window.innerHeight - rect.height - margin),
  };
}

function onPointerDown(event: PointerEvent): void {
  if (!element.value?.contains(event.target as Node)) emit('close');
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') emit('close');
}

onMounted(() => {
  measure();
  window.addEventListener('pointerdown', onPointerDown, true);
  window.addEventListener('keydown', onKeydown);
  window.addEventListener('blur', () => emit('close'));
});

onBeforeUnmount(() => {
  window.removeEventListener('pointerdown', onPointerDown, true);
  window.removeEventListener('keydown', onKeydown);
});

function select(item: MenuItem): void {
  if (item.disabled) return;
  emit('select', item.id);
}
</script>

<template>
  <Teleport to="body">
    <div ref="element" class="context-menu" :style="{ left: `${position.left}px`, top: `${position.top}px` }">
      <template v-for="item in items" :key="item.id">
        <div v-if="item.divider" class="divider" />
        <button
          v-else
          class="menu-item"
          :class="{ danger: item.danger, disabled: item.disabled }"
          @click="select(item)"
        >
          <Icon v-if="item.icon" :name="item.icon" :size="15" />
          <span>{{ item.label }}</span>
        </button>
      </template>
    </div>
  </Teleport>
</template>

<style scoped>
.context-menu {
  position: fixed;
  z-index: 120;
  min-width: 188px;
  padding: 6px;
  border-radius: 12px;
  background: var(--glass);
  border: 1px solid var(--line);
  box-shadow: var(--shadow);
  backdrop-filter: blur(18px);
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
  font-size: 12.5px;
  color: var(--text-2);
  text-align: left;
  transition: background var(--dur) var(--ease), color var(--dur) var(--ease);
}

.menu-item:hover {
  background: var(--hover);
  color: var(--text);
}

.menu-item.danger {
  color: #fca5a5;
}

.menu-item.disabled {
  opacity: 0.45;
  cursor: default;
}

.divider {
  height: 1px;
  background: var(--line);
  margin: 5px 7px;
}
</style>
