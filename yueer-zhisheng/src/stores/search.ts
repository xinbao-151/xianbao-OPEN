import { computed, reactive } from 'vue';
import type { PlaylistInfo, Track } from '@/types';
import { search as engineSearch } from '@/engine/media';
import { uiState, toast } from './ui';

const RECENT_KEY = 'll.recent';

interface SearchState {
  keyword: string;
  source: string;
  type: '0' | '1';
  page: number;
  loading: boolean;
  loadingMore: boolean;
  items: Array<Track | PlaylistInfo>;
  total: number;
  error: string;
  recent: string[];
  searched: boolean;
}

function readRecent(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export const searchState = reactive<SearchState>({
  keyword: '',
  source: 'allmusic',
  type: '0',
  page: 1,
  loading: false,
  loadingMore: false,
  items: [],
  total: 0,
  error: '',
  recent: readRecent(),
  searched: false,
});

export const trackResults = computed<Track[]>(() =>
  searchState.type === '0' ? (searchState.items as Track[]) : [],
);

export const playlistResults = computed<PlaylistInfo[]>(() =>
  searchState.type === '1' ? (searchState.items as PlaylistInfo[]) : [],
);

function remember(keyword: string): void {
  if (!keyword.trim()) return;
  const list = [keyword, ...searchState.recent.filter((item) => item !== keyword)].slice(0, 10);
  searchState.recent = list;
  localStorage.setItem(RECENT_KEY, JSON.stringify(list));
}

function itemId(item: Track | PlaylistInfo): string {
  return item.id;
}

export async function runSearch(reset = true): Promise<void> {
  const keyword = searchState.keyword.trim();
  if (!keyword) {
    searchState.items = [];
    searchState.error = '';
    searchState.searched = false;
    return;
  }

  if (reset) {
    searchState.page = 1;
    searchState.items = [];
    searchState.loading = true;
  } else {
    searchState.loadingMore = true;
  }
  searchState.error = '';

  try {
    const response = await engineSearch(searchState.source, {
      keywords: keyword,
      page: searchState.page,
      type: searchState.type,
    });
    const rows = (response.result || []) as Array<Track | PlaylistInfo>;
    if (reset) {
      searchState.items = rows;
      remember(keyword);
    } else {
      const seen = new Set(searchState.items.map(itemId));
      searchState.items = [...searchState.items, ...rows.filter((row) => !seen.has(itemId(row)))];
    }
    searchState.total = response.total || searchState.items.length;
    searchState.searched = true;
    if (reset && !rows.length) {
      searchState.error = '没有找到相关结果，换个关键词或音源试试';
    }
  } catch (error) {
    if (reset) searchState.items = [];
    searchState.error = error instanceof Error ? error.message : '搜索失败';
  } finally {
    searchState.loading = false;
    searchState.loadingMore = false;
  }
}

export async function loadMore(): Promise<void> {
  if (searchState.loading || searchState.loadingMore) return;
  if (searchState.source === 'allmusic') {
    toast('「全部音源」模式暂不支持翻页，请选择单个音源');
    return;
  }
  searchState.page += 1;
  await runSearch(false);
}

export function setKeyword(keyword: string): void {
  searchState.keyword = keyword;
}

export function applyRecent(keyword: string): void {
  searchState.keyword = keyword;
  void runSearch(true);
}

export function setSource(source: string): void {
  searchState.source = source;
  if (searchState.keyword.trim()) void runSearch(true);
}

export function setType(type: '0' | '1'): void {
  if (searchState.type === type) return;
  searchState.type = type;
  if (searchState.keyword.trim()) void runSearch(true);
}

export function clearRecent(): void {
  searchState.recent = [];
  localStorage.removeItem(RECENT_KEY);
  toast('已清空搜索历史');
}

export function backToHome(): void {
  searchState.keyword = '';
  searchState.items = [];
  searchState.searched = false;
  searchState.error = '';
  uiState.view = 'home';
}
