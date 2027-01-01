<script setup lang="ts">
import { computed } from 'vue';
import type { Track } from '@/types';
import Icon from './Icon.vue';
import CoverArt from './CoverArt.vue';
import SourceBadge from './SourceBadge.vue';
import { isFavorite } from '@/stores/library';

const props = withDefaults(
  defineProps<{
    track: Track;
    index: number;
    active?: boolean;
    playing?: boolean;
    removable?: boolean;
  }>(),
  { active: false, playing: false, removable: false },
);

const emit = defineEmits<{
  (event: 'play'): void;
  (event: 'enqueue'): void;
  (event: 'favorite'): void;
  (event: 'more', payload: { event: MouseEvent; track: Track }): void;
  (event: 'remove'): void;
}>();

const favorite = computed(() => isFavorite(props.track.id));
</script>

<template>
  <div
    class="track-row"
    :class="{ active, removable }"
    :data-track-id="track.id"
    @dblclick="emit('play')"
  >
    <div class="lead" @click="emit('play')">
      <CoverArt
        :src="track.img_url"
        :seed="track.id"
        :size="38"
        radius="8px"
        :initial="(track.title || '♪').slice(0, 1)"
      />
      <span class="hover-play">
        <Icon :name="active && playing ? 'pause' : 'play'" :size="13" />
      </span>
      <span v-if="active && playing" class="equalizer" aria-label="正在播放">
        <i /><i /><i />
      </span>
    </div>

    <div class="main">
      <div class="title-line">
        <span class="title ellipsis">{{ track.title || '未知曲目' }}</span>
        <span v-if="track.disabled" class="disabled-tag">暂无版权</span>
      </div>
      <div class="sub ellipsis">
        <span>{{ track.artist || '未知歌手' }}</span>
        <span v-if="track.album" class="dot-sep">·</span>
        <span v-if="track.album">{{ track.album }}</span>
      </div>
    </div>

    <SourceBadge :source="track.source" label />

    <div class="actions" @dblclick.stop>
      <button
        class="icon-btn tiny fav"
        :class="{ 'is-active': favorite }"
        :title="favorite ? '取消收藏' : '收藏'"
        @click.stop="emit('favorite')"
      >
        <Icon :name="favorite ? 'heart-filled' : 'heart'" :size="15" />
      </button>
      <button class="icon-btn tiny" title="加入队列" @click.stop="emit('enqueue')">
        <Icon name="plus" :size="15" />
      </button>
      <button
        class="icon-btn tiny more"
        title="更多操作"
        :data-testid="`track-more-${index}`"
        @click.stop="emit('more', { event: $event, track })"
      >
        <Icon name="more" :size="15" />
      </button>
      <button
        v-if="removable"
        class="icon-btn tiny remove"
        title="从歌单移除"
        @click.stop="emit('remove')"
      >
        <Icon name="trash" :size="15" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.track-row {
  position: relative;
  display: grid;
  grid-template-columns: 38px minmax(0, 1fr) 72px 110px;
  align-items: center;
  gap: 12px;
  height: 56px;
  padding: 0 10px 0 8px;
  border-radius: 10px;
  color: var(--text-2);
  transition: background var(--dur) var(--ease);
  user-select: none;
}

.track-row:hover {
  background: var(--hover);
}

.track-row.active {
  background: var(--accent-soft);
}

.lead {
  position: relative;
  width: 38px;
  height: 38px;
  cursor: pointer;
}

.hover-play {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  border-radius: 8px;
  background: rgba(6, 8, 14, 0.55);
  color: #fff;
  opacity: 0;
  transition: opacity var(--dur) var(--ease);
}

.track-row:hover .hover-play {
  opacity: 1;
}

.equalizer {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 3px;
  padding-bottom: 10px;
  border-radius: 8px;
  background: rgba(6, 8, 14, 0.55);
}

.equalizer i {
  width: 3px;
  border-radius: 2px;
  background: var(--accent-2);
  animation: eq 850ms ease-in-out infinite;
}

.equalizer i:nth-child(1) {
  height: 8px;
  animation-delay: -200ms;
}
.equalizer i:nth-child(2) {
  height: 13px;
  animation-delay: -500ms;
}
.equalizer i:nth-child(3) {
  height: 6px;
  animation-delay: -100ms;
}

@keyframes eq {
  0%,
  100% {
    transform: scaleY(0.5);
  }
  50% {
    transform: scaleY(1.35);
  }
}

.main {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.title-line {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.title {
  font-size: 13px;
  color: var(--text);
  font-weight: 500;
}

.track-row.active .title {
  color: var(--accent);
}

.disabled-tag {
  flex: none;
  font-size: 9.5px;
  padding: 1px 5px;
  border-radius: 999px;
  color: var(--text-3);
  border: 1px solid var(--line);
}

.sub {
  font-size: 11px;
  color: var(--text-3);
}

.dot-sep {
  margin: 0 4px;
}

.actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0;
  opacity: 0;
  transition: opacity var(--dur) var(--ease);
}

.track-row:hover .actions,
.track-row.active .actions {
  opacity: 1;
}

.icon-btn.tiny {
  width: 27px;
  height: 27px;
  border-radius: 7px;
}

.fav.is-active {
  color: #fb7185;
}

.remove:hover {
  color: #fca5a5;
}
</style>
