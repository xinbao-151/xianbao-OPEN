import type { L1Bridge, L1Cookie } from '@/types/global';

const COOKIE_KEY = 'll.cookie-jar';

interface StoredCookie {
  url: string;
  name: string;
  value: string;
  expirationDate?: number;
}

function readJar(): StoredCookie[] {
  try {
    const raw = localStorage.getItem(COOKIE_KEY);
    return raw ? (JSON.parse(raw) as StoredCookie[]) : [];
  } catch {
    return [];
  }
}

let jar: StoredCookie[] = readJar();

function persistJar(): void {
  try {
    localStorage.setItem(COOKIE_KEY, JSON.stringify(jar));
  } catch {
    // ignore quota errors
  }
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
}

function cookieHeader(url: string): string {
  const host = hostOf(url);
  if (!host) return '';
  const now = Date.now() / 1000;
  const pairs = jar
    .filter((entry) => {
      const entryHost = hostOf(entry.url);
      const matches = host === entryHost || host.endsWith(`.${entryHost}`);
      const alive = !entry.expirationDate || entry.expirationDate > now;
      return matches && alive && entry.value;
    })
    .map((entry) => `${entry.name}=${entry.value}`);
  return pairs.join('; ');
}

function cookieFrom(url: string): L1Cookie | null {
  const host = hostOf(url);
  const now = Date.now() / 1000;
  const hit = jar.find(
    (entry) =>
      (host === hostOf(entry.url) || host.endsWith(`.${hostOf(entry.url)}`))
      && (!entry.expirationDate || entry.expirationDate > now),
  );
  if (!hit) return null;
  return { name: hit.name, value: hit.value, domain: hostOf(hit.url), path: '/' };
}

export function isNativeMobile(): boolean {
  const capacitor = (window as unknown as {
    Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string };
  }).Capacitor;
  return Boolean(capacitor?.isNativePlatform?.());
}

export function isMobilePreview(): boolean {
  return new URLSearchParams(window.location.search).get('mobile') === '1';
}

function createWebBridge(platform: string): L1Bridge {
  const noop = async () => undefined;
  return {
    platform,
    isSmoke: false,
    smokeMode: null,
    shotDir: null,
    app: {
      info: async () => ({
        version: __APP_VERSION__,
        name: '悦耳之声',
        electron: '',
        chrome: '',
        packaged: false,
      }),
      setNowPlaying: async () => true,
      quit: noop,
      minimizeToTray: noop,
    },
    win: {
      minimize: noop,
      toggleMaximize: async () => false,
      close: noop,
      isMaximized: async () => false,
      onMaximizeChange: () => () => undefined,
    },
    cookies: {
      get: async (url, name) => {
        const cookie = cookieFrom(url);
        if (!cookie) return null;
        return name && cookie.name !== name ? null : cookie;
      },
      set: async (cookie) => {
        jar = jar.filter((entry) => !(entry.name === cookie.name && hostOf(entry.url) === hostOf(cookie.url)));
        jar.push({
          url: cookie.url,
          name: cookie.name,
          value: cookie.value,
          expirationDate: cookie.expirationDate,
        });
        persistJar();
        return true;
      },
      remove: async (url, name) => {
        jar = jar.filter((entry) => !(entry.name === name && hostOf(entry.url) === hostOf(url)));
        persistJar();
        return true;
      },
    },
    dialog: {
      openAudioFiles: async () => [],
    },
    downloads: {
      track: async (payload) => {
        try {
          const response = await fetch(payload.url);
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const blob = await response.blob();
          const anchor = document.createElement('a');
          anchor.href = URL.createObjectURL(blob);
          anchor.download = payload.filename;
          document.body.appendChild(anchor);
          anchor.click();
          anchor.remove();
          setTimeout(() => URL.revokeObjectURL(anchor.href), 10000);
          return { ok: true, path: payload.filename };
        } catch (error) {
          return { ok: false, error: error instanceof Error ? error.message : '下载失败' };
        }
      },
      dir: async () => '',
      openFolder: async () => '',
    },
    shell: {
      openExternal: async (url) => {
        window.open(url, '_blank', 'noopener');
        return true;
      },
      showItemInFolder: async () => false,
    },
    proxy: {
      get: async () => ({ mode: 'system' }),
      set: async () => undefined,
    },
    store: {
      get: async (key) => localStorage.getItem(key),
      set: async (key, value) => {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
      },
    },
    onMediaKey: () => () => undefined,
    smokeShot: async () => null,
  };
}

function installCookieHeaderInterceptor(): void {
  const axiosGlobal = (window as unknown as { axios?: { interceptors?: any } }).axios;
  if (!axiosGlobal?.interceptors) return;
  axiosGlobal.interceptors.request.use((config: any) => {
    const url = String(config.url || '');
    if (/^https?:/i.test(url)) {
      const header = cookieHeader(url);
      if (header) {
        config.headers = config.headers || {};
        config.headers.Cookie = header;
      }
    }
    return config;
  });
}

/**
 * Installs a browser/Capacitor bridge when the Electron preload is absent and
 * marks the document so CSS can switch to the mobile layout.
 */
export function setupPlatform(): void {
  const native = isNativeMobile();
  const preview = isMobilePreview();
  const mobile = native || preview;

  document.documentElement.dataset.platform = mobile ? 'mobile' : 'desktop';

  if (!window.l1) {
    window.l1 = createWebBridge(native ? 'android' : 'web');
  }
  if (native) installCookieHeaderInterceptor();
}
