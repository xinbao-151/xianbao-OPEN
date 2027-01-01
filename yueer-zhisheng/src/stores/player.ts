import { computed, reactive } from 'vue';
import type { LoopMode, Track } from '@/types';
import { audio, attachAudioSource, audioHasSource, detachAudioSource, loadTrack } from '@/engine/playback';
import { recordHistory } from './history';
import { toast } from './ui';

const PLAYER_KEY = 'll.player';

interface PlayerState {
  queue: Track[];
  index: number;
  playing: boolean;
  loading: boolean;
  duration: number;
  currentTime: number;
  buffered: number;
  volume: number;
  muted: boolean;
  mode: LoopMode;
  bitrate: string;
  resolvedPlatform: string;
  error: string;
}

interface PersistedPlayer {
  queue?: Track[];
  index?: number;
  volume?: number;
  muted?: boolean;
  mode?: LoopMode;
}

function readPersisted(): PersistedPlayer {
  try {
    const raw = localStorage.getItem(PLAYER_KEY);
    return raw ? (JSON.parse(raw) as PersistedPlayer) : {};
  } catch {
    return {};
  }
}

const persisted = readPersisted();

export const playerState = reactive<PlayerState>({
  queue: Array.isArray(persisted.queue) ? persisted.queue.filter((track) => track && track.id) : [],
  index: typeof persisted.index === 'number' ? persisted.index : -1,
  playing: false,
  loading: false,
  duration: 0,
  currentTime: 0,
  buffered: 0,
  volume: typeof persisted.volume === 'number' ? persisted.volume : 0.8,
  muted: Boolean(persisted.muted),
  mode: persisted.mode === 'single' || persisted.mode === 'shuffle' ? persisted.mode : 'list',
  bitrate: '',
  resolvedPlatform: '',
  error: '',
});

export const currentTrack = computed<Track | null>(() => {
  if (playerState.index < 0 || playerState.index >= playerState.queue.length) return null;
  return playerState.queue[playerState.index] || null;
});

export const hasQueue = computed(() => playerState.queue.length > 0);

export const progress = computed(() => {
  if (!playerState.duration) return 0;
  return Math.min(1, playerState.currentTime / playerState.duration);
});

export const bufferedRatio = computed(() => {
  if (!playerState.duration) return 0;
  return Math.min(1, playerState.buffered / playerState.duration);
});

function persist(): void {
  const payload: PersistedPlayer = {
    queue: playerState.queue,
    index: playerState.index,
    volume: playerState.volume,
    muted: playerState.muted,
    mode: playerState.mode,
  };
  try {
    localStorage.setItem(PLAYER_KEY, JSON.stringify(payload));
  } catch (error) {
    console.warn('[listen-lite] failed to persist player', error);
  }
}

function syncTray(track: Track | null): void {
  if (!track) return;
  void window.l1?.app.setNowPlaying({ title: track.title, artist: track.artist });
}

function updateMediaSession(track: Track, platform?: string): void {
  if (!('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: track.artist,
      album: track.album,
      artwork: track.img_url ? [{ src: track.img_url, sizes: '512x512', type: 'image/png' }] : [],
    });
    navigator.mediaSession.setActionHandler('play', () => void resume());
    navigator.mediaSession.setActionHandler('pause', () => pause());
    navigator.mediaSession.setActionHandler('nexttrack', () => next());
    navigator.mediaSession.setActionHandler('previoustrack', () => prev());
    navigator.mediaSession.setActionHandler('seekto', (details) => {
      if (typeof details.seekTime === 'number') seek(details.seekTime);
    });
    if (platform) navigator.mediaSession.playbackState = 'playing';
  } catch {
    // MediaSession is optional.
  }
}

let loadToken = 0;
let failuresInRow = 0;
let retriedCurrent = false;
let lastHistoryTrackId = '';

