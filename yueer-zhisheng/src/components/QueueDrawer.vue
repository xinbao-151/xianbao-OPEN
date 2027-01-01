<script setup lang="ts">
import { computed } from 'vue';
import Icon from './Icon.vue';
import CoverArt from './CoverArt.vue';
import {
  clearQueue,
  currentTrack,
  playAt,
  playerState,
  removeAt,
} from '@/stores/player';
import { closeDrawer, toast } from '@/stores/ui';

const count = computed(() => playerState.queue.length);

function onClick(index: number): void {
  playAt(index);
  toast(`正在播放：${playerState.queue[index]?.title || ''}`);
}
</script>

<template>
  <aside class="queue-drawer" data-testid="queue-drawer">
    <header class="drawer-head">
      <div>
        <h3>播放队列</h3>
        <span class="muted">{{ count }} 首</span>
      </div>
      <div class="head-actions">
        <button class="icon-btn" :disabled="!count" title="清空队列" @click="clearQueue()">
          <Icon name="trash" :size="16" />
        </button>
        <button class="icon-btn" title="收起" @click="closeDrawer()">
          <Icon name="close" :size="16" />
        </button>
      </div>
    </header>

    <div class="queue-body">
      <button
        v-for="(track, index) in playerState.queue"
        :key="track.id + index"
        class="queue-row"
        :class="{ active: currentTrack?.id === track.id }"
        @click="onClick(index)"
      >
        <span class="idx">
          <Icon v-if="currentTrack?.id === track.id" name="volume" :size="13" />
          <template v-else>{{ String(index + 1).padStart(2, '0') }}</template>
        </span>
        <CoverArt
          :src="track.img_url"
          :seed="track.id"
          :size="34"
          radius="8px"
          :initial="(track.title || '♪').slice(0, 1)"
        />
        <span class="q-meta">
          <span class="q-title ellipsis">{{ track.title }}</span>
          <span class="q-artist ellipsis">{{ track.artist }}</span>
        </span>
        <button class="icon-btn tiny" title="移出队列" @click.stop="removeAt(index)">
          <Icon name="close" :size="13" />
        </button>
      </button>

      <div v-if="!count" class="queue-empty">
        <Icon name="queue" :size="22" />
        <p>队列是空的</p>
        <span>在歌曲上点「加入队列」</span>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.queue-drawer {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: 360px;
  display: flex;
  flex-direction: column;
  background: var(--elev);
  border-left: 1px solid var(--line);
  box-shadow: -18px 0 40px rgba(0, 0, 0, 0.18);
  z-index: 30;
}

.drawer-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 14px 12px 18px;
  border-bottom: 1px solid var(--line);
}

.drawer-head h3 {
  margin: 0 0 2px;
  font-size: 14px;
  font-weight: 650;
}

.drawer-head .muted {
  font-size: 11.5px;
}

.head-actions {
  display: flex;
  gap: 2px;
}

.queue-body {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.queue-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 8px;
  border-radius: 10px;
  text-align: left;
  min-height: 48px;
  transition: background var(--dur) var(--ease);
}

.queue-row:hover {
  background: var(--hover);
}

.queue-row.active {
  background: var(--accent-soft);
}

.idx {
  width: 18px;
  font-size: 10.5px;
  color: var(--text-3);
  font-variant-numeric: tabular-nums;
  text-align: center;
  flex: none;
}

.queue-row.active .idx {
  color: var(--accent);
}

.q-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1;
  min-width: 0;
}

.q-title {
  font-size: 12.5px;
  color: var(--text);
}

.queue-row.active .q-title {
  color: var(--accent);
}

.q-artist {
  font-size: 11px;
  color: var(--text-3);
}

.icon-btn.tiny {
  width: 24px;
  height: 24px;
  border-radius: 7px;
  opacity: 0;
  transition: opacity var(--dur) var(--ease);
}

.queue-row:hover .icon-btn.tiny {
  opacity: 1;
}

.queue-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 60px 20px;
  color: var(--text-3);
  text-align: center;
}

.queue-empty p {
  margin: 4px 0 0;
  font-size: 13px;
  color: var(--text-2);
}

.queue-empty span {
  font-size: 11.5px;
}
</style>
