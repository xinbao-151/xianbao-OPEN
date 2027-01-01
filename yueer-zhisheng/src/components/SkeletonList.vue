<script setup lang="ts">
withDefaults(defineProps<{ rows?: number }>(), { rows: 8 });
</script>

<template>
  <div class="skeleton-list" aria-hidden="true">
    <div v-for="row in rows" :key="row" class="skeleton-row">
      <div class="skeleton" style="width: 40px; height: 40px; border-radius: 10px" />
      <div class="lines">
        <div class="skeleton" :style="{ width: `${38 + ((row * 13) % 34)}%`, height: '12px' }" />
        <div class="skeleton" :style="{ width: `${20 + ((row * 7) % 18)}%`, height: '10px' }" />
      </div>
      <div class="skeleton" style="width: 70px; height: 10px" />
      <div class="skeleton" style="width: 44px; height: 10px" />
    </div>
  </div>
</template>

<style scoped>
.skeleton-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 6px 0;
}

.skeleton-row {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 8px 12px;
  height: 56px;
}

.lines {
  display: flex;
  flex-direction: column;
  gap: 7px;
  flex: 1;
}
</style>
