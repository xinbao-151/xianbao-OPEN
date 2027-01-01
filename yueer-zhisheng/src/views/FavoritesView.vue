<script setup lang="ts">
import { computed, ref } from 'vue';
import type { PlaylistInfo, Track } from '@/types';
import Icon from '@/components/Icon.vue';
import CoverArt from '@/components/CoverArt.vue';
import TrackList from '@/components/TrackList.vue';
import EmptyState from '@/components/EmptyState.vue';
import SourceBadge from '@/components/SourceBadge.vue';
import {
  clearFavoriteTracks,
  libraryState,
  removeFavoritePlaylist,
  toggleFavorite,
} from '@/stores/library';
import { playQueue } from '@/stores/player';
import { openPlaylist, toast } from '@/stores/ui';
import { formatCount, sourceFromId } from '@/engine/format';

const tab = ref<'tracks' | 'playlists'>('tracks');
const tracks = computed(() => libraryState.favorites);
const playlists = computed(() => libraryState.favoritePlaylists);

function playAll(): void {
  if (!tracks.value.length) {
    toast('还没有收藏歌曲', 'error');
    return;
  }
  playQueue(tracks.value, 0);
  toast(`开始播放收藏的 ${tracks.value.length} 首歌曲`, 'success');
}

function clearTracks(): void {
  if (!tracks.value.length) return;
  if (!window.confirm('确定清空收藏的歌曲吗？')) return;
  clearFavoriteTracks();
}

function removeTrack(track: Track): void {
  toggleFavorite(track);
}

function open(playlist: PlaylistInfo): void {
  openPlaylist({
    id: playlist.id,
    title: playlist.title,
    cover: playlist.cover_img_url || playlist.img_url,
    kind: 'online',
    info: playlist,
  });
}

function removePlaylist(playlist: PlaylistInfo): void {
  removeFavoritePlaylist(playlist.id);
  toast('已取消收藏歌单');
}
</script>

<template>
  <div class="favorites" data-testid="favorites-view">
    <header class="page-head">
      <div>
        <h1>我的收藏</h1>
        <p class="sub">收藏的歌曲与歌单，随时回来听</p>
      </div>
      <div class="head-actions">
        <button v-if="tab === 'tracks'" class="btn btn-primary" :disabled="!tracks.length" @click="playAll()">
          <Icon name="play" :size="15" />
          播放全部
        </button>
        <button v-if="tab === 'tracks'" class="btn btn-ghost" :disabled="!tracks.length" @click="clearTracks()">
          <Icon name="trash" :size="15" />
          清空
        </button>
      </div>
    </header>

    <div class="tabs">
      <button class="tab" :class="{ 'is-active': tab === 'tracks' }" @click="tab = 'tracks'">
        歌曲
        <span class="count">{{ tracks.length }}</span>
      </button>
      <button class="tab" :class="{ 'is-active': tab === 'playlists' }" @click="tab = 'playlists'">
        歌单
        <span class="count">{{ playlists.length }}</span>
      </button>
    </div>

    <template v-if="tab === 'tracks'">
      <TrackList
        v-if="tracks.length"
        :tracks="tracks"
        removable
        empty-text="还没有收藏歌曲"
        @remove="removeTrack"
      />
      <EmptyState
        v-else
        icon="heart"
        title="还没有收藏歌曲"
        description="在歌曲右侧点个心，就会收藏到这里。"
      />
    </template>

    <template v-else>
      <div v-if="playlists.length" class="playlist-list">
        <div v-for="playlist in playlists" :key="playlist.id" class="playlist-row">
          <button class="cover-btn" @click="open(playlist)">
            <CoverArt
              :src="playlist.cover_img_url || playlist.img_url"
              :seed="playlist.id"
              :size="40"
              radius="9px"
            />
          </button>
          <button class="row-main" @click="open(playlist)">
            <span class="row-title ellipsis">{{ playlist.title }}</span>
            <span class="row-sub ellipsis">
              <SourceBadge v-if="sourceFromId(playlist.id)" :source="sourceFromId(playlist.id)" />
              {{ playlist.author || '未知作者' }}
              <template v-if="playlist.count">· {{ formatCount(playlist.count) }}</template>
            </span>
          </button>
          <button class="icon-btn tiny" title="取消收藏" @click="removePlaylist(playlist)">
            <Icon name="trash" :size="14" />
          </button>
        </div>
      </div>
      <EmptyState
        v-else
        icon="folder"
        title="还没有收藏歌单"
        description="打开任意在线歌单，点一下「收藏」就会出现在这里。"
      />
    </template>
  </div>
</template>

<style scoped>
.favorites {
  max-width: 1100px;
  margin: 0 auto;
  padding: 24px 30px 40px;
}

.page-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 18px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}

h1 {
  margin: 0 0 4px;
  font-size: 23px;
  letter-spacing: -0.02em;
  font-weight: 700;
}

.sub {
  margin: 0;
  font-size: 12px;
  color: var(--text-3);
}

.head-actions {
  display: flex;
  gap: 8px;
}

.tabs {
  display: flex;
  gap: 3px;
  padding: 3px;
  border-radius: 10px;
  border: 1px solid var(--line);
  background: var(--elev);
  width: fit-content;
  margin-bottom: 14px;
}

.tab {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  padding: 0 14px;
  border-radius: 8px;
  font-size: 12px;
  color: var(--text-3);
}

.tab:hover {
  color: var(--text);
}

.tab.is-active {
  color: var(--text);
  background: var(--hover);
  box-shadow: inset 0 0 0 1px var(--line);
}

.count {
  font-size: 10.5px;
  font-variant-numeric: tabular-nums;
}

.playlist-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.playlist-row {
  display: flex;
  align-items: center;
  gap: 12px;
  height: 58px;
  padding: 0 10px 0 8px;
  border-radius: 10px;
  transition: background var(--dur) var(--ease);
}

.playlist-row:hover {
  background: var(--hover);
}

.cover-btn {
  flex: none;
  border-radius: 9px;
  overflow: hidden;
}

.row-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  text-align: left;
}

.row-title {
  font-size: 13px;
  color: var(--text);
}

.row-sub {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--text-3);
}

.icon-btn.tiny {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  opacity: 0;
  transition: opacity var(--dur) var(--ease);
}

.playlist-row:hover .icon-btn.tiny {
  opacity: 1;
}
</style>
