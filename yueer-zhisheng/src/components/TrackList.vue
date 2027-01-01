<script setup lang="ts">
import { ref } from 'vue';
import type { Track } from '@/types';
import TrackRow from './TrackRow.vue';
import ContextMenu, { type MenuItem } from './ContextMenu.vue';
import SkeletonList from './SkeletonList.vue';
import EmptyState from './EmptyState.vue';
import {
  currentTrack,
  enqueue,
  playNext,
  playQueue,
  playerState,
  toggle as togglePlay,
} from '@/stores/player';
import { isFavorite, toggleFavorite } from '@/stores/library';
import { downloadTrack } from '@/stores/downloads';
import { openAddToPlaylist, toast } from '@/stores/ui';

const props = withDefaults(
  defineProps<{
    tracks: Track[];
    showCover?: boolean;
    removable?: boolean;
    loading?: boolean;
    emptyText?: string;
    emptyIcon?: string;
  }>(),
  {
    showCover: true,
    removable: false,
    loading: false,
    emptyText: '这里还没有歌曲',
    emptyIcon: 'music',
  },
);

const emit = defineEmits<{ (event: 'remove', track: Track): void }>();

const menu = ref<{ x: number; y: number; track: Track } | null>(null);

function onPlay(index: number): void {
  playQueue(props.tracks, index);
}

function onFavorite(track: Track): void {
  toggleFavorite(track);
}

function onEnqueue(track: Track): void {
  enqueue(track);
}

function onMore(payload: { event: MouseEvent; track: Track }): void {
  const rect = (payload.event.currentTarget as HTMLElement | null)?.getBoundingClientRect();
  const x = rect ? rect.right - 8 : payload.event.clientX;
  const y = rect ? rect.bottom + 6 : payload.event.clientY;
  menu.value = { x, y, track: payload.track };
}

function buildMenu(track: Track): MenuItem[] {
  return [
    { id: 'play', label: '立即播放', icon: 'play' },
    { id: 'next', label: '下一首播放', icon: 'arrow-right' },
    { id: 'queue', label: '加入播放队列', icon: 'plus' },
    { id: 'sep1', label: '', divider: true },
    {
      id: 'fav',
      label: isFavorite(track.id) ? '取消收藏' : '收藏',
      icon: isFavorite(track.id) ? 'heart-filled' : 'heart',
    },
    { id: 'add', label: '添加到歌单', icon: 'folder-plus' },
    { id: 'download', label: '下载到本地', icon: 'download' },
    { id: 'sep2', label: '', divider: true },
    { id: 'copy', label: '复制歌曲链接', icon: 'copy' },
    {
      id: 'open',
      label: '打开来源页面',
      icon: 'external',
      disabled: !track.source_url || !/^https?:/i.test(track.source_url),
    },
    ...(props.removable
      ? ([{ id: 'sep3', label: '', divider: true }, { id: 'remove', label: '从歌单移除', icon: 'trash', danger: true }] as MenuItem[])
      : []),
  ];
}

function onMenuSelect(id: string): void {
  const target = menu.value?.track;
  menu.value = null;
  if (!target) return;
  switch (id) {
    case 'play':
      playQueue(props.tracks, props.tracks.findIndex((track) => track.id === target.id));
      break;
    case 'next':
      playNext(target);
      break;
    case 'queue':
      onEnqueue(target);
      break;
    case 'fav':
      toggleFavorite(target);
      break;
    case 'add':
      openAddToPlaylist(target);
      break;
    case 'download':
      void downloadTrack(target);
      break;
    case 'copy':
      navigator.clipboard
        .writeText(target.source_url || target.id)
        .then(() => toast('已复制链接', 'success'))
        .catch(() => toast('复制失败', 'error'));
      break;
    case 'open':
      void window.l1?.shell.openExternal(target.source_url);
      break;
    case 'remove':
      emit('remove', target);
      break;
    default:
      break;
  }
}

function isActive(track: Track): boolean {
  return currentTrack.value?.id === track.id;
}
</script>

<template>
  <div class="track-list">
    <SkeletonList v-if="loading" :rows="8" />

    <TransitionGroup v-else-if="tracks.length" name="row" tag="div" class="rows">
      <TrackRow
        v-for="(track, index) in tracks"
        :key="track.id"
        :track="track"
        :index="index"
        :active="isActive(track)"
        :playing="playerState.playing"
        :show-cover="showCover"
        :removable="removable"
        @play="isActive(track) ? togglePlay() : onPlay(index)"
        @enqueue="onEnqueue(track)"
        @favorite="onFavorite(track)"
        @more="onMore"
        @remove="emit('remove', track)"
      />
    </TransitionGroup>

    <EmptyState v-else :icon="emptyIcon" :title="emptyText" description="试着换个关键词，或从别的音源导入。" />

    <ContextMenu
      v-if="menu"
      :x="menu.x"
      :y="menu.y"
      :items="buildMenu(menu.track)"
      @select="onMenuSelect"
      @close="menu = null"
    />
  </div>
</template>

<style scoped>
.track-list {
  display: flex;
  flex-direction: column;
}

.rows {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.row-enter-active,
.row-leave-active {
  transition: opacity 180ms var(--ease), transform 180ms var(--ease);
}

.row-enter-from,
.row-leave-to {
  opacity: 0;
  transform: translateY(4px);
}
</style>
