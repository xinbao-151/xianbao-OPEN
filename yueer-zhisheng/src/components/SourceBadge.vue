<script setup lang="ts">
import { computed } from 'vue';
import { sourceMeta } from '@/engine/format';

const props = withDefaults(
  defineProps<{
    source?: string;
    label?: boolean;
  }>(),
  { label: false, source: '' },
);

const meta = computed(() => sourceMeta(props.source));
</script>

<template>
  <span class="source-badge" :title="meta.label">
    <i :style="{ background: meta.color }" />
    <span v-if="label">{{ meta.short }}</span>
  </span>
</template>

<style scoped>
.source-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11.5px;
  color: var(--text-3);
  flex: none;
}

.source-badge i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex: none;
}
</style>