function failCurrent(message: string): void {
  playerState.loading = false;
  playerState.error = message;
  failuresInRow += 1;
  toast(message, 'error');
  if (failuresInRow >= 3 || playerState.queue.length <= 1) {
    playerState.playing = false;
    return;
  }
  const targetIndex = playerState.index + 1 < playerState.queue.length ? playerState.index + 1 : 0;
  window.setTimeout(() => {
    void loadIndex(targetIndex, true);
  }, 600);
}

async function loadIndex(index: number, autoplay = true): Promise<void> {
  const track = playerState.queue[index];
  if (!track) return;
  const token = ++loadToken;
  playerState.index = index;
  playerState.loading = true;
  playerState.error = '';
  playerState.duration = 0;
  playerState.currentTime = 0;
  playerState.buffered = 0;
  playerState.bitrate = '';
  playerState.resolvedPlatform = '';
  retriedCurrent = false;
  syncTray(track);
  persist();

  try {
    const loaded = await loadTrack(track);
    if (token !== loadToken) return;
    playerState.resolvedPlatform = loaded.platform || track.source;
    playerState.bitrate = loaded.bitrate || '';
    await attachAudioSource(loaded.url);
    if (token !== loadToken) return;
    updateMediaSession(track, loaded.platform);
    if (autoplay) {
      try {
        await audio.play();
      } catch {
        // The error event (or a later user gesture) resolves this state.
      }
    }
  } catch (error) {
    if (token !== loadToken) return;
    failCurrent(error instanceof Error ? error.message : '获取播放地址失败');
  } finally {
    if (token === loadToken) playerState.loading = false;
  }
}

export function playQueue(tracks: Track[], startIndex = 0): void {
  const list = tracks.filter((track) => track && track.id);
  if (!list.length) {
    toast('没有可播放的曲目', 'error');
    return;
  }
  playerState.queue = list;
  failuresInRow = 0;
  const safeIndex = Math.max(0, Math.min(startIndex, list.length - 1));
  void loadIndex(safeIndex, true);
}

export function playTrack(track: Track): void {
  const existing = playerState.queue.findIndex((item) => item.id === track.id);
  if (existing >= 0) {
    void loadIndex(existing, true);
    return;
  }
  playerState.queue.push(track);
  failuresInRow = 0;
  void loadIndex(playerState.queue.length - 1, true);
}

export function playAt(index: number): void {
  if (index < 0 || index >= playerState.queue.length) return;
  void loadIndex(index, true);
}

export function playNext(track: Track): void {
  const insertAt = playerState.index >= 0 ? playerState.index + 1 : playerState.queue.length;
  playerState.queue.splice(insertAt, 0, track);
  persist();
  toast('已设为下一首播放', 'success');
}

export function enqueue(track: Track): void {
  if (playerState.queue.some((item) => item.id === track.id)) {
    toast('该曲目已在播放队列中');
    return;
  }
  playerState.queue.push(track);
  if (playerState.index < 0) playerState.index = 0;
  persist();
  toast('已加入播放队列', 'success');
}

export async function resume(): Promise<void> {
  if (!currentTrack.value) {
    if (playerState.queue.length) await loadIndex(Math.max(0, playerState.index), true);
    else toast('播放队列为空', 'info');
    return;
  }
  if (!audioHasSource()) {
    await loadIndex(Math.max(0, playerState.index), true);
    return;
  }
  try {
    await audio.play();
  } catch (error) {
    toast('播放失败，请重试', 'error');
    console.warn('[listen-lite] resume failed', error);
  }
}

export function pause(): void {
  audio.pause();
}

export function toggle(): void {
  if (playerState.playing) pause();
  else void resume();
}

export function next(): void {
  if (!playerState.queue.length) return;
  if (playerState.mode === 'single') {
    seek(0);
    void resume();
    return;
  }
  if (playerState.mode === 'shuffle' && playerState.queue.length > 1) {
    let target = playerState.index;
    while (target === playerState.index) {
      target = Math.floor(Math.random() * playerState.queue.length);
    }
    void loadIndex(target, true);
    return;
  }
  const target = playerState.index + 1 >= playerState.queue.length ? 0 : playerState.index + 1;
  void loadIndex(target, true);
}

