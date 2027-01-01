import { reactive } from 'vue';
import type { Playlist, PlaylistInfo, Track } from '@/types';
import {
  addTrackToMyPlaylist as engineAddTrack,
  createMyPlaylist as engineCreatePlaylist,
  deleteMyPlaylist as engineDeletePlaylist,
  getMyPlaylists,
  getPlaylist as engineGetPlaylist,
  renameMyPlaylist as engineRenamePlaylist,
  removeTrackFromMyPlaylist as engineRemoveTrack,
} from '@/engine/media';
import {
  fileBaseName,
  fileDirName,
  filePathToUrl,
  hashString,
} from '@/engine/format';
import { toast } from './ui';

const FAVORITES_KEY = 'll.favorites';
const FAVORITE_PLAYLISTS_KEY = 'll.favorite.playlists';
const LOCAL_PLAYLIST_ID = 'lmplaylist_reserve';

interface LocalPlaylist {
  info: { id: string; title: string; cover_img_url: string; source_url: string };
  tracks: Track[];
}

const EMPTY_LOCAL: LocalPlaylist = {
  info: { id: LOCAL_PLAYLIST_ID, title: '本地音乐', cover_img_url: '', source_url: '' },
  tracks: [],
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn('[listen-lite] storage write failed', error);
  }
}

function readLocalPlaylist(): LocalPlaylist {
  const data = readJson<LocalPlaylist | null>(LOCAL_PLAYLIST_ID, null);
  if (!data || !Array.isArray(data.tracks) || !data.info) return { ...EMPTY_LOCAL, tracks: [] };
  return {
    info: { ...EMPTY_LOCAL.info, ...data.info, title: data.info.title || '本地音乐' },
    tracks: data.tracks.filter((track) => track && track.id),
  };
}

interface LibraryState {
  myPlaylists: Playlist[];
  favorites: Track[];
  favoritePlaylists: PlaylistInfo[];
  localPlaylist: LocalPlaylist;
  loading: boolean;
  loaded: boolean;
}

function readFavoritePlaylists(): PlaylistInfo[] {
  const data = readJson<PlaylistInfo[]>(FAVORITE_PLAYLISTS_KEY, []);
  if (!Array.isArray(data)) return [];
  return data.filter((item) => item && item.id && item.title);
}

export const libraryState = reactive<LibraryState>({
  myPlaylists: [],
  favorites: readJson<Track[]>(FAVORITES_KEY, []),
  favoritePlaylists: readFavoritePlaylists(),
  localPlaylist: readLocalPlaylist(),
  loading: false,
  loaded: false,
});

export async function loadMyPlaylists(): Promise<void> {
  libraryState.loading = true;
  try {
    libraryState.myPlaylists = await getMyPlaylists('my');
  } catch (error) {
    console.warn('[listen-lite] failed to load playlists', error);
    libraryState.myPlaylists = [];
  } finally {
    libraryState.loading = false;
    libraryState.loaded = true;
  }
}

export async function createPlaylist(title: string, tracks: Track[] = []): Promise<void> {
  const name = title.trim();
  if (!name) {
    toast('请输入歌单名称', 'error');
    return;
  }
  await engineCreatePlaylist(name, tracks);
  await loadMyPlaylists();
  toast(`已创建歌单「${name}」`, 'success');
}

export async function addTrackToPlaylist(playlistId: string, track: Track): Promise<void> {
  try {
    await engineAddTrack(playlistId, track);
    await loadMyPlaylists();
    toast('已添加到歌单', 'success');
  } catch (error) {
    toast(error instanceof Error ? error.message : '添加失败', 'error');
  }
}

export async function removeTrackFromPlaylist(playlistId: string, track: Track): Promise<void> {
  try {
    await engineRemoveTrack(playlistId, track);
    await loadMyPlaylists();
  } catch (error) {
    toast(error instanceof Error ? error.message : '移除失败', 'error');
  }
}

export async function renamePlaylist(playlistId: string, title: string): Promise<void> {
  const name = title.trim();
  if (!name) return;
  await engineRenamePlaylist(playlistId, name);
  await loadMyPlaylists();
}

