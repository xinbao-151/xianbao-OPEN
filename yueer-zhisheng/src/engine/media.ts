import type { Playlist, PlayResult, SearchResponse, Track } from '@/types';
import type { EngineCall } from '@/types/global';
import { SEARCH_SOURCES } from './format';

const ENGINE_TIMEOUT = 20000;
const BOOT_TIMEOUT = 30000;

export class EngineError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EngineError';
  }
}

export function getEngine() {
  const engine = window.__L1_ENGINE__;
  if (!engine || !engine.MediaService) {
    throw new EngineError('音源引擎尚未就绪');
  }
  return engine;
}

export function engineReady(): boolean {
  return Boolean(window.__L1_ENGINE__ && window.__L1_ENGINE__.MediaService);
}

/** Wait until the classic-script engine finished loading. */
export function waitForEngine(timeoutMs = 15000): Promise<void> {
  if (engineReady()) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      window.removeEventListener('l1-engine-ready', onReady);
      reject(new EngineError('音源引擎加载失败'));
    }, timeoutMs);
    function onReady() {
      window.clearTimeout(timer);
      window.removeEventListener('l1-engine-ready', onReady);
      resolve();
    }
    window.addEventListener('l1-engine-ready', onReady, { once: true });
  });
}

function settle<T>(call: EngineCall<T>, timeoutMs = ENGINE_TIMEOUT, label = '请求'): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let done = false;
    const timer = window.setTimeout(() => {
      if (done) return;
      done = true;
      reject(new EngineError(`${label}超时，请稍后重试`));
    }, timeoutMs);
    try {
      call.success((result) => {
        if (done) return;
        done = true;
        window.clearTimeout(timer);
        resolve(result);
      });
    } catch (error) {
      done = true;
      window.clearTimeout(timer);
      reject(error instanceof Error ? error : new EngineError(String(error)));
    }
  });
}

export interface SearchOptions {
  keywords: string;
  page?: number;
  type?: '0' | '1';
}

export const SEARCH_SOURCE_IDS = SEARCH_SOURCES.map((source) => source.id);

async function searchSingle(
  source: string,
  options: SearchOptions,
  timeoutMs = 15000,
): Promise<SearchResponse<Track>> {
  const engine = getEngine();
  const params = {
    keywords: options.keywords,
    curpage: String(options.page ?? 1),
    type: options.type ?? '0',
  };
  const label = options.type === '1' ? '搜索歌单' : '搜索歌曲';
  const response = await settle<SearchResponse<Track>>(
    engine.MediaService.search(source, params),
    timeoutMs,
    label,
  );
  return { result: response.result ?? [], total: response.total, type: response.type };
}

/**
 * "全部音源" search. The upstream facade merges by hand and never resolves when
 * one provider throws, so we fan out ourselves and interleave whatever answers.
 */
async function searchEverySource(
  options: SearchOptions,
): Promise<SearchResponse<Track>> {
  // Playlist search is the flakiest provider path; cap it so a single broken
  // source cannot stall the merged results for long.
  const perSourceTimeout = options.type === '1' ? 8000 : 12000;
  const settled = await Promise.allSettled(
    SEARCH_SOURCE_IDS.map((source) => searchSingle(source, options, perSourceTimeout)),
  );
  const lists = settled
    .filter((entry): entry is PromiseFulfilledResult<SearchResponse<Track>> => entry.status === 'fulfilled')
    .map((entry) => entry.value.result);
  const merged: Track[] = [];
  const seen = new Set<string>();
  const longest = lists.reduce((max, list) => Math.max(max, list.length), 0);
  for (let index = 0; index < longest; index += 1) {
    for (const list of lists) {
      const item = list[index];
      if (item && !seen.has(item.id)) {
        seen.add(item.id);
        merged.push(item);
      }
    }
  }
  const total = settled.reduce(
    (sum, entry) => sum + (entry.status === 'fulfilled' ? entry.value.total || 0 : 0),
    0,
  );
  return { result: merged, total: total || merged.length, type: options.type ?? '0' };
}

export async function search(
  source: string,
  options: SearchOptions,
): Promise<SearchResponse<Track>> {
  if (source === 'allmusic') return searchEverySource(options);
  return searchSingle(source, options);
}

export async function searchPlaylists(
  source: string,
  options: SearchOptions,
): Promise<SearchResponse<Track>> {
  return search(source, { ...options, type: '1' });
}

export async function getPlaylist(listId: string): Promise<Playlist> {
  const engine = getEngine();
  const playlist = await settle<Playlist>(
    engine.MediaService.getPlaylist(listId, true),
    ENGINE_TIMEOUT,
    '加载歌单',
  );
  if (!playlist || !playlist.info) throw new EngineError('歌单数据无效');
  return {
    ...playlist,
    tracks: (playlist.tracks || []).filter((track) => track && track.id),
  };
}

export async function getLyric(track: Track): Promise<{ lyric: string; tlyric?: string }> {
  const engine = getEngine();
  try {
    const result = await settle<{ lyric: string; tlyric?: string }>(
      engine.MediaService.getLyric(
        track.id,
        track.album_id || '',
        track.lyric_url || '',
        (track as Track & { tlyric_url?: string }).tlyric_url || '',
      ),
      12000,
      '加载歌词',
    );
    return { lyric: result?.lyric || '', tlyric: result?.tlyric || '' };
  } catch {
    return { lyric: '', tlyric: '' };
  }
}

