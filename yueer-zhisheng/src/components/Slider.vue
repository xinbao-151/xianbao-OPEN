<script setup lang="ts">
import { computed, ref } from 'vue';

const props = withDefaults(
  defineProps<{
    modelValue: number;
    buffered?: number;
    disabled?: boolean;
    formatValue?: (ratio: number) => string;
    ariaLabel?: string;
  }>(),
  { buffered: 0, disabled: false, ariaLabel: '进度' },
);

const emit = defineEmits<{ (event: 'update:modelValue', value: number): void }>();

const track = ref<HTMLDivElement | null>(null);
const hovering = ref(false);
const dragging = ref(false);

const ratio = computed(() => Math.max(0, Math.min(1, props.modelValue || 0)));
const bufferRatio = computed(() => Math.max(ratio.value, Math.min(1, props.buffered || 0)));
const tooltip = computed(() => {
  if (!props.formatValue) return '';
  return props.formatValue(ratio.value);
});

function ratioFromEvent(event: PointerEvent): number {
  const element = track.value;
  if (!element) return 0;
  const rect = element.getBoundingClientRect();
  const value = (event.clientX - rect.left) / Math.max(1, rect.width);
  return Math.max(0, Math.min(1, value));
}

function onPointerDown(event: PointerEvent): void {
  if (props.disabled) return;
  dragging.value = true;
  (event.target as HTMLElement).setPointerCapture?.(event.pointerId);
  emit('update:modelValue', ratioFromEvent(event));
}

function onPointerMove(event: PointerEvent): void {
  if (!dragging.value || props.disabled) return;
  emit('update:modelValue', ratioFromEvent(event));
}

function onPointerUp(event: PointerEvent): void {
  if (!dragging.value) return;
  dragging.value = false;
  (event.target as HTMLElement).releasePointerCapture?.(event.pointerId);
}
</script>

<template>
  <div
    ref="track"
    class="slider"
    :class="{ disabled, dragging }"
    role="slider"
    :aria-label="ariaLabel"
    :aria-valuenow="Math.round(ratio * 100)"
    aria-valuemin="0"
    aria-valuemax="100"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
    @pointerenter="hovering = true"
    @pointerleave="hovering = false"
  >
    <div class="rail">
      <div class="buffer" :style="{ width: `${bufferRatio * 100}%` }" />
      <div class="fill" :style="{ width: `${ratio * 100}%` }" />
    </div>
    <div class="thumb" :style="{ left: `${ratio * 100}%` }" />
    <div v-if="hovering && tooltip" class="tooltip">{{ tooltip }}</div>
  </div>
</template>

<style scoped>
.slider {
  position: relative;
  height: 20px;
  display: flex;
  align-items: center;
  cursor: pointer;
  touch-action: none;
  flex: 1;
  min-width: 0;
}

.slider.disabled {
  cursor: default;
  opacity: 0.5;
}

.rail {
  position: relative;
  width: 100%;
  height: 4px;
  border-radius: 999px;
  background: var(--line-strong);
  overflow: hidden;
}

.buffer,
.fill {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  border-radius: 999px;
}

.buffer {
  background: rgba(255, 255, 255, 0.12);
}

.fill {
  background: var(--accent-gradient);
}

.thumb {
  position: absolute;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--text);
  transform: translateX(-50%);
  opacity: 0;
  transition: opacity var(--dur) var(--ease), transform var(--dur) var(--ease);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.45);
  pointer-events: none;
}

.slider:hover .thumb,
.slider.dragging .thumb {
  opacity: 1;
}

.tooltip {
  position: absolute;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  padding: 3px 7px;
  border-radius: 6px;
  background: var(--elev-2);
  border: 1px solid var(--line);
  color: var(--text-2);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  pointer-events: none;
  box-shadow: var(--shadow-soft);
}
</style>
