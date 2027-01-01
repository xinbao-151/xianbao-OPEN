<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue';
import SearchBox from '@/components/SearchBox.vue';
import SourceSelect from '@/components/SourceSelect.vue';
import TrackList from '@/components/TrackList.vue';
import PlaylistCard from '@/components/PlaylistCard.vue';
import SkeletonList from '@/components/SkeletonList.vue';
import EmptyState from '@/components/EmptyState.vue';
import Icon from '@/components/Icon.vue';
import { SEARCH_SOURCES, sourceFromId, sourceMeta } from '@/engine/format';
import {
  applyRecent,
  clearRecent,
  loadMore,
  playlistResults,
  runSearch,
  searchState,
  setKeyword,
  setSource,
  setType,
  trackResults,
} from '@/stores/search';
import { openPlaylist } from '@/stores/ui';

const searchBox = ref<InstanceType<typeof SearchBox> | null>(null);
const sourcesForSearch = computed(() => [sourceMeta('allmusic'), ...SEARCH_SOURCES]);
const showResults = computed(() => searchState.searched || searchState.loading);
const sourceLabel = computed(() => sourceMeta(searchState.source).label);
const resultCount = computed(() => searchState.items.length);

onMounted(async () => {
  await nextTick();
  searchBox.value?.focus();
});

function submit(): void {
  if (!searchState.keyword.trim()) {
    searchBox.value?.focus();
    return;
  }
  void runSearch(true);
}

function onKeywordChange(value: string): void {
  setKeyword(value);
  if (!value) {
    searchState.items = [];
    searchState.searched = false;
    searchState.error = '';
  }
}

function pickRecent(keyword: string): void {
  setType('0');
  applyRecent(keyword);
}

function openResultPlaylist(id: string, title: string, cover?: string): void {
  openPlaylist({ id, title, cover, kind: 'online' });
}
</script>

<template>
  <div class="home" :class="{ 'has-results': showResults }">
    <section v-if="!showResults" class="hero">
      <h1>听你想听</h1>

      <div class="search-line">
        <SourceSelect
          :model-value="searchState.source"
          :sources="sourcesForSearch"
          @update:model-value="setSource"
        />
        <SearchBox
          ref="searchBox"
          :model-value="searchState.keyword"
          autofocus
          placeholder="搜索歌曲、歌手或专辑"
          @update:model-value="onKeywordChange"
          @submit="submit"
          @clear="onKeywordChange('')"
        />
      </div>

      <div v-if="searchState.recent.length" class="recent">
        <span class="recent-label">最近</span>
        <button
          v-for="item in searchState.recent.slice(0, 6)"
          :key="item"
          class="chip"
          @click="pickRecent(item)"
        >
          {{ item }}
        </button>
        <button class="clear" title="清空搜索历史" @click="clearRecent()">
          <Icon name="close" :size="12" />
        </button>
      </div>

      <p class="hero-hint">{{ SEARCH_SOURCES.length }} 个音源 · 自动换源 · 支持歌词</p>
    </section>

    <section v-else class="results">
      <div class="results-head">
        <div class="search-line">
          <SourceSelect
            :model-value="searchState.source"
            :sources="sourcesForSearch"
            size="sm"
            @update:model-value="setSource"
          />
          <SearchBox
            :model-value="searchState.keyword"
            compact
            placeholder="搜索歌曲、歌手或专辑"
            @update:model-value="onKeywordChange"
            @submit="submit"
            @clear="onKeywordChange('')"
          />
        </div>
        <div class="tabs">
          <button
            class="tab"
            :class="{ 'is-active': searchState.type === '0' }"
            data-testid="tab-songs"
            @click="setType('0')"
          >
            单曲
          </button>
          <button
            class="tab"
            :class="{ 'is-active': searchState.type === '1' }"
            data-testid="tab-playlists"
            @click="setType('1')"
          >
            歌单
          </button>
        </div>
      </div>

      <p class="meta">{{ sourceLabel }} · {{ resultCount }} 个结果</p>

      <p v-if="searchState.error && !searchState.loading" class="error-note">
        <Icon name="info" :size="14" />
        {{ searchState.error }}
      </p>

      <SkeletonList v-if="searchState.loading" :rows="9" />

      <template v-else-if="searchState.type === '0'">
        <TrackList
          v-if="trackResults.length"
          :tracks="trackResults"
          empty-text="没有找到相关歌曲"
        />
        <div v-if="trackResults.length" class="load-more">
          <button
            v-if="searchState.source !== 'allmusic'"
            class="btn"
            :disabled="searchState.loadingMore"
            @click="loadMore()"
          >
            <Icon v-if="searchState.loadingMore" name="loader" :size="14" class="spin" />
            {{ searchState.loadingMore ? '加载中' : '加载更多' }}
          </button>
          <span v-else class="muted">已汇总各音源首屏结果</span>
        </div>
        <EmptyState
          v-else-if="!searchState.error"
          icon="search"
          title="没有找到相关歌曲"
          description="换个关键词，或者切换到别的音源再试试。"
        />
      </template>

      <template v-else>
        <div v-if="playlistResults.length" class="playlist-grid">
          <PlaylistCard
            v-for="item in playlistResults"
            :key="item.id"
            :playlist="{
              id: item.id,
              title: item.title,
              cover_img_url: item.img_url || item.cover_img_url,
              author: item.author,
              count: item.count,
              source: sourceFromId(item.id) || searchState.source,
            }"
            @open="openResultPlaylist(item.id, item.title, item.img_url || item.cover_img_url)"
          />
        </div>
        <EmptyState
          v-else-if="!searchState.error"
          icon="folder"
          title="没有找到相关歌单"
          description="试试其他关键词，或切换音源。"
        />
        <div v-if="playlistResults.length && searchState.source !== 'allmusic'" class="load-more">
          <button class="btn" :disabled="searchState.loadingMore" @click="loadMore()">
            {{ searchState.loadingMore ? '加载中' : '加载更多' }}
          </button>
        </div>
      </template>
    </section>
  </div>
