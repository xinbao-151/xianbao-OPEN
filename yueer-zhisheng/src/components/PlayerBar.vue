<script setup lang="ts">
import { computed } from 'vue';
import Icon from './Icon.vue';
import CoverArt from './CoverArt.vue';
import Slider from './Slider.vue';
import { formatTime } from '@/engine/format';
import {
  currentTrack,
  cycleMode,
  next,
  playerState,
  prev,
  progress,
  bufferedRatio,
  seek,
  setVolume,
  toggle,
  toggleMute,
} from '@/stores/player';
import { isFavorite, toggleFavorite } from '@/stores/library';
import { downloadTrack } from '@/stores/downloads';
import { setDrawer, uiState } from '@/stores/ui';

const modeIcon = computed(() => {
  if (playerState.mode === 'single') return 'repeat-one';
  if (playerState.mode === 'shuffle') return 'shuffle';
  return 'repeat';
});

const modeLabel = computed(() => {
  if (playerState.mode === 'single') return '单曲循环';
  if (playerState.mode === 'shuffle') return '随机播放';
  return '列表循环';
});

const favorite = computed(() => (currentTrack.value ? isFavorite(currentTrack.value.id) : false));

function onSeek(ratio: number): void {
  if (!playerState.duration) return;
  seek(ratio * playerState.duration);
}

function onVolume(ratio: number): void {
  setVolume(ratio);
}

function formatProgress(ratio: number): string {
  return formatTime(ratio * playerState.duration);
}

function formatVolume(ratio: number): string {
  return `${Math.round(ratio * 100)}%`;
}

function openLyrics(): void {
  setDrawer('lyrics');
}
</script>

<template>
  <footer class="player-bar">
    <div class="now">
      <button class="cover-btn" :disabled="!currentTrack" @click="openLyrics()">
        <CoverArt
          :src="currentTrack?.img_url"
          :seed="currentTrack?.id || 'listen-lite'"
          :size="46"
          radius="12px"
          :initial="(currentTrack?.title || '♪').slice(0, 1)"
        />
      </button>
      <div class="now-meta">
        <button class="now-title ellipsis" :disabled="!currentTrack" @click="openLyrics()">
          {{ currentTrack?.title || '未在播放' }}
        </button>
        <span class="now-sub ellipsis">{{ currentTrack?.artist || '选择一首歌开始' }}</span>
      </div>
      <button
        class="icon-btn fav-btn"
        :class="{ 'is-active': favorite }"
        :disabled="!currentTrack"
        :title="favorite ? '取消收藏' : '收藏'"
        @click="currentTrack && toggleFavorite(currentTrack)"
      >
        <Icon :name="favorite ? 'heart-filled' : 'heart'" :size="17" />
      </button>
    </div>

    <div class="center">
      <div class="controls">
        <button class="icon-btn mode" :title="modeLabel" @click="cycleMode()">
          <Icon :name="modeIcon" :size="16" />
        </button>
        <button class="icon-btn" :disabled="!currentTrack" title="上一首" @click="prev()">
          <Icon name="prev" :size="18" />
        </button>
        <button
          class="play-main"
          :disabled="!currentTrack && !playerState.queue.length"
          data-testid="play-toggle"
          :title="playerState.playing ? '暂停' : '播放'"
          @click="toggle()"
        >
          <Icon
            v-if="playerState.loading"
            name="loader"
            :size="20"
            class="spin"
          />
          <Icon v-else :name="playerState.playing ? 'pause' : 'play'" :size="20" />
        </button>
        <button
          class="icon-btn"
          :disabled="!currentTrack"
          title="下一首"
          data-testid="next-track"
          @click="next()"
        >
          <Icon name="next" :size="18" />
        </button>
        <button
          class="icon-btn"
          :class="{ 'is-active': uiState.drawer === 'queue' }"
          title="播放队列"
          data-testid="toggle-queue"
          @click="setDrawer('queue')"
        >
          <Icon name="queue" :size="17" />
        </button>
      </div>

      <div class="timeline">
        <span class="time">{{ formatTime(playerState.currentTime) }}</span>
        <Slider
          :model-value="progress"
          :buffered="bufferedRatio"
          :disabled="!currentTrack || !playerState.duration"
          aria-label="播放进度"
          :format-value="formatProgress"
          @update:model-value="onSeek"
        />
        <span class="time">{{ formatTime(playerState.duration) }}</span>
      </div>
    </div>

    <div class="right">
      <button
        class="icon-btn"
        :disabled="!currentTrack"
        title="下载到本地"
        data-testid="download-track"
        @click="currentTrack && downloadTrack(currentTrack)"
      >
        <Icon name="download" :size="17" />
      </button>
      <button
        class="icon-btn"
        :class="{ 'is-active': uiState.drawer === 'lyrics' }"
        title="歌词"
        data-testid="toggle-lyrics"
        @click="setDrawer('lyrics')"
      >
        <Icon name="lyrics" :size="17" />
      </button>
      <button
        class="icon-btn"
        :class="{ 'is-active': uiState.drawer === 'queue' }"
        title="播放队列"
        data-testid="toggle-queue"
        @click="setDrawer('queue')"
      >
        <Icon name="queue" :size="17" />
      </button>
      <div class="volume">
        <button class="icon-btn" :title="playerState.muted ? '取消静音' : '静音'" @click="toggleMute()">
          <Icon
            :name="playerState.muted || playerState.volume === 0 ? 'volume-mute' : 'volume'"
            :size="17"
          />
        </button>
        <Slider
          class="volume-slider"
          :model-value="playerState.muted ? 0 : playerState.volume"
          aria-label="音量"
          :format-value="formatVolume"
          @update:model-value="onVolume"
        />
      </div>
    </div>
  </footer>
