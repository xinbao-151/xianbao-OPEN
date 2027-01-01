<script setup lang="ts">
import { computed } from 'vue';
import type { SourceMeta } from '@/engine/format';
import { SOURCES, sourceMeta } from '@/engine/format';

const props = withDefaults(
  defineProps<{
    modelValue: string;
    includeAll?: boolean;
    compact?: boolean;
    sources?: SourceMeta[];
  }>(),
  { includeAll: true, compact: false, sources: undefined },
);

const emit = defineEmits<{ (event: 'update:modelValue', value: string): void }>();

const list = computed(() => {
  const base = props.sources ?? SOURCES;
  return base.filter(
    (source) =>
      source.id !== 'localmusic' && (props.includeAll || source.id !== 'allmusic'),
  );
});
</script>

<template>
  <div class="chips" :class="{ compact }">
    <button
      v-for="source in list"
      :key="source.id"
      class="chip source-chip"
      :class="{ 'is-active': modelValue === source.id }"
      :data-testid="`source-${source.id}`"
      @click="emit('update:modelValue', source.id)"
    >
      <i
        v-if="source.id !== 'allmusic'"
        class="dot"
        :style="{ background: source.color, opacity: modelValue === source.id ? 1 : 0.7 }"
      />
      {{ source.id === 'allmusic' ? '全部' : sourceMeta(source.id).short }}
    </button>
  </div>
</template>

<style scoped>
.chips {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.chips.compact {
  gap: 6px;
}

.source-chip .dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}
</style>
