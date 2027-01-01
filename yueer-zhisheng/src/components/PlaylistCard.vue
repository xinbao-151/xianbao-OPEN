<script setup lang="ts">
import { computed } from 'vue';
import type { DiscoverPlaylist } from '@/engine/media';
import CoverArt from './CoverArt.vue';
import Icon from './Icon.vue';
import { formatCount, sourceMeta } from '@/engine/format';

const props = withDefaults(
  defineProps<{
    playlist: DiscoverPlaylist;
    active?: boolean;
  }>(),
  { active: false },
);

const emit = defineEmits<{ (event: 'open'): void }>();

const meta = computed(() => sourceMeta((props.playlist as { source?: string }).source));
</script>

<template>
  <button class="playlist-card" :class="{ active }" @click="emit('open')">
    <div class="cover-wrap">
      <CoverArt
        :src="playlist.cover_img_url"
        :seed="playlist.id"
        radius="14px"
        fill
        class="card-cover"
      />
      <span class="play-badge">
        <Icon name="play" :size="16" />
      </span>
      <span v-if="playlist.count" class="count-badge">{{ formatCount(playlist.count) }}</span>
    </div>
    <div class="meta">
      <span class="title">{{ playlist.title }}</span>
      <span class="sub">
        <i v-if="meta" class="dot" :style="{ background: meta.color }" />
        {{ playlist.author || meta.label }}
      </span>
    </div>
  </button>
</template>

<style scoped>
.playlist-card {
  display: flex;
  flex-direction: column;
  gap: 9px;
  text-align: left;
  min-width: 0;
}

.cover-wrap {
  position: relative;
  width: 100%;
  aspect-ratio: 1 / 1;
  border-radius: 14px;
  overflow: hidden;
  background: var(--elev);
  box-shadow: var(--shadow-soft);
  transition: transform 220ms var(--ease), box-shadow 220ms var(--ease);
}

.playlist-card:hover .cover-wrap {
  transform: translateY(-3px);
  box-shadow: var(--shadow);
}

.card-cover {
  width: 100%;
  height: 100%;
}

.card-cover :deep(img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.play-badge {
  position: absolute;
  right: 10px;
  bottom: 10px;
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  color: #fff;
  background: var(--accent-gradient);
  box-shadow: 0 6px 18px rgba(124, 92, 255, 0.45);
  opacity: 0;
  transform: translateY(6px) scale(0.9);
  transition: all 220ms var(--ease);
}

.playlist-card:hover .play-badge {
  opacity: 1;
  transform: none;
}

.count-badge {
  position: absolute;
  left: 9px;
  top: 9px;
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 10.5px;
  color: #fff;
  background: rgba(8, 10, 16, 0.55);
  backdrop-filter: blur(8px);
}

.meta {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  padding: 0 2px;
}

.title {
  font-size: 13px;
  font-weight: 550;
  color: var(--text);
  line-height: 1.35;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.sub {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  color: var(--text-3);
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  flex: none;
}
</style>
