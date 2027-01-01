<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { Playlist, Track } from '@/types';
import Icon from '@/components/Icon.vue';
import CoverArt from '@/components/CoverArt.vue';
import TrackList from '@/components/TrackList.vue';
import EmptyState from '@/components/EmptyState.vue';
import SourceBadge from '@/components/SourceBadge.vue';
import {
  deletePlaylist,
  isFavoritePlaylist,
  loadMyPlaylists,
  loadPlaylistDetail,
  removeLocalTrack,
  removeTrackFromPlaylist,
  renamePlaylist,
  toggleFavoritePlaylist,
} from '@/stores/library';
import { enqueue, playQueue } from '@/stores/player';
import { goBack, uiState, toast } from '@/stores/ui';
import { formatCount, sourceMeta } from '@/engine/format';
import { clonePlaylistToMine } from '@/engine/media';

const playlist = ref<Playlist | null>(null);
const loading = ref(true);
const editing = ref(false);
const titleDraft = ref('');
const busy = ref(false);

const target = computed(() => uiState.playlist);
const sourceName = computed(() => {
  const prefix = target.value?.id.slice(0, 2) || '';
  const map: Record<string, string> = {
    ne: 'netease',
    qq: 'qq',
    kg: 'kugou',
    kw: 'kuwo',
    bi: 'bilibili',
    mg: 'migu',
    th: 'taihe',
    au: 'audius',
    ia: 'archiveorg',
    xm: 'xiami',
    lm: 'localmusic',
    my: 'myplaylist',
  };
  return map[prefix] || 'online';
});
const meta = computed(() => sourceMeta(sourceName.value));
const isMine = computed(() => target.value?.kind === 'mine');
const isLocal = computed(() => target.value?.kind === 'local' || target.value?.id === 'lmplaylist_reserve');
const canRemove = computed(() => isMine.value || isLocal.value);
const playlistFavorited = computed(() =>
  target.value ? isFavoritePlaylist(target.value.id) : false,
);

function togglePlaylistFavorite(): void {
  const info = playlist.value?.info
    || (target.value
      ? {
          id: target.value.id,
          title: target.value.title,
          cover_img_url: target.value.cover,
          author: undefined,
          count: undefined,
          source_url: undefined,
        }
      : null);
  if (info) toggleFavoritePlaylist(info);
}

async function load(): Promise<void> {
  const current = target.value;
  if (!current) return;
  loading.value = true;
  playlist.value = await loadPlaylistDetail(current.id);
  loading.value = false;
}

watch(
  () => target.value?.id,
  () => {
    editing.value = false;
    void load();
  },
  { immediate: true },
);

function playAll(): void {
  if (!playlist.value?.tracks.length) {
    toast('歌单里还没有歌曲', 'error');
    return;
  }
  playQueue(playlist.value.tracks, 0);
  toast(`开始播放：${playlist.value.info.title}`, 'success');
}

function queueAll(): void {
  const tracks = playlist.value?.tracks || [];
  tracks.forEach((track) => enqueue(track));
  toast(`已加入队列 ${tracks.length} 首`, 'success');
}

async function onRemove(track: Track): Promise<void> {
  const current = target.value;
  if (!current) return;
  if (isLocal.value) {
    removeLocalTrack(track.id);
  } else {
    await removeTrackFromPlaylist(current.id, track);
  }
  await load();
}

function beginRename(): void {
  titleDraft.value = playlist.value?.info.title || '';
  editing.value = true;
}

async function commitRename(): Promise<void> {
  const name = titleDraft.value.trim();
  if (!name || !target.value) {
    editing.value = false;
    return;
  }
  await renamePlaylist(target.value.id, name);
  editing.value = false;
  await load();
}

async function onDelete(): Promise<void> {
  if (!target.value) return;
  if (!window.confirm(`确定删除歌单「${playlist.value?.info.title || ''}」吗？`)) return;
  await deletePlaylist(target.value.id);
  goBack();
}

async function cloneToMine(): Promise<void> {
  if (!target.value || busy.value) return;
  busy.value = true;
  try {
    await clonePlaylistToMine(target.value.id);
    await loadMyPlaylists();
    toast('已克隆到我的歌单', 'success');
  } catch (error) {
    toast(error instanceof Error ? error.message : '克隆失败', 'error');
  } finally {
    busy.value = false;
  }
}

function openSourceUrl(): void {
  const url = playlist.value?.info.source_url;
  if (url) void window.l1?.shell.openExternal(url);
}
</script>

