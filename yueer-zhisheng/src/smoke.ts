import { audio, probePlayable, probeUrl, waitForPlaybackStart } from '@/engine/playback';
import { resolveTrackUrl, search as engineSearch } from '@/engine/media';
import { playlistResults, runSearch, searchState, setKeyword, setSource, setType, trackResults } from '@/stores/search';
import { currentTrack, playQueue } from '@/stores/player';
import { setTheme } from '@/stores/settings';
import { openAddToPlaylist, navigate, openPlaylist, setDrawer, uiState } from '@/stores/ui';
import {
  addTrackToPlaylist,
  createPlaylist,
  deletePlaylist,
  libraryState,
  loadMyPlaylists,
  removeTrackFromPlaylist,
  renamePlaylist,
  toggleFavorite,
  toggleFavoritePlaylist,
} from '@/stores/library';
import { historyState, historyTracks, recordHistory } from '@/stores/history';
import { downloadTrack } from '@/stores/downloads';
import type { Track } from '@/types';
import { SEARCH_SOURCES } from '@/engine/format';

const SEARCH_SOURCE_IDS = SEARCH_SOURCES.map((source) => source.id);
const smokeErrors: string[] = [];

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function waitFor(condition: () => boolean, timeoutMs = 20000, label = 'condition'): Promise<void> {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    if (condition()) return;
    await sleep(150);
  }
  throw new Error(`Timeout waiting for ${label}`);
}

async function shot(name: string): Promise<string | null> {
  if (!window.l1?.smokeShot) return null;
  return window.l1.smokeShot(name);
}

async function providerMatrix(): Promise<unknown> {
  const sources: Array<Record<string, unknown>> = [];
  for (const source of SEARCH_SOURCE_IDS) {
    const startedAt = performance.now();
    const row: Record<string, unknown> = { source };
    try {
      const response = await engineSearch(source, { keywords: '周杰伦', page: 1, type: '0' });
      const count = response.result?.length || 0;
      row.ms = Math.round(performance.now() - startedAt);
      row.count = count;
      row.ok = count > 0;

      // Many first-hit tracks are VIP-only; walk a few candidates so the matrix
      // measures the provider, not one unlucky song.
      const candidates = (response.result || []).slice(0, 4);
      row.tried = 0;
      for (const candidate of candidates) {
        row.tried = (row.tried as number) + 1;
        try {
          const resolved = await resolveTrackUrl(candidate);
          row.platform = resolved.platform || '';
          row.sampleTitle = `${candidate.title} - ${candidate.artist}`;
          if (await probePlayable(resolved.url)) {
            row.playable = true;
            row.sampleUrlHost = (() => {
              try {
                return new URL(resolved.url).host;
              } catch {
                return '';
              }
            })();
            break;
          }
        } catch (error) {
          row.lastResolveError = error instanceof Error ? error.message : String(error);
        }
      }
      if (row.playable === undefined) row.playable = false;
    } catch (error) {
      row.ok = false;
      row.count = 0;
      row.ms = Math.round(performance.now() - startedAt);
      row.error = error instanceof Error ? error.message : String(error);
    }
    sources.push(row);
  }

  const usable = sources.filter((row) => row.ok).length;
  const playable = sources.filter((row) => row.playable).length;
  return {
    ok: usable >= 4 && playable >= 2,
    usable,
    playable,
    checkedAt: new Date().toISOString(),
    keyword: '周杰伦',
    sources,
  };
}

interface RunStep {
  name: string;
  ok: boolean;
  detail?: string;
}