</template>

<style scoped>
.player-bar {
  height: var(--player-h);
  flex: none;
  display: grid;
  grid-template-columns: minmax(210px, 1fr) minmax(340px, 1.3fr) minmax(190px, 1fr);
  align-items: center;
  gap: 16px;
  padding: 0 20px;
  border-top: 1px solid var(--line);
  background: var(--glass);
  backdrop-filter: blur(22px);
  position: relative;
  z-index: 40;
}

.now {
  display: flex;
  align-items: center;
  gap: 11px;
  min-width: 0;
}

.cover-btn {
  border-radius: 12px;
  overflow: hidden;
}

.now-meta {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.now-title {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--text);
  text-align: left;
  max-width: 100%;
}

.now-title:disabled {
  color: var(--text-2);
}

.now-title:hover:not(:disabled) {
  color: var(--accent);
}

.now-sub {
  font-size: 11.5px;
  color: var(--text-3);
}

.fav-btn {
  margin-left: 2px;
}

.fav-btn.is-active {
  color: #fb7185;
}

.center {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  min-width: 0;
}

.controls {
  display: flex;
  align-items: center;
  gap: 10px;
}

.controls .mode {
  color: var(--text-3);
}

.play-main {
  width: 40px;
  height: 40px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  color: #fff;
  background: var(--accent-gradient);
  box-shadow: 0 8px 22px rgba(124, 92, 255, 0.4);
  transition: transform var(--dur) var(--ease), filter var(--dur) var(--ease);
}

.play-main:hover:not(:disabled) {
  filter: brightness(1.1);
  transform: scale(1.04);
}

.play-main:active:not(:disabled) {
  transform: scale(0.95);
}

.play-main:disabled {
  opacity: 0.45;
  cursor: default;
}

.timeline {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  max-width: 620px;
}

.time {
  font-size: 10.5px;
  color: var(--text-3);
  font-variant-numeric: tabular-nums;
  width: 34px;
  text-align: center;
  flex: none;
}

.right {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  min-width: 0;
}

.volume {
  display: flex;
  align-items: center;
  gap: 2px;
  width: 104px;
}

.volume-slider {
  max-width: 78px;
}
</style>
