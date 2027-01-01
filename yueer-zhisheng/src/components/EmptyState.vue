<script setup lang="ts">
import Icon from './Icon.vue';

withDefaults(
  defineProps<{
    icon?: string;
    title: string;
    description?: string;
  }>(),
  { icon: 'music', description: '' },
);
</script>

<template>
  <div class="empty fade-up">
    <div class="glyph">
      <Icon :name="icon" :size="26" />
    </div>
    <h3>{{ title }}</h3>
    <p v-if="description">{{ description }}</p>
    <slot name="action" />
  </div>
</template>

<style scoped>
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 64px 24px;
  text-align: center;
  color: var(--text-2);
}

.glyph {
  width: 56px;
  height: 56px;
  display: grid;
  place-items: center;
  border-radius: 18px;
  background: var(--elev);
  border: 1px solid var(--line);
  color: var(--text-3);
  margin-bottom: 8px;
}

h3 {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--text);
}

p {
  margin: 0;
  font-size: 13px;
  max-width: 420px;
  line-height: 1.6;
  color: var(--text-3);
}

:slotted(button) {
  margin-top: 10px;
}
</style>