async function runE2E(): Promise<{ ok: boolean; steps: RunStep[]; screenshots: string[]; errors: string[] }> {
  const steps: RunStep[] = [];
  const screenshots: string[] = [];
  let sampleTracks: Track[] = [];

  async function step(name: string, fn: () => Promise<string | void>): Promise<void> {
    try {
      const detail = await fn();
      steps.push({ name, ok: true, detail: typeof detail === 'string' ? detail : undefined });
    } catch (error) {
      steps.push({
        name,
        ok: false,
        detail: error instanceof Error ? error.message : String(error),
      });
    }
  }

  await step('app-mounted', async () => {
    await waitFor(() => Boolean(document.querySelector('[data-testid="app-ready"]')), 8000, 'app mount');
    return 'app-ready present';
  });

  await step('home-screenshot', async () => {
    setTheme('dark');
    await sleep(350);
    const file = await shot('01-home');
    if (file) screenshots.push(file);
    return file || undefined;
  });

  await step('search-tracks', async () => {
    setSource('allmusic');
    setType('0');
    setKeyword('周杰伦');
    await runSearch(true);
    await waitFor(() => !searchState.loading && trackResults.value.length > 0, 30000, 'search results');
    await sleep(500);
    sampleTracks = [...(trackResults.value as Track[])];
    const file = await shot('02-search');
    if (file) screenshots.push(file);
    return `${trackResults.value.length} tracks`;
  });

  await step('play-track', async () => {
    const list = trackResults.value as Track[];
    if (!list.length) throw new Error('no tracks to play');
    let played = false;
    // Some catalogue entries are VIP-only; walk the first few results until a
    // real stream starts. This is also what a user would do.
    const attempts = Math.min(list.length, 8);
    for (let index = 0; index < attempts; index += 1) {
      playQueue(list, index);
      const started = await waitForPlaybackStart(12000);
      if (started) {
        played = true;
        break;
      }
    }
    if (!played) throw new Error(`no playable stream in first ${attempts} results`);
    await sleep(700);
    const file = await shot('03-playing');
    if (file) screenshots.push(file);
    const now = currentTrack.value;
    return `playing "${now?.title || '?'}" (${now?.source || '?'}) at ${audio.currentTime.toFixed(1)}s`;
  });

  await step('provider-failover-info', async () => {
    return `current src host: ${(() => {
      try {
        return new URL(audio.src).host;
      } catch {
        return audio.src.slice(0, 40);
      }
    })()}`;
  });

  await step('open-queue', async () => {
    setDrawer('queue');
    await sleep(400);
    if (!document.querySelector('[data-testid="queue-drawer"]')) throw new Error('queue drawer missing');
    const file = await shot('04-queue');
    if (file) screenshots.push(file);
    return file || undefined;
  });

  await step('open-lyrics', async () => {
    setDrawer('lyrics');
    await sleep(1800);
    if (!document.querySelector('[data-testid="lyrics-drawer"]')) throw new Error('lyrics drawer missing');
    const file = await shot('05-lyrics');
    if (file) screenshots.push(file);
    return file || undefined;
  });

  await step('light-theme', async () => {
    setTheme('light');
    await sleep(450);
    const file = await shot('06-light');
    if (file) screenshots.push(file);
    const applied = document.documentElement.dataset.theme === 'light';
    setTheme('dark');
    if (!applied) throw new Error('light theme was not applied');
    return 'light theme applied';
  });

  await step('history-view', async () => {
    uiState.drawer = null;
    // Play one more result so the history view has a few representative rows.
    const list = trackResults.value as Track[];
    if (list.length > 1) {
      playQueue(list, 1);
      try {
        await waitFor(() => audio.currentTime > 0.5, 15000, 'second track');
      } catch {
        // A VIP-only second track is fine; history still has the first one.
      }
    }
    await sleep(500);
    if (!historyState.entries.length) throw new Error('history is empty after playback');
    // Add a couple of rows for the visual regression shot; smoke runs on an
    // isolated profile so this never touches real history.
    for (const candidate of list.slice(1, 4)) {
      if (candidate) recordHistory(candidate);
    }
    navigate('history');
    await waitFor(
      () => Boolean(document.querySelector('[data-testid="history-view"]')),
      6000,
      'history view',
    );
    await sleep(700);
    const file = await shot('13-history');
    if (file) screenshots.push(file);
    return `${historyTracks.value.length} history entries`;
  });

  await step('playlist-search', async () => {
    uiState.drawer = null;
    setType('1');
    await runSearch(true);
    await waitFor(
      () => !searchState.loading && (playlistResults.value.length > 0 || searchState.error.length > 0),
      30000,
      'playlist results',
    );
    await sleep(400);
    const file = await shot('07-playlist-search');
    if (file) screenshots.push(file);
    return `${playlistResults.value.length} playlists`;
  });

  await step('open-playlist', async () => {
    uiState.drawer = null;
    const playlist = playlistResults.value[0];
    if (!playlist) throw new Error('no playlist result to open');
    openPlaylist({
      id: playlist.id,
      title: playlist.title,
      cover: playlist.cover_img_url,
      kind: 'online',
    });
    await sleep(2600);
    // Exercise the playlist favorite button path through the store.
    toggleFavoritePlaylist({
      id: playlist.id,
      title: playlist.title,
      cover_img_url: playlist.img_url || playlist.cover_img_url,
      author: playlist.author,
      count: playlist.count,
      source_url: playlist.source_url,
    });
    await sleep(300);
    const file = await shot('09-playlist');
    if (file) screenshots.push(file);
    return playlist.title;
  });

  await step('add-to-playlist-modal', async () => {
    const first = trackResults.value[0];
    setType('0');
    if (first) {
      openAddToPlaylist(first);
      await sleep(350);
      await shot('08-add-to-playlist');
      uiState.addTrackTarget = null;
    }
    return 'opened';
  });

  await step('discover-view', async () => {
    navigate('discover');
    await sleep(3000);
    const file = await shot('10-discover');
    if (file) screenshots.push(file);
    return document.querySelector('[data-testid="nav-discover"]') ? 'discover rendered' : 'missing';
  });

  await step('playlist-crud', async () => {
    const track = sampleTracks[0] || currentTrack.value;
    if (!track) throw new Error('no track available for playlist test');
    await createPlaylist('冒烟测试歌单', []);
    await loadMyPlaylists();
    const created = libraryState.myPlaylists.find((entry) => entry.info.title === '冒烟测试歌单');
    if (!created) throw new Error('playlist was not created');

    await addTrackToPlaylist(created.info.id, track);
    await loadMyPlaylists();
    let current = libraryState.myPlaylists.find((entry) => entry.info.id === created.info.id);
    if ((current?.tracks?.length || 0) !== 1) throw new Error('track was not added');

    await removeTrackFromPlaylist(created.info.id, track);
    await loadMyPlaylists();
    current = libraryState.myPlaylists.find((entry) => entry.info.id === created.info.id);
    if ((current?.tracks?.length || 0) !== 0) throw new Error('track was not removed');

    await addTrackToPlaylist(created.info.id, track);
    await renamePlaylist(created.info.id, '深夜循环');
    await loadMyPlaylists();
    if (!libraryState.myPlaylists.some((entry) => entry.info.title === '深夜循环')) {
      throw new Error('playlist rename failed');
    }
    return `playlist ${created.info.id} add/remove/rename ok`;
  });

  await step('favorite-track', async () => {
    const tracks = sampleTracks.length ? sampleTracks : (trackResults.value as Track[]);
    const first = tracks[0] || currentTrack.value;
    if (!first) throw new Error('no track to favorite');
    toggleFavorite(first);
    for (const candidate of tracks.slice(1, 4)) toggleFavorite(candidate);
    if (!libraryState.favorites.length) throw new Error('favorite track failed');
    return `${libraryState.favorites.length} favorite tracks`;
  });

  await step('favorites-view', async () => {
    navigate('favorites');
    await waitFor(
      () => Boolean(document.querySelector('[data-testid="favorites-view"]')),
      6000,
      'favorites view',
    );
    await sleep(600);
    const file = await shot('15-favorites');
    if (file) screenshots.push(file);
    if (!libraryState.favorites.length) throw new Error('favorites list empty');
    if (!libraryState.favoritePlaylists.length) throw new Error('favorite playlist missing');

    const tabs = Array.from(
      document.querySelectorAll<HTMLElement>('[data-testid="favorites-view"] .tab'),
    );
    const playlistTab = tabs.find((tab) => tab.textContent?.includes('歌单'));
    playlistTab?.click();
    await sleep(500);
    const playlistShot = await shot('16-favorites-playlists');
    if (playlistShot) screenshots.push(playlistShot);
    return `${libraryState.favorites.length} songs / ${libraryState.favoritePlaylists.length} playlists`;
  });

  await step('library-view', async () => {
    navigate('library');
    await waitFor(
      () => Boolean(document.querySelector('[data-testid="library-view"]')),
      6000,
      'library view',
    );
    await sleep(900);
    const file = await shot('11-library');
    if (file) screenshots.push(file);
    if (uiState.view !== 'library') throw new Error(`view is ${uiState.view}`);
    const hasPlaylist = Boolean(document.querySelector('[data-testid="library-view"]'));
    if (!hasPlaylist) throw new Error('library DOM missing');
    return 'library rendered';
  });

  await step('settings-view', async () => {
    // Remove the smoke playlist first so the settings screenshot shows a clean
    // sidebar, then verify deletion as part of the CRUD coverage.
    const target = libraryState.myPlaylists.find((entry) => entry.info.title === '深夜循环');
    if (target) await deletePlaylist(target.info.id);
    await loadMyPlaylists();
    if (libraryState.myPlaylists.some((entry) => entry.info.title === '深夜循环')) {
      throw new Error('playlist delete failed');
    }

    navigate('settings');
    await waitFor(
      () => Boolean(document.querySelector('[data-testid="settings-view"]')),
      6000,
      'settings view',
    );
    await sleep(700);
    const file = await shot('12-settings');
    if (file) screenshots.push(file);
    if (!document.body.innerText.includes('下载目录')) {
      throw new Error('download settings section missing');
    }
    const scroller = document.querySelector<HTMLElement>('main.content');
    if (scroller) scroller.scrollTop = scroller.scrollHeight;
    await sleep(500);
    const bottomShot = await shot('14-settings-download');
    if (bottomShot) screenshots.push(bottomShot);
    return 'settings rendered';
  });

  await step('download-track', async () => {
    const track = currentTrack.value || (trackResults.value as Track[])[0];
    if (!track) throw new Error('no track to download');
    const savedPath = await downloadTrack(track);
    if (!savedPath) throw new Error('download failed');
    return savedPath;
  });

  return {
    ok: steps.every((entry) => entry.ok),
    steps,
    screenshots,
    errors: smokeErrors,
  };
}

