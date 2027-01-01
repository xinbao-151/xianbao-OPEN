import type { Track } from '@/types';
import { resolveTrackUrl } from './media';

/**
 * A single HTMLAudioElement owns playback. Resolving a playable URL is done by
 * the reused Listen 1 provider layer, which also performs cross-platform
 * failover (kuwo -> qq -> migu by default).
 */
export const audio = new Audio();
audio.preload = 'auto';
audio.volume = 0.8;

let sourceAttached = false;

export interface LoadedTrack {
  track: Track;
  url: string;
  platform?: string;
  bitrate?: string;
}

export function audioHasSource(): boolean {
  return sourceAttached;
}

export function attachAudioSource(url: string): void {
  audio.src = url;
  audio.load();
  sourceAttached = true;
}

export function detachAudioSource(): void {
  sourceAttached = false;
  audio.removeAttribute('src');
  audio.load();
}

export function normalizeMediaUrl(url: string): string {
  if (!url) return url;
  if (url.startsWith('http://')) {
    // Most providers still hand out http URLs; Chromium blocks them as mixed
    // content inside https pages, but our renderer is file:// so we keep them.
    return url;
  }
  return url;
}

export async function loadTrack(track: Track): Promise<LoadedTrack> {
  const result = await resolveTrackUrl(track);
  return {
    track,
    url: normalizeMediaUrl(result.url),
    platform: result.platform,
    bitrate: result.bitrate,
  };
}

/** Cheap reachability probe used by the provider debug tooling. */
export async function probeUrl(url: string): Promise<boolean> {
  if (!url) return false;
  try {
    const response = await fetch(url, { method: 'GET', headers: { Range: 'bytes=0-1' } });
    return response.ok || response.status === 206;
  } catch {
    return false;
  }
}

/**
 * Real playability probe: let a muted <audio> element negotiate with the CDN.
 * Range-request probing produces false negatives on several providers
 * (signed URLs, HEAD/Range restrictions), while this mirrors what the player
 * actually does.
 */
export async function probePlayable(url: string, timeoutMs = 9000): Promise<boolean> {
  if (!url) return false;

  const element = new Audio();
  element.preload = 'auto';
  element.muted = true;

  return new Promise<boolean>((resolve) => {
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      element.pause();
      element.removeAttribute('src');
      element.load();
      resolve(ok);
    };
    const timer = window.setTimeout(() => finish(element.readyState >= 1), timeoutMs);
    element.addEventListener('loadedmetadata', () => finish(true));
    element.addEventListener('canplay', () => finish(true));
    element.addEventListener('error', () => finish(false));
    try {
      element.src = url;
      element.load();
    } catch {
      finish(false);
    }
  });
}

export function waitForPlaybackStart(timeoutMs = 15000): Promise<boolean> {
  if (audio.currentTime > 0.2) return Promise.resolve(true);
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => {
      cleanup();
      resolve(audio.currentTime > 0.2);
    }, timeoutMs);
    const onPlaying = () => {
      cleanup();
      resolve(true);
    };
    const onError = () => {
      cleanup();
      resolve(false);
    };
    function cleanup() {
      window.clearTimeout(timer);
      audio.removeEventListener('playing', onPlaying);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('error', onError);
    }
    function onTimeUpdate() {
      if (audio.currentTime > 0.2) onPlaying();
    }
    audio.addEventListener('playing', onPlaying);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('error', onError);
  });
}
