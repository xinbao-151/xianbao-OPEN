import type { Track } from '@/types';
import { resolveTrackUrl } from '@/engine/media';
import { toast } from './ui';

function sanitizeFileName(value: string): string {
  return (
    value
      .replace(/[\\/:*?"<>|]/g, ' ')
      .replace(/\s+/g, ' ')
      .replace(/[. ]+$/g, '')
      .trim()
      .slice(0, 120) || 'audio'
  );
}

function extensionFromUrl(url: string): string {
  const match = /\.([a-z0-9]{2,5})(?:[?#]|$)/i.exec(url);
  return match ? match[1].toLowerCase() : 'mp3';
}

/**
 * Resolve a real stream URL (with the usual provider failover) and hand it to
 * the main process, which writes it into `<Music>/悦耳之声`.
 */
export async function downloadTrack(track: Track): Promise<string | null> {
  if (!track || !track.id) return null;
  toast(`正在准备下载：${track.title}`);
  try {
    const resolved = await resolveTrackUrl(track);
    if (!resolved.url) throw new Error('没有可用的下载地址');
    const filename = `${sanitizeFileName(`${track.artist} - ${track.title}`)}.${extensionFromUrl(resolved.url)}`;
    const result = await window.l1?.downloads.track({ url: resolved.url, filename });
    if (!result || !result.ok) throw new Error(result?.error || '下载失败');
    const savedName = result.path ? result.path.split(/[\\/]/).pop() : filename;
    toast(`已下载：${savedName}`, 'success');
    return result.path || null;
  } catch (error) {
    toast(error instanceof Error ? error.message : '下载失败', 'error');
    return null;
  }
}

export async function downloadsFolder(): Promise<string> {
  return (await window.l1?.downloads.dir()) || '';
}

export async function openDownloadsFolder(): Promise<void> {
  await window.l1?.downloads.openFolder();
}