export async function deletePlaylist(playlistId: string): Promise<void> {
  await engineDeletePlaylist(playlistId);
  await loadMyPlaylists();
  toast('已删除歌单', 'success');
}

export function isFavorite(trackId: string): boolean {
  return libraryState.favorites.some((track) => track.id === trackId);
}

export function toggleFavorite(track: Track): void {
  const index = libraryState.favorites.findIndex((item) => item.id === track.id);
  if (index >= 0) {
    libraryState.favorites.splice(index, 1);
    toast('已取消收藏');
  } else {
    libraryState.favorites.unshift(track);
    toast('已收藏', 'success');
  }
  writeJson(FAVORITES_KEY, libraryState.favorites);
}

export function clearFavoriteTracks(): void {
  libraryState.favorites = [];
  writeJson(FAVORITES_KEY, libraryState.favorites);
  toast('已清空收藏歌曲');
}

export function isFavoritePlaylist(playlistId: string): boolean {
  return libraryState.favoritePlaylists.some((item) => item.id === playlistId);
}

export function toggleFavoritePlaylist(info: PlaylistInfo): void {
  const index = libraryState.favoritePlaylists.findIndex((item) => item.id === info.id);
  if (index >= 0) {
    libraryState.favoritePlaylists.splice(index, 1);
    toast('已取消收藏歌单');
  } else {
    libraryState.favoritePlaylists.unshift({
      id: info.id,
      title: info.title,
      cover_img_url: info.cover_img_url,
      img_url: info.img_url,
      author: info.author,
      count: info.count,
      source_url: info.source_url,
    });
    toast('已收藏歌单', 'success');
  }
  writeJson(FAVORITE_PLAYLISTS_KEY, libraryState.favoritePlaylists);
}

export function removeFavoritePlaylist(playlistId: string): void {
  libraryState.favoritePlaylists = libraryState.favoritePlaylists.filter(
    (item) => item.id !== playlistId,
  );
  writeJson(FAVORITE_PLAYLISTS_KEY, libraryState.favoritePlaylists);
}

export function saveLocalPlaylist(next: LocalPlaylist): void {
  libraryState.localPlaylist = next;
  writeJson(LOCAL_PLAYLIST_ID, next);
}

export function importLocalFiles(filePaths: string[]): number {
  const current = libraryState.localPlaylist;
  const existing = new Set(current.tracks.map((track) => track.id));
  const added: Track[] = [];

  for (const filePath of filePaths) {
    const id = `lmtrack_${hashString(filePath)}`;
    if (existing.has(id)) continue;
    existing.add(id);
    added.push({
      id,
      title: fileBaseName(filePath),
      artist: '本地音乐',
      album: fileDirName(filePath),
      source: 'localmusic',
      source_url: filePath,
      img_url: '',
      sound_url: filePathToUrl(filePath),
    });
  }

  if (added.length) {
    saveLocalPlaylist({ info: current.info, tracks: [...added, ...current.tracks] });
    toast(`已导入 ${added.length} 首本地音乐`, 'success');
  } else {
    toast('没有新增的音频文件');
  }
  return added.length;
}

export function removeLocalTrack(trackId: string): void {
  const current = libraryState.localPlaylist;
  saveLocalPlaylist({
    info: current.info,
    tracks: current.tracks.filter((track) => track.id !== trackId),
  });
}

export function clearLocalMusic(): void {
  saveLocalPlaylist({ ...libraryState.localPlaylist, tracks: [] });
  toast('已清空本地音乐');
}

export async function loadPlaylistDetail(listId: string): Promise<Playlist | null> {
  if (listId === LOCAL_PLAYLIST_ID) {
    const local = libraryState.localPlaylist;
    return { info: local.info, tracks: [...local.tracks] };
  }
  try {
    return await engineGetPlaylist(listId);
  } catch (error) {
    toast(error instanceof Error ? error.message : '加载歌单失败', 'error');
    return null;
  }
}

export function getCachedPlaylist(listId: string): Playlist | null {
  return libraryState.myPlaylists.find((playlist) => playlist.info.id === listId) || null;
}
