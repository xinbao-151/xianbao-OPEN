import type { SourceName, Track } from '@/types';

export interface SourceMeta {
  id: SourceName;
  label: string;
  short: string;
  color: string;
  hidden?: boolean;
  /** Supports playlist browsing in the Discover view. */
  discoverable?: boolean;
}

export const SOURCES: SourceMeta[] = [
  { id: 'allmusic', label: '全部音源', short: '全部', color: '#7c5cff' },
  { id: 'netease', label: '网易云音乐', short: '网易云', color: '#f43f5e' },
  { id: 'qq', label: 'QQ 音乐', short: 'QQ', color: '#31c27c' },
  { id: 'kugou', label: '酷狗音乐', short: '酷狗', color: '#22a7f0' },
  { id: 'kuwo', label: '酷我音乐', short: '酷我', color: '#f5b301' },
  { id: 'migu', label: '咪咕音乐', short: '咪咕', color: '#ff5f5f' },
  { id: 'bilibili', label: '哔哩哔哩', short: 'B站', color: '#fb7299' },
  { id: 'taihe', label: '千寻音乐', short: '千寻', color: '#8b5cf6' },
  { id: 'audius', label: 'Audius', short: 'Audius', color: '#cc0fe0', discoverable: false },
  { id: 'archiveorg', label: 'Internet Archive', short: 'Archive', color: '#4f8ef7', discoverable: false },
  { id: 'localmusic', label: '本地音乐', short: '本地', color: '#94a3b8' },
];

export const SEARCH_SOURCES = SOURCES.filter(
  (source) => !['allmusic', 'localmusic'].includes(source.id),
);

export const DISCOVER_SOURCES = SEARCH_SOURCES.filter((source) => source.discoverable !== false);

export function sourceMeta(source?: string): SourceMeta {
  return (
    SOURCES.find((item) => item.id === source) ?? {
      id: (source as SourceName) || 'allmusic',
      label: source || '未知音源',
      short: source || '未知',
      color: '#7c5cff',
    }
  );
}

const ID_PREFIX: Record<string, SourceName> = {
  ne: 'netease',
  qq: 'qq',
  kg: 'kugou',
  kw: 'kuwo',
  bi: 'bilibili',
  mg: 'migu',
  th: 'taihe',
  au: 'audius',
  ia: 'archiveorg',
  xm: 'xiami',
  lm: 'localmusic',
  my: 'myplaylist',
};

/** Listen 1 ids are prefixed with a short provider code (`netrack_`, `kw...`). */
export function sourceFromId(id?: string): SourceName | '' {
  if (!id) return '';
  const prefix = id.slice(0, 2);
  return ID_PREFIX[prefix] || '';
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const min = Math.floor(total / 60);
  const sec = total % 60;
  return `${min}:${sec.toString().padStart(2, '0')}`;
}

export function formatCount(count?: number): string {
  if (!count || count <= 0) return '';
  if (count >= 100000000) return `${(count / 100000000).toFixed(1)}亿`;
  if (count >= 10000) return `${(count / 10000).toFixed(1)}万`;
  return String(count);
}

/** Deterministic gradient placeholder so every card looks intentional. */
export function coverGradient(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  const hue = Math.abs(hash) % 360;
  const hue2 = (hue + 48 + (Math.abs(hash >> 8) % 60)) % 360;
  return `linear-gradient(135deg, hsl(${hue} 72% 56%), hsl(${hue2} 78% 48%))`;
}

export function trackInitial(track: Track): string {
  const title = (track.title || '').trim();
  return title ? title.slice(0, 1).toUpperCase() : '♪';
}

export function cleanTitle(title: string): string {
  return title.replace(/\s+/g, ' ').trim();
}

export function filePathToUrl(filePath: string): string {
  const normalized = filePath.replace(/\\/g, '/');
  return `file:///${encodeURI(normalized).replace(/^([a-zA-Z]):/, '$1:')}`;
}

export function fileBaseName(filePath: string): string {
  const name = filePath.split(/[\\/]/).pop() || filePath;
  return name.replace(/\.[^.]+$/, '');
}

export function fileDirName(filePath: string): string {
  const parts = filePath.split(/[\\/]/);
  parts.pop();
  return parts.pop() || '本地音乐';
}

export function hashString(value: string): string {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 131 + value.charCodeAt(i)) | 0;
  }
  return Math.abs(hash).toString(36);
}