<template>
  <div class="playlist-view">
    <header class="hero">
      <div class="hero-glow" :style="{ background: meta.color }" />
      <CoverArt
        :src="playlist?.info.cover_img_url || target?.cover"
        :seed="target?.id || 'playlist'"
        :size="148"
        radius="18px"
        class="hero-cover"
      />
      <div class="hero-info">
        <p class="eyebrow">PLAYLIST</p>
        <div class="title-line">
          <input
            v-if="editing"
            v-model="titleDraft"
            class="title-input"
            autofocus
            @keydown.enter="commitRename()"
            @keydown.esc="editing = false"
            @blur="commitRename()"
          />
          <h1 v-else class="ellipsis">{{ playlist?.info.title || target?.title || '歌单' }}</h1>
        </div>
        <div class="meta-row">
          <span v-if="isMine" class="badge mine">我的歌单</span>
          <span v-else-if="isLocal" class="badge mine">本地</span>
          <SourceBadge v-else :source="sourceName" label />
          <span class="muted">{{ playlist?.tracks.length ?? 0 }} 首</span>
          <span v-if="playlist?.info.count" class="muted">· {{ formatCount(playlist.info.count) }} 播放</span>
          <span v-if="playlist?.info.author" class="muted ellipsis">· {{ playlist.info.author }}</span>
        </div>
        <div class="actions">
          <button class="btn btn-primary" :disabled="!playlist?.tracks.length" @click="playAll()">
            <Icon name="play" :size="15" />
            播放全部
          </button>
          <button class="btn" :disabled="!playlist?.tracks.length" @click="queueAll()">
            <Icon name="plus" :size="15" />
            加入队列
          </button>
          <button
            v-if="target && target.kind === 'online'"
            class="btn btn-ghost"
            :class="{ 'is-fav': playlistFavorited }"
            :title="playlistFavorited ? '取消收藏歌单' : '收藏歌单'"
            @click="togglePlaylistFavorite()"
          >
            <Icon :name="playlistFavorited ? 'heart-filled' : 'heart'" :size="15" />
            {{ playlistFavorited ? '已收藏' : '收藏' }}
          </button>
          <button
            v-if="target && target.kind === 'online'"
            class="btn btn-ghost"
            :disabled="busy"
            title="克隆到我的歌单"
            @click="cloneToMine()"
          >
            <Icon name="copy" :size="15" />
            克隆
          </button>
          <template v-if="isMine">
            <button class="btn btn-ghost" @click="beginRename()">
              <Icon name="sliders" :size="15" />
              重命名
            </button>
            <button class="btn btn-ghost danger" @click="onDelete()">
              <Icon name="trash" :size="15" />
              删除
            </button>
          </template>
          <button
            v-if="playlist?.info.source_url"
            class="icon-btn"
            title="打开来源页面"
            @click="openSourceUrl()"
          >
            <Icon name="external" :size="16" />
          </button>
        </div>
      </div>
    </header>

    <TrackList
      v-if="loading"
      :tracks="[]"
      loading
    />
    <TrackList
      v-else-if="playlist?.tracks.length"
      :tracks="playlist.tracks"
      :removable="canRemove"
      @remove="onRemove"
    />
    <EmptyState
      v-else
      icon="music"
      title="歌单是空的"
      description="从搜索结果或其他歌单里添加歌曲，或者试试别的歌单。"
    />
  </div>
</template>

<style scoped>
.playlist-view {
  max-width: 1160px;
  margin: 0 auto;
  padding: 26px 34px 44px;
}

.hero {
  position: relative;
  display: flex;
  align-items: flex-end;
  gap: 24px;
  padding: 10px 4px 26px;
  margin-bottom: 14px;
  border-bottom: 1px solid var(--line);
  overflow: hidden;
}

.hero-glow {
  position: absolute;
  width: 380px;
  height: 260px;
  left: -60px;
  top: -60px;
  filter: blur(90px);
  opacity: 0.22;
  pointer-events: none;
}

.hero-cover {
  box-shadow: 0 22px 50px rgba(0, 0, 0, 0.4);
}

.hero-info {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  flex: 1;
}

.eyebrow {
  margin: 0;
  font-size: 10px;
  letter-spacing: 0.18em;
  color: var(--accent);
  font-weight: 600;
}

.title-line {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

h1 {
  margin: 0;
  font-size: 30px;
  letter-spacing: -0.025em;
  font-weight: 700;
  line-height: 1.2;
}

.title-input {
  width: min(520px, 100%);
  height: 44px;
  padding: 0 12px;
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--text);
  background: var(--elev);
  border: 1px solid var(--accent);
  border-radius: 10px;
  outline: none;
}

.meta-row {
  display: flex;
  align-items: center;
  gap: 9px;
  flex-wrap: wrap;
  font-size: 12px;
}

.badge {
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 10.5px;
  border: 1px solid var(--line);
  color: var(--text-2);
}

.badge.mine {
  color: var(--accent);
  border-color: rgba(124, 92, 255, 0.35);
  background: var(--accent-soft);
}

.actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 4px;
}

.btn.danger {
  color: #fca5a5;
}

.btn.is-fav {
  color: #fb7185;
}

.btn.is-fav:hover {
  background: rgba(251, 113, 133, 0.1);
}

.btn.danger:hover {
  background: rgba(248, 113, 113, 0.1);
}
</style>
