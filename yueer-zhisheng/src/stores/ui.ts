import { reactive } from 'vue';
import type { PlaylistInfo, Track } from '@/types';

export type ViewName = 'home' | 'discover' | 'history' | 'favorites' | 'playlist' | 'library' | 'settings';
export type PlaylistKind = 'online' | 'mine' | 'favorite' | 'local';

export interface ToastItem {
  id: number;
  message: string;
  kind: 'info' | 'success' | 'error';
}

export interface PlaylistTarget {
  id: string;
  title: string;
  cover?: string;
  kind: PlaylistKind;
  info?: PlaylistInfo;
}

export type DrawerKind = 'queue' | 'lyrics' | null;

interface UiState {
  view: ViewName;
  stack: ViewName[];
  forward: ViewName[];
  playlist: PlaylistTarget | null;
  drawer: DrawerKind;
  toasts: ToastItem[];
  navCollapsed: boolean;
  addTrackTarget: Track | null;
}

export const uiState = reactive<UiState>({
  view: 'home',
  stack: [],
  forward: [],
  playlist: null,
  drawer: null,
  toasts: [],
  navCollapsed: false,
  addTrackTarget: null,
});

let toastSeq = 0;

export function toast(message: string, kind: ToastItem['kind'] = 'info'): void {
  const id = ++toastSeq;
  uiState.toasts.push({ id, message, kind });
  // Keep the stack short so rapid actions do not bury the player bar.
  while (uiState.toasts.length > 3) uiState.toasts.shift();
  window.setTimeout(() => {
    const index = uiState.toasts.findIndex((item) => item.id === id);
    if (index >= 0) uiState.toasts.splice(index, 1);
  }, 2800);
}

export function navigate(view: ViewName): void {
  if (uiState.view === view) return;
  uiState.stack.push(uiState.view);
  uiState.forward = [];
  uiState.view = view;
  if (view !== 'playlist') uiState.playlist = null;
}

export function openPlaylist(target: PlaylistTarget): void {
  uiState.stack.push(uiState.view);
  uiState.forward = [];
  uiState.playlist = target;
  uiState.view = 'playlist';
}

export function goBack(): void {
  const previous = uiState.stack.pop();
  if (!previous) return;
  uiState.forward.push(uiState.view);
  uiState.view = previous;
  if (previous !== 'playlist') uiState.playlist = null;
}

export function goForward(): void {
  const next = uiState.forward.pop();
  if (!next) return;
  uiState.stack.push(uiState.view);
  uiState.view = next;
  if (next !== 'playlist') uiState.playlist = null;
}

export function setDrawer(drawer: DrawerKind): void {
  uiState.drawer = uiState.drawer === drawer ? null : drawer;
}

export function closeDrawer(): void {
  uiState.drawer = null;
}

export function openAddToPlaylist(track: Track): void {
  uiState.addTrackTarget = track;
}

export function closeAddToPlaylist(): void {
  uiState.addTrackTarget = null;
}
