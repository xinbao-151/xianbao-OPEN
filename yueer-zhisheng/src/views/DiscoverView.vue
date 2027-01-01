<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import Icon from '@/components/Icon.vue';
import SourceSelect from '@/components/SourceSelect.vue';
import PlaylistCard from '@/components/PlaylistCard.vue';
import EmptyState from '@/components/EmptyState.vue';
import {
  getDiscoverPlaylists,
  getPlaylistFilterOptions,
  type DiscoverPlaylist,
} from '@/engine/media';
import { DISCOVER_SOURCES, sourceMeta } from '@/engine/format';
import { settingsState } from '@/stores/settings';
import { openPlaylist, toast } from '@/stores/ui';

const initialSource = DISCOVER_SOURCES.some((entry) => entry.id === settingsState.defaultSource)
  ? settingsState.defaultSource
  : 'netease';

const source = ref<string>(initialSource);
const cards = ref<DiscoverPlaylist[]>([]);
const filterOptions = ref<{ id: string; name: string }[]>([]);
const activeFilter = ref('');
const showAllFilters = ref(false);
const loading = ref(false);
const loadingMore = ref(false);
const error = ref('');

const sourceLabel = computed(() => sourceMeta(source.value).label);
const visibleFilters = computed(() =>
  showAllFilters.value ? filterOptions.value : filterOptions.value.slice(0, 8),
);

async function loadFilters(): Promise<void> {
  const result = await getPlaylistFilterOptions(source.value);
  const seen = new Set<string>();
  filterOptions.value = [...result.recommend, ...result.all]
    .filter((filter) => {
      if (!filter.name || filter.name === '全部' || seen.has(filter.name)) return false;
      seen.add(filter.name);
      return true;
    })
    .slice(0, 20);
}

async function load(reset = true): Promise<void> {
  if (reset) {
    loading.value = true;
    cards.value = [];
    error.value = '';
  } else {
    loadingMore.value = true;
  }
  try {
    const items = await getDiscoverPlaylists(
      source.value,
      reset ? 0 : cards.value.length,
      activeFilter.value,
    );
    const seen = new Set(cards.value.map((card) => card.id));
    cards.value = reset ? items : [...cards.value, ...items.filter((card) => !seen.has(card.id))];
    if (!items.length && reset) {
      error.value = `${sourceLabel.value} 暂时没有返回歌单`;
    }
  } catch (err) {
    error.value = err instanceof Error ? err.message : '加载推荐歌单失败';
    if (!reset) toast(error.value, 'error');
  } finally {
    loading.value = false;
    loadingMore.value = false;
  }
}

function changeSource(next: string): void {
  if (next === source.value) return;
  source.value = next;
  activeFilter.value = '';
  showAllFilters.value = false;
  void loadFilters();
  void load(true);
}

function pickFilter(id: string): void {
  activeFilter.value = activeFilter.value === id ? '' : id;
  void load(true);
}

function open(card: DiscoverPlaylist): void {
  openPlaylist({ id: card.id, title: card.title, cover: card.cover_img_url, kind: 'online' });
}

onMounted(() => {
  void loadFilters();
  void load(true);
});

watch(
  () => settingsState.defaultSource,
  (value) => {
    if (
      value !== source.value
      && DISCOVER_SOURCES.some((entry) => entry.id === value)
    ) {
      changeSource(value);
    }
  },
);
</script>

<template>
  <div class="discover" data-testid="discover-view">
    <header class="page-head">
      <div>
        <h1>发现</h1>
        <p class="sub">热门歌单与排行榜</p>
      </div>
      <SourceSelect :model-value="source" :sources="DISCOVER_SOURCES" @update:model-value="changeSource" />
    </header>

    <div v-if="filterOptions.length" class="filter-row">
      <button class="chip" :class="{ 'is-active': activeFilter === '' }" @click="pickFilter('')">
        全部
      </button>
      <button
        v-for="filter in visibleFilters"
        :key="filter.id"
        class="chip"
        :class="{ 'is-active': activeFilter === filter.id }"
        @click="pickFilter(filter.id)"
      >
        {{ filter.name }}
      </button>
      <button
        v-if="filterOptions.length > 8"
        class="chip more"
        @click="showAllFilters = !showAllFilters"
      >
        {{ showAllFilters ? '收起' : '更多' }}
      </button>
    </div>

    <p v-if="error" class="error-note">
      <Icon name="info" :size="14" />
      {{ error }}
    </p>

    <div v-if="loading" class="grid">
      <div v-for="row in 12" :key="row" class="card-skeleton">
        <div class="skeleton cover-skeleton" />
        <div class="skeleton" style="width: 72%; height: 11px" />
        <div class="skeleton" style="width: 44%; height: 10px" />
      </div>
    </div>

    <div v-else-if="cards.length" class="grid">
      <PlaylistCard v-for="card in cards" :key="card.id" :playlist="card" @open="open(card)" />
    </div>

    <EmptyState
      v-else-if="!error"
      icon="compass"
      title="这里还没有内容"
      description="换一个音源或分类再试试。"
    />

    <div v-if="cards.length" class="load-more">
      <button class="btn" :disabled="loadingMore" @click="load(false)">
        <Icon v-if="loadingMore" name="loader" :size="14" class="spin" />
        {{ loadingMore ? '加载中' : '加载更多' }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.discover {
  max-width: 1100px;
  margin: 0 auto;
  padding: 24px 30px 40px;
}

.page-head {
  display: flex;
  align-items: center;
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

.filter-row {
  display: flex;
  gap: 7px;
  flex-wrap: wrap;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--line);
  margin-bottom: 18px;
}

.chip.more {
  color: var(--accent);
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 20px 14px;
}

.card-skeleton {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.cover-skeleton {
  width: 100%;
  aspect-ratio: 1 / 1;
  border-radius: 14px;
}

.error-note {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 2px 0 14px;
  font-size: 12.5px;
  color: #fca5a5;
}

.load-more {
  display: flex;
  justify-content: center;
  padding: 24px 0 4px;
}
</style>