/**
 * Dev-only: exercise each provider's bootstrap_track directly (no failover) so
 * we can tell "no copyright" apart from "URL extraction broke".
 */
async function debugBootstrap(): Promise<unknown> {
  const engine = window.__L1_ENGINE__;
  if (!engine) return { error: 'engine missing' };
  const axiosGlobal = (window as unknown as { axios?: { interceptors: any } }).axios;
  const log: Array<Record<string, unknown>> = [];
  let requestId: number | undefined;
  let responseId: number | undefined;
  if (axiosGlobal) {
    requestId = axiosGlobal.interceptors.request.use((config: any) => {
      log.push({ kind: 'request', url: String(config.url || ''), method: config.method });
      return config;
    });
    responseId = axiosGlobal.interceptors.response.use(
      (response: any) => {
        log.push({
          kind: 'response',
          url: String(response.config?.url || ''),
          status: response.status,
          body: JSON.stringify(response.data).slice(0, 500),
        });
        return response;
      },
      (error: any) => {
        log.push({
          kind: 'error',
          url: String(error.config?.url || ''),
          status: error.response?.status,
          message: error.message,
        });
        return Promise.reject(error);
      },
    );
  }

  const results: Record<string, unknown> = {};
  try {
    for (const source of ['netease', 'qq', 'kuwo', 'migu', 'taihe', 'kugou', 'bilibili']) {
      try {
        const response = await engineSearch(source, { keywords: '晴天 周杰伦', page: 1, type: '0' });
        const first = response.result?.[0];
        if (!first) {
          results[source] = { count: 0 };
          continue;
        }
        const provider = (engine as unknown as {
          getProviderByItemId: (id: string) => {
            bootstrap_track: (
              track: Track,
              ok: (value: unknown) => void,
              fail: (value: unknown) => void,
            ) => void;
          };
        }).getProviderByItemId(first.id);
        const boot = await new Promise<Record<string, unknown>>((resolve) => {
          const timer = window.setTimeout(() => resolve({ timeout: true }), 12000);
          try {
            provider.bootstrap_track(
              first,
              (value) => {
                window.clearTimeout(timer);
                resolve({ ok: true, value: value as Record<string, unknown> });
              },
              (value) => {
                window.clearTimeout(timer);
                resolve({ ok: false, failure: value ?? null });
              },
            );
          } catch (error) {
            window.clearTimeout(timer);
            resolve({ ok: false, thrown: error instanceof Error ? error.message : String(error) });
          }
        });
        results[source] = {
          firstTitle: `${first.title} - ${first.artist}`,
          source: first.source,
          ...boot,
        };
      } catch (error) {
        results[source] = { error: error instanceof Error ? error.message : String(error) };
      }
    }
  } finally {
    if (axiosGlobal && requestId !== undefined) axiosGlobal.interceptors.request.eject(requestId);
    if (axiosGlobal && responseId !== undefined) axiosGlobal.interceptors.response.eject(responseId);
  }
  return { results, log };
}