export async function resolveTrackUrl(track: Track): Promise<PlayResult> {
  const engine = getEngine();
  return new Promise<PlayResult>((resolve, reject) => {
    let done = false;
    const timer = window.setTimeout(() => {
      if (done) return;
      done = true;
      reject(new EngineError('获取播放地址超时'));
    }, BOOT_TIMEOUT);
    try {
      engine.MediaService.bootstrapTrack(
        track,
        (result) => {
          if (done) return;
          done = true;
          window.clearTimeout(timer);
          if (!result || !result.url) {
            reject(new EngineError('该曲目暂无可用音源'));
            return;
          }
          resolve(result);
        },
        (error) => {
          if (done) return;
          done = true;
          window.clearTimeout(timer);
          reject(new EngineError(typeof error === 'string' ? error : '该曲目暂无可用音源'));
        },
      );
    } catch (error) {
      done = true;
      window.clearTimeout(timer);
      reject(error instanceof Error ? error : new EngineError(String(error)));
    }
  });
}

export interface DiscoverPlaylist {
  id: string;
  title: string;
  cover_img_url?: string;
  source_url?: string;
  author?: string;
  count?: number;
  source: string;
}

export async function getPlaylistFilterOptions(
  source: string,
): Promise<{ recommend: Array<{ id: string; name: string }>; all: Array<{ id: string; name: string }> }> {
  const engine = getEngine();
  try {
    const filters = await settle(
      engine.MediaService.getPlaylistFilters(source),
      12000,
      '加载分类',
    );
    const normalize = (list: unknown) =>
      Array.isArray(list)
        ? list
            .map((item) => {
              const entry = item as { id?: string; name?: string; title?: string };
              return { id: entry.id || entry.name || '', name: entry.name || entry.title || '' };
            })
            .filter((item) => item.id && item.name)
        : [];
    return { recommend: normalize(filters?.recommend), all: normalize(filters?.all) };
  } catch {
    return { recommend: [], all: [] };
  }
}

export async function getDiscoverPlaylists(
  source: string,
  offset = 0,
  filterId = '',
): Promise<DiscoverPlaylist[]> {
  const engine = getEngine();
  const response = await settle<{ result: Array<Record<string, unknown>> }>(
    engine.MediaService.showPlaylistArray(source, offset, filterId),
    15000,
    '加载推荐歌单',
  );
  const result = (response.result || []).map<DiscoverPlaylist | null>((raw) => {
    const item = raw as {
      id?: string;
      title?: string;
      cover_img_url?: string;
      source_url?: string;
      author?: string;
      count?: number;
    };
    if (!item.id || !item.title) return null;
    return {
      id: item.id,
      title: item.title,
      cover_img_url: item.cover_img_url,
      source_url: item.source_url,
      author: item.author,
      count: item.count,
      source,
    };
  });
  return result.filter((item): item is DiscoverPlaylist => item !== null);
}

export async function getMyPlaylists(type: 'my' | 'favorite' = 'my'): Promise<Playlist[]> {
  const engine = getEngine();
  const call =
    type === 'favorite'
      ? engine.MediaService.showFavPlaylist()
      : engine.MediaService.showMyPlaylist();
  const response = await settle<{ result: Playlist[] }>(call, 8000, '读取歌单');
  return (response.result || []).filter((playlist) => playlist && playlist.info);
}

export async function getFavoritePlaylists(): Promise<Playlist[]> {
  const engine = getEngine();
  const response = await settle<{ result: Playlist[] }>(
    engine.MediaService.showFavPlaylist(),
    8000,
    '读取收藏',
  );
  return (response.result || []).filter((playlist) => playlist && playlist.info);
}

export async function createMyPlaylist(title: string, tracks: Track[]): Promise<void> {
  const engine = getEngine();
  await settle(engine.MediaService.createMyPlaylist(title, tracks), 8000, '创建歌单');
}

export async function addTrackToMyPlaylist(playlistId: string, track: Track): Promise<void> {
  const engine = getEngine();
  await settle(engine.MediaService.addMyPlaylist(playlistId, track), 8000, '添加到歌单');
}

export async function removeTrackFromMyPlaylist(playlistId: string, track: Track): Promise<void> {
  const engine = getEngine();
  // Upstream compares item.id with the second argument, so pass the id string
  // instead of the whole track object (the MediaService facade passes the
  // object and therefore silently removes nothing).
  engine.myplaylist.remove_track_from_myplaylist(playlistId, track.id);
}

export async function renameMyPlaylist(playlistId: string, title: string): Promise<void> {
  const engine = getEngine();
  await settle(engine.MediaService.editMyPlaylist(playlistId, title), 8000, '重命名歌单');
}

export async function deleteMyPlaylist(playlistId: string): Promise<void> {
  const engine = getEngine();
  await settle(engine.MediaService.removeMyPlaylist(playlistId, 'my'), 8000, '删除歌单');
}

export async function clonePlaylistToMine(playlistId: string): Promise<void> {
  const playlist = await getPlaylist(playlistId);
  await createMyPlaylist(playlist.info.title, playlist.tracks);
}

export async function addPlaylistToFavoriteQueue(playlistId: string): Promise<void> {
  const engine = getEngine();
  await settle(engine.MediaService.addPlaylist(playlistId, []), 8000, '收藏歌单');
}
