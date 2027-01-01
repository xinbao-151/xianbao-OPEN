<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { coverGradient } from '@/engine/format';

const props = withDefaults(
  defineProps<{
    src?: string;
    seed: string;
    size?: number;
    radius?: string;
    initial?: string;
    alt?: string;
    fill?: boolean;
  }>(),
  { size: 44, radius: '10px', initial: '♪', alt: '', fill: false },
);

const broken = ref(false);
watch(
  () => props.src,
  () => {
    broken.value = false;
  },
);

const showImage = computed(() => Boolean(props.src) && !broken.value);
const style = computed(() => ({
  width: props.fill ? '100%' : `${props.size}px`,
  height: props.fill ? '100%' : `${props.size}px`,
  borderRadius: props.radius,
  background: coverGradient(props.seed || props.src || 'listen-lite'),
}));
</script>

<template>
  <div class="cover" :style="style">
    <img v-if="showImage" :src="src" :alt="alt" loading="lazy" @error="broken = true" />
    <span v-else class="cover-initial">{{ initial }}</span>
  </div>
</template>

<style scoped>
.cover {
  position: relative;
  overflow: hidden;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);
}

.cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.cover-initial {
  font-size: 40%;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.92);
  text-shadow: 0 1px 6px rgba(0, 0, 0, 0.25);
  letter-spacing: 0.02em;
}
</style>