</template>

<style scoped>
.home {
  max-width: 1040px;
  margin: 0 auto;
  padding: 0 30px 36px;
}

.hero {
  min-height: calc(100vh - var(--titlebar-h) - var(--player-h) - 90px);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 30px 0;
}

h1 {
  margin: 0 0 22px;
  font-size: 34px;
  line-height: 1.2;
  letter-spacing: -0.03em;
  font-weight: 700;
}

.search-line {
  display: flex;
  align-items: center;
  gap: 10px;
  width: min(640px, 100%);
}

.search-line :deep(.search-box) {
  flex: 1;
  min-width: 0;
}

.recent {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: center;
  gap: 7px;
  margin-top: 16px;
  max-width: 640px;
}

.recent-label {
  font-size: 11.5px;
  color: var(--text-3);
  margin-right: 2px;
}

.clear {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  color: var(--text-3);
}

.clear:hover {
  background: var(--hover);
  color: var(--text);
}

.hero-hint {
  margin: 30px 0 0;
  font-size: 11px;
  letter-spacing: 0.02em;
  color: var(--text-3);
}

.results {
  padding-top: 24px;
}

.results-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--line);
}

.results-head .search-line {
  flex: 1;
  max-width: 620px;
  width: auto;
}

.tabs {
  display: flex;
  gap: 2px;
  padding: 3px;
  border-radius: 999px;
  background: var(--elev);
  border: 1px solid var(--line);
}

.tab {
  height: 26px;
  padding: 0 14px;
  border-radius: 999px;
  font-size: 12px;
  color: var(--text-3);
  transition: all var(--dur) var(--ease);
}

.tab:hover {
  color: var(--text);
}

.tab.is-active {
  color: var(--text);
  background: var(--hover);
}

.meta {
  margin: 10px 2px 12px;
  font-size: 11.5px;
  color: var(--text-3);
}

.error-note {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 10px 2px;
  font-size: 12.5px;
  color: #fca5a5;
}

.playlist-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 20px 14px;
  padding-top: 4px;
}

.load-more {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 20px 0 4px;
  font-size: 12px;
}
</style>
