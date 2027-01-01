import { computed, reactive } from 'vue';
import type { Track } from '@/types';

const HISTORY_KEY = 'll.history';
const MAX_ENTRIES = 300;

export interface HistoryEntry {
  track: Track;
  playedAt: number;
}

function readHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as HistoryEntry[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((entry) => entry && entry.track && entry.track.id)
      .slice(0, MAX_ENTRIES);
  } catch {
    return [];
  }
}

interface HistoryState {
  entries: HistoryEntry[];
}

export const historyState = reactive<HistoryState>({
  entries: readHistory(),
});

export const historyTracks = computed<Track[]>(() => historyState.entries.map((entry) => entry.track));

function persist(): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(historyState.entries));
  } catch (error) {
    console.warn('[listen-lite] failed to persist history', error);
  }
}

export function recordHistory(track: Track): void {
  if (!track || !track.id) return;
  const entries = historyState.entries.filter((entry) => entry.track.id !== track.id);
  entries.unshift({ track, playedAt: Date.now() });
  historyState.entries = entries.slice(0, MAX_ENTRIES);
  persist();
}

export function removeHistory(trackId: string): void {
  historyState.entries = historyState.entries.filter((entry) => entry.track.id !== trackId);
  persist();
}

export function clearHistory(): void {
  historyState.entries = [];
  persist();
}
