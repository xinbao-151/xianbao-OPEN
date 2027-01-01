<script setup lang="ts">
import { computed, ref } from 'vue';
import Icon from './Icon.vue';

const props = withDefaults(
  defineProps<{
    modelValue: string;
    placeholder?: string;
    autofocus?: boolean;
    compact?: boolean;
  }>(),
  { placeholder: '搜索歌曲、歌手或专辑', autofocus: false, compact: false },
);

const emit = defineEmits<{
  (event: 'update:modelValue', value: string): void;
  (event: 'submit'): void;
  (event: 'clear'): void;
}>();

const input = ref<HTMLInputElement | null>(null);
const focused = ref(false);

const value = computed({
  get: () => props.modelValue,
  set: (next: string) => emit('update:modelValue', next),
});

function focus(): void {
  input.value?.focus();
  input.value?.select();
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Enter') emit('submit');
  if (event.key === 'Escape') {
    (event.target as HTMLInputElement).blur();
  }
}

defineExpose({ focus });
</script>

<template>
  <div class="search-box" :class="{ focused, compact }">
    <Icon name="search" :size="compact ? 17 : 19" />
    <input
      ref="input"
      v-model="value"
      type="text"
      :placeholder="placeholder"
      :autofocus="autofocus"
      spellcheck="false"
      @focus="focused = true"
      @blur="focused = false"
      @keydown="onKeydown"
    />
    <button v-if="value" class="clear" title="清空" @click="emit('clear')">
      <Icon name="close" :size="14" />
    </button>
    <span v-else class="hint">Enter</span>
  </div>
</template>

<style scoped>
.search-box {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 46px;
  padding: 0 14px 0 16px;
  border-radius: 999px;
  background: var(--elev);
  border: 1px solid var(--line);
  color: var(--text-3);
  transition: border-color var(--dur) var(--ease), box-shadow var(--dur) var(--ease);
}

.search-box.compact {
  height: 38px;
  padding: 0 10px 0 13px;
}

.search-box.focused {
  border-color: rgba(124, 92, 255, 0.5);
  box-shadow: 0 0 0 4px var(--accent-soft);
  color: var(--accent);
}

input {
  flex: 1;
  min-width: 0;
  height: 100%;
  border: none;
  background: transparent;
  outline: none;
  color: var(--text);
  font-size: 14px;
}

input::placeholder {
  color: var(--text-3);
}

.hint {
  font-size: 10.5px;
  letter-spacing: 0.04em;
  padding: 2px 6px;
  border-radius: 5px;
  border: 1px solid var(--line);
  color: var(--text-3);
}

.clear {
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  color: var(--text-3);
  background: var(--hover);
}

.clear:hover {
  color: var(--text);
}
</style>
