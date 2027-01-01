export type SourceName =
  | 'allmusic'
  | 'netease'
  | 'qq'
  | 'kugou'
  | 'kuwo'
  | 'migu'
  | 'bilibili'
  | 'taihe'
  | 'audius'
  | 'archiveorg'
  | 'xiami'
  | 'localmusic'
  | 'myplaylist';

export interface Track {
  id: string;
  title: string;
  artist: string;
  artist_id?: string;
  album: string;
  album_id?: string;
  source: Exclude<SourceName, 'allmusic'>;
  source_url: string;
  img_url?: string;
  lyric_url?: string;
  url?: string;
  duration?: number;
  disabled?: boolean;
  sound_url?: string;
}

export interface PlaylistInfo {
  id: string;
  title: string;
  cover_img_url?: string;
  img_url?: string;
  author?: string;
  count?: number;
  source_url?: string;
}

export interface Playlist {
  info: PlaylistInfo;
  tracks: Track[];
  is_mine?: number;
  is_fav?: number;
}

export interface FilterItem {
  id: string;
  name: string;
}

export interface PlaylistFilters {
  recommend: FilterItem[];
  all: FilterItem[];
}

export interface PlayResult {
  url: string;
  bitrate?: string;
  platform?: string;
}

export interface SearchResponse<T> {
  result: T[];
  total?: number;
  type?: string;
}

export type LoopMode = 'list' | 'single' | 'shuffle';

export interface ProxyConfig {
  mode: 'system' | 'direct' | 'fixed';
  host?: string;
  port?: number;
}

export interface AppSettings {
  theme: 'dark' | 'light';
  defaultSource: SourceName;
  autoFailover: boolean;
  failoverOrder: SourceName[];
  proxy: ProxyConfig;
  closeToTray: boolean;
}