/** Dev-only: exercise the download IPC against the currently playing track. */
async function testDownload(): Promise<unknown> {
  const track = currentTrack.value || (trackResults.value as Track[])[0];
  if (!track) return { ok: false, error: 'no track' };
  try {
    const resolved = await resolveTrackUrl(track);
    const result = await window.l1?.downloads.track({
      url: resolved.url,
      filename: `smoke-${Date.now()}.mp3`,
    });
    return { ok: Boolean(result && result.ok), path: result?.path, error: result?.error, url: resolved.url.slice(0, 120) };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

/** Mobile layout preview: phone-sized window, mobile CSS, core flows. */
async function runMobile(): Promise<{ ok: boolean; steps: RunStep[]; screenshots: string[] }> {
  const steps: RunStep[] = [];
  const screenshots: string[] = [];

  async function step(name: string, fn: () => Promise<string | void>): Promise<void> {
    try {
      const detail = await fn();
      steps.push({ name, ok: true, detail: typeof detail === 'string' ? detail : undefined });
    } catch (error) {
      steps.push({
        name,
        ok: false,
        detail: error instanceof Error ? error.message : String(error),
      });
    }
  }

  await step('mobile-home', async () => {
    setTheme('dark');
    await sleep(500);
    const file = await shot('m01-home');
    if (file) screenshots.push(file);
    const platform = document.documentElement.dataset.platform;
    if (platform !== 'mobile') throw new Error(`platform is ${platform}`);
    return platform;
  });

  await step('mobile-search', async () => {
    setSource('allmusic');
    setType('0');
    setKeyword('周杰伦');
    await runSearch(true);
    await waitFor(() => !searchState.loading && trackResults.value.length > 0, 30000, 'mobile search');
    await sleep(500);
    const file = await shot('m02-search');
    if (file) screenshots.push(file);
    return `${trackResults.value.length} tracks`;
  });

  await step('mobile-play', async () => {
    const list = trackResults.value as Track[];
    for (let index = 0; index < Math.min(list.length, 6); index += 1) {
      playQueue(list, index);
      if (await waitForPlaybackStart(12000)) {
        await sleep(500);
        const file = await shot('m03-player');
        if (file) screenshots.push(file);
        return `playing ${currentTrack.value?.title}`;
      }
    }
    throw new Error('no playable stream');
  });

  await step('mobile-settings', async () => {
    navigate('settings');
    await sleep(700);
    const file = await shot('m04-settings');
    if (file) screenshots.push(file);
    if (!document.querySelector('[data-testid="settings-view"]')) throw new Error('settings missing');
    return 'settings';
  });

  await step('mobile-favorites', async () => {
    const track = currentTrack.value || (trackResults.value as Track[])[0];
    if (track) toggleFavorite(track);
    navigate('favorites');
    await sleep(600);
    const file = await shot('m05-favorites');
    if (file) screenshots.push(file);
    return `${libraryState.favorites.length} favorite`;
  });

  await step('mobile-light', async () => {
    setTheme('light');
    await sleep(400);
    const file = await shot('m06-light');
    if (file) screenshots.push(file);
    setTheme('dark');
    return 'light theme';
  });

  return { ok: steps.every((entry) => entry.ok), steps, screenshots };
}

export function setupSmoke(): void {
  window.addEventListener('error', (event) => {
    smokeErrors.push(String(event.message));
  });
  window.addEventListener('unhandledrejection', (event) => {
    smokeErrors.push(String((event as PromiseRejectionEvent).reason));
  });

  window.__l1_smoke = {
    ready: true,
    providerMatrix,
    runE2E,
    runMobile,
    debugProviders,
    debugBootstrap,
    testDownload,
  };
}

/**
 * Dev-only: record outgoing axios traffic so provider regressions can be
 * diagnosed without a debugger. Exposed only when --smoke was passed.
 */
async function debugProviders(): Promise<unknown> {
  const axiosGlobal = (window as unknown as { axios?: { interceptors: any } }).axios;
  const log: Array<Record<string, unknown>> = [];
  let requestId: number | undefined;
  let responseId: number | undefined;
  if (axiosGlobal) {
    requestId = axiosGlobal.interceptors.request.use((config: any) => {
      log.push({
        kind: 'request',
        url: String(config.url || ''),
        method: config.method,
        data: typeof config.data === 'string' ? config.data.slice(0, 400) : config.data,
        contentType: config.headers && (config.headers['Content-Type'] || config.headers['content-type']),
      });
      return config;
    });
    responseId = axiosGlobal.interceptors.response.use(
      (response: any) => {
        log.push({
          kind: 'response',
          url: String(response.config?.url || ''),
          status: response.status,
          body: JSON.stringify(response.data).slice(0, 800),
        });
        return response;
      },
      (error: any) => {
        log.push({
          kind: 'error',
          url: String(error.config?.url || ''),
          status: error.response?.status,
          message: error.message,
          body: error.response ? JSON.stringify(error.response.data).slice(0, 400) : undefined,
        });
        return Promise.reject(error);
      },
    );
  }

  const summary: Record<string, unknown> = {};
  try {
    for (const source of ['netease', 'qq', 'kuwo', 'migu', 'taihe']) {
      try {
        const response = await engineSearch(source, { keywords: '周杰伦', page: 1, type: '0' });
        const first = response.result?.[0];
        const detail: Record<string, unknown> = {
          count: response.result?.length || 0,
          total: response.total,
          firstTitle: first ? `${first.title} - ${first.artist}` : null,
        };
        if (first) {
          try {
            const resolved = await resolveTrackUrl(first);
            detail.url = resolved.url.slice(0, 220);
            detail.platform = resolved.platform;
            detail.rangeProbe = await probeUrl(resolved.url);
            try {
              const plain = await fetch(resolved.url);
              detail.plainStatus = plain.status;
            } catch (error) {
              detail.plainError = error instanceof Error ? error.message : String(error);
            }
          } catch (error) {
            detail.resolveError = error instanceof Error ? error.message : String(error);
          }
        }
        summary[source] = detail;
      } catch (error) {
        summary[source] = { error: error instanceof Error ? error.message : String(error) };
      }
    }
  } finally {
    if (axiosGlobal && requestId !== undefined) axiosGlobal.interceptors.request.eject(requestId);
    if (axiosGlobal && responseId !== undefined) axiosGlobal.interceptors.response.eject(responseId);
  }
  return { summary, log };
}