export function prev(): void {
  if (!playerState.queue.length) return;
  if (audio.currentTime > 3) {
    seek(0);
    return;
  }
  const target = playerState.index - 1 < 0 ? playerState.queue.length - 1 : playerState.index - 1;
  void loadIndex(target, true);
}

export function seek(seconds: number): void {
  if (!Number.isFinite(seconds)) return;
  const target = Math.max(0, Math.min(seconds, playerState.duration || 0));
  audio.currentTime = target;
  playerState.currentTime = target;
}

export function setVolume(volume: number): void {
  const value = Math.max(0, Math.min(1, volume));
  playerState.volume = value;
  audio.volume = value;
  playerState.muted = value === 0;
  audio.muted = playerState.muted;
  persist();
}

export function toggleMute(): void {
  playerState.muted = !playerState.muted;
  audio.muted = playerState.muted;
  persist();
}

export function setMode(mode: LoopMode): void {
  playerState.mode = mode;
  persist();
}

export function cycleMode(): void {
  const order: LoopMode[] = ['list', 'single', 'shuffle'];
  const nextMode = order[(order.indexOf(playerState.mode) + 1) % order.length];
  setMode(nextMode);
  toast(
    nextMode === 'list' ? '列表循环' : nextMode === 'single' ? '单曲循环' : '随机播放',
  );
}

export function removeAt(index: number): void {
  if (index < 0 || index >= playerState.queue.length) return;
  const wasCurrent = index === playerState.index;
  playerState.queue.splice(index, 1);
  if (!playerState.queue.length) {
    clearQueue();
    return;
  }
  if (index < playerState.index) playerState.index -= 1;
  else if (wasCurrent) {
    const target = Math.min(playerState.index, playerState.queue.length - 1);
    playerState.index = target;
    void loadIndex(target, playerState.playing);
  }
  persist();
}

export function clearQueue(): void {
  audio.pause();
  detachAudioSource();
  playerState.queue = [];
  playerState.index = -1;
  playerState.playing = false;
  playerState.duration = 0;
  playerState.currentTime = 0;
  playerState.buffered = 0;
  loadToken += 1;
  persist();
}

export function initPlayer(): void {
  audio.volume = playerState.volume;
  audio.muted = playerState.muted;

  audio.addEventListener('play', () => {
    playerState.playing = true;
    failuresInRow = 0;
  });
  audio.addEventListener('playing', () => {
    retriedCurrent = false;
    playerState.error = '';
    const track = currentTrack.value;
    if (track && track.id !== lastHistoryTrackId) {
      lastHistoryTrackId = track.id;
      recordHistory(track);
    }
  });
  audio.addEventListener('pause', () => {
    playerState.playing = false;
  });
  audio.addEventListener('timeupdate', () => {
    playerState.currentTime = audio.currentTime || 0;
  });
  audio.addEventListener('durationchange', () => {
    playerState.duration = Number.isFinite(audio.duration) ? audio.duration : 0;
  });
  audio.addEventListener('progress', () => {
    if (audio.buffered.length) {
      playerState.buffered = audio.buffered.end(audio.buffered.length - 1);
    }
  });
  audio.addEventListener('playing', () => {
    retriedCurrent = false;
    playerState.error = '';
  });
  audio.addEventListener('ended', () => {
    if (playerState.mode === 'single') {
      seek(0);
      void resume();
      return;
    }
    next();
  });
  audio.addEventListener('error', () => {
    if (!currentTrack.value) return;
    if (playerState.loading) return;
    if (!retriedCurrent) {
      retriedCurrent = true;
      toast('播放异常，正在重新获取地址');
      void loadIndex(playerState.index, true);
      return;
    }
    failCurrent('音频加载失败，已尝试跳过');
  });
}

export function syncNowPlaying(): void {
  syncTray(currentTrack.value);
}
