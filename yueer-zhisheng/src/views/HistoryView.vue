<script setup lang="ts">
import { computed } from 'vue';
import type { Track } from '@/types';
import Icon from '@/components/Icon.vue';
import TrackList from '@/components/TrackList.vue';
import EmptyState from '@/components/EmptyState.vue';
import { clearHistory, historyState, historyTracks, removeHistory } from '@/stores/history';
import { playQueue } from '@/stores/player';
import { toast } from '@/stores/ui';

const count = computed(() => historyState.entries.length);

function playAll(): void {
  if (!historyTracks.value.length) {
    toast('还没有播放记录', 'error');
    return;
  }
  playQueue(historyTracks.value, 0);
  toast(`开始播放最近 ${historyTracks.value.length} 首`, 'success');
}

function onClear(): void {
  if (!count.value) return;
  if (!window.confirm('确定清空全部播放历史吗？')) return;
  clearHistory();
  toast('已清空播放历史');
}

function onRemove(track: Track): void {
  removeHistory(track.id);
}
</script>

<template>
  <div class="history" data-testid="history-view">
    <header class="page-head">
      <div>
        <h1>历史播放</h1>
        <p class="sub">{{ count }} 条记录 · 点击任意一首会从该首开始连续播放</p>
      </div>
      <div class="head-actions">
        <button class="btn btn-primary" :disabled="!count" @click="playAll()">
          <Icon name="play" :size="15" />
          播放全部
        </button>
        <button class="btn btn-ghost" :disabled="!count" @click="onClear()">
          <Icon name="trash" :size="15" />
          清空
        </button>
      </div>
    </header>

    <TrackList
      v-if="count"
      :tracks="historyTracks"
      removable
      empty-text="还没有播放记录"
      @remove="onRemove"
    />

    <EmptyState
      v-else
      icon="clock"
      title="还没有播放记录"
      description="播放过的歌曲会自动出现在这里，点一下就能从历史里接着听。"
    >
      <template #action>
        <button class="btn btn-primary" @click="playAll" disabled>
          <Icon name="play" :size="15" />
          播放全部
        </button>
      </template>
    </EmptyState>
  </div>
</template>

<style scoped>
.history {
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
  margin-bottom: 18px;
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
</style>
