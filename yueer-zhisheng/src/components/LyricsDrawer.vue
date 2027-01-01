<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import Icon from './Icon.vue';
import CoverArt from './CoverArt.vue';
import EmptyState from './EmptyState.vue';
import { getLyric } from '@/engine/media';
import { activeLineIndex, parseLyrics, type LyricLine } from '@/engine/lrc';
import { currentTrack, playerState, seek } from '@/stores/player';
import { closeDrawer } from '@/stores/ui';

const lines = ref<LyricLine[]>([]);
const loading = ref(false);
const showTranslation = ref(true);
const listRef = ref<HTMLDivElement | null>(null);
const hasTranslation = computed(() => lines.value.some((line) => line.translation));
const activeIndex = computed(() => activeLineIndex(lines.value, playerState.currentTime));

let requestId = 0;

async function loadLyrics(): Promise<void> {
  const track = currentTrack.value;
  lines.value = [];
  if (!track) return;
  const token = ++requestId;
  loading.value = true;
  try {
    const cached = localStorage.getItem(`ll.lyric.${track.id}`);
    if (cached) {
      const parsed = JSON.parse(cached) as { lyric: string; tlyric?: string };
      if (token === requestId) {
        lines.value = parseLyrics(parsed.lyric || '', parsed.tlyric || '');
      }
    }
    const result = await getLyric(track);
    if (token !== requestId) return;
    lines.value = parseLyrics(result.lyric, result.tlyric);
    if (result.lyric) {
      localStorage.setItem(
        `ll.lyric.${track.id}`,
        JSON.stringify({ lyric: result.lyric, tlyric: result.tlyric || '' }),
      );
    }
  } finally {
    if (token === requestId) loading.value = false;
  }
}

watch(
  () => currentTrack.value?.id,
  () => {
    void loadLyrics();
  },
  { immediate: true },
);

watch(
  () => activeIndex.value,
  async () => {
    await nextTick();
    const node = listRef.value?.querySelector<HTMLElement>('.line.is-active');
    node?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  },
);

function jumpTo(line: LyricLine): void {
  seek(line.time);
}
</script>

<template>
  <aside class="lyrics-drawer" data-testid="lyrics-drawer">
    <header class="drawer-head">
      <div class="head-meta">
        <CoverArt
          :src="currentTrack?.img_url"
          :seed="currentTrack?.id || 'listen-lite'"
          :size="42"
          radius="11px"
        />
        <div class="titles">
          <span class="ellipsis">{{ currentTrack?.title || '未在播放' }}</span>
          <span class="muted ellipsis">{{ currentTrack?.artist || '' }}</span>
        </div>
      </div>
      <div class="head-actions">
        <button
          v-if="hasTranslation"
          class="icon-btn"
          :class="{ 'is-active': showTranslation }"
          title="显示/隐藏翻译"
          @click="showTranslation = !showTranslation"
        >
          <Icon name="lyrics" :size="16" />
        </button>
        <button class="icon-btn" title="收起" @click="closeDrawer()">
          <Icon name="close" :size="16" />
        </button>
      </div>
    </header>

    <div ref="listRef" class="lyrics-body">
      <div v-if="loading && !lines.length" class="loading-lines">
        <div v-for="row in 6" :key="row" class="skeleton" :style="{ width: `${40 + ((row * 11) % 40)}%`, height: '12px' }" />
      </div>

      <template v-else-if="lines.length">
        <button
          v-for="(line, index) in lines"
          :key="`${line.time}-${index}`"
          class="line"
          :class="{ 'is-active': index === activeIndex, 'is-past': index < activeIndex }"
          @click="jumpTo(line)"
        >
          <span class="line-text" :class="{ empty: !line.text }">{{ line.text || '♪' }}</span>
          <span
            v-if="showTranslation && line.translation"
            class="line-translation"
          >{{ line.translation }}</span>
        </button>
      </template>

      <EmptyState
        v-else
        icon="lyrics"
        title="暂无歌词"
        :description="currentTrack ? '这首歌没有提供歌词，或者歌词接口暂时不可用。' : '播放一首歌后，这里会显示滚动歌词。'"
      />
    </div>
  </aside>
</template>

<style scoped>
.lyrics-drawer {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: 380px;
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
  gap: 8px;
  padding: 14px 12px 12px 16px;
  border-bottom: 1px solid var(--line);
}

.head-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.titles {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  font-size: 13px;
  font-weight: 600;
}

.titles .muted {
  font-size: 11px;
  font-weight: 400;
}

.head-actions {
  display: flex;
  gap: 2px;
}

.lyrics-body {
  flex: 1;
  overflow-y: auto;
  padding: 26px 22px 60px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  scroll-behavior: smooth;
}

.loading-lines {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding-top: 16px;
}

.line {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 7px 10px;
  border-radius: 10px;
  text-align: left;
  color: var(--text-3);
  transition: color 220ms var(--ease), background var(--dur) var(--ease), transform 220ms var(--ease);
  opacity: 0.55;
}

.line.is-past {
  opacity: 0.4;
}

.line:hover {
  background: var(--hover);
  opacity: 0.9;
}

.line.is-active {
  color: var(--text);
  opacity: 1;
  background: var(--accent-soft);
}

.line.is-active .line-text {
  font-weight: 700;
  font-size: 16px;
}

.line-text {
  font-size: 14px;
  line-height: 1.5;
  transition: font-size 220ms var(--ease);
}

.line-text.empty {
  opacity: 0.4;
}

.line-translation {
  font-size: 11.5px;
  color: var(--text-3);
  line-height: 1.45;
}
</style>
