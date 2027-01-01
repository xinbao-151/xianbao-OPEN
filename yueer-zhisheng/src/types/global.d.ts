import type {
  Playlist,
  PlaylistFilters,
  PlayResult,
  SearchResponse,
  Track,
} from '@/types';

export interface EngineCall<T> {
  success: (fn: (result: T) => void) => void;
}

export interface EngineMediaService {
  // The facade builds its own query string from this options object.
  search(source: string, options: Record<string, string | number>): EngineCall<SearchResponse<Track>>;
  showPlaylistArray(
    source: string,
    offset: number,
    filterId: string,
  ): EngineCall<{ result: Array<Record<string, unknown>> }>;
  getPlaylistFilters(source: string): EngineCall<PlaylistFilters>;
  getLyric(
    trackId: string,
    albumId: string,
    lyricUrl: string,
    tlyricUrl: string,
  ): EngineCall<{ lyric: string; tlyric?: string }>;
  getPlaylist(listId: string, useCache?: boolean): EngineCall<Playlist>;
  showMyPlaylist(): EngineCall<{ result: Playlist[] }>;
  showFavPlaylist(): EngineCall<{ result: Playlist[] }>;
  queryPlaylist(listId: string, type: string): EngineCall<{ result: boolean }>;
  bootstrapTrack(
    track: Track,
    ok: (result: PlayResult) => void,
    fail: (error: unknown) => void,
  ): void;
  addMyPlaylist(id: string, track: Track): EngineCall<Playlist>;
  createMyPlaylist(title: string, tracks: Track[]): EngineCall<void>;
  editMyPlaylist(id: string, title: string, cover?: string): EngineCall<void>;
  removeMyPlaylist(id: string, type: 'my' | 'favorite'): EngineCall<void>;
  removeTrackFromMyPlaylist(id: string, track: Track): EngineCall<void>;
  addPlaylist(id: string, tracks: Track[]): EngineCall<unknown>;
}

export interface EngineMyPlaylist {
  show_myplaylist(type: 'my' | 'favorite'): { success: (fn: (r: { result: Playlist[] }) => void) => void };
  add_track_to_myplaylist(id: string, track: Track): Playlist | null;
  remove_track_from_myplaylist(id: string, trackId: string): void;
  create_myplaylist(title: string, track: Track | Track[]): void;
  edit_myplaylist(id: string, title: string, cover?: string): void;
  remove_myplaylist(type: 'my' | 'favorite', id: string): void;
}

export interface L1Engine {
  MediaService: EngineMediaService;
  myplaylist: EngineMyPlaylist;
  getProviderNameByItemId: (id: string) => string;
  getProviderByItemId: (id: string) => unknown;
  getAllProviders: () => Array<{
    name?: string;
    get_show_playlist?: unknown;
  }>;
  PROVIDERS: Array<{ name: string; id: string; searchable?: boolean; support_login?: boolean }>;
  ready: boolean;
}

export interface L1AppInfo {
  version: string;
  name: string;
  electron: string;
  chrome: string;
  packaged: boolean;
}

export interface L1Cookie {
  name: string;
  value: string;
  domain?: string;
  path?: string;
  secure?: boolean;
  httpOnly?: boolean;
  expirationDate?: number;
  sameSite?: 'unspecified' | 'no_restriction' | 'lax' | 'strict';
}

export interface L1Bridge {
  platform: string;
  isSmoke: boolean;
  smokeMode: string | null;
  shotDir: string | null;
  app: {
    info(): Promise<L1AppInfo>;
    setNowPlaying(track: { title: string; artist: string }): Promise<boolean>;
    quit(): Promise<void>;
    minimizeToTray(): Promise<void>;
  };
  win: {
    minimize(): Promise<void>;
    toggleMaximize(): Promise<boolean>;
    close(): Promise<void>;
    isMaximized(): Promise<boolean>;
    onMaximizeChange(cb: (maximized: boolean) => void): () => void;
  };
  cookies: {
    get(url: string, name?: string): Promise<L1Cookie | null>;
    set(cookie: L1Cookie & { url: string }): Promise<boolean>;
    remove(url: string, name: string): Promise<boolean>;
  };
  dialog: { openAudioFiles(): Promise<string[]> };
  downloads: {
    track(payload: { url: string; filename: string }): Promise<{ ok: boolean; path?: string; error?: string }>;
    dir(): Promise<string>;
    openFolder(): Promise<string>;
  };
  shell: {
    openExternal(url: string): Promise<boolean>;
    showItemInFolder(filePath: string): Promise<boolean>;
  };
  proxy: {
    get(): Promise<{ mode: string; host?: string; port?: number }>;
    set(config: { mode: string; host?: string; port?: number }): Promise<unknown>;
  };
  store: {
    get(key: string): Promise<unknown>;
    set(key: string, value: unknown): Promise<boolean>;
  };
  onMediaKey(cb: (action: 'next' | 'prev' | 'toggle') => void): () => void;
  smokeShot(name: string): Promise<string | null>;
}

export interface L1SmokeApi {
  ready: boolean;
  providerMatrix(): Promise<unknown>;
  runE2E(): Promise<{ ok: boolean; steps: Array<{ name: string; ok: boolean; detail?: string }>; screenshots?: string[] }>;
  runMobile(): Promise<{ ok: boolean; steps: Array<{ name: string; ok: boolean; detail?: string }>; screenshots?: string[] }>;
  debugProviders(): Promise<unknown>;
  debugBootstrap(): Promise<unknown>;
  testDownload(): Promise<unknown>;
}

declare global {
  interface Window {
    l1?: L1Bridge;
    __L1_ENGINE__?: L1Engine;
    __l1_smoke?: L1SmokeApi;
  }
}

export {};
