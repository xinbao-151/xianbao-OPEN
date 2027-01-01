import { reactive, watch } from 'vue';
import type { AppSettings, ProxyConfig, SourceName } from '@/types';
import { DISCOVER_SOURCES } from '@/engine/format';

const STORAGE_KEY = 'll.settings';

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  defaultSource: 'netease',
  autoFailover: true,
  failoverOrder: ['kuwo', 'qq', 'migu'],
  proxy: { mode: 'system' },
  closeToTray: true,
};

function readSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    const merged = {
      ...DEFAULT_SETTINGS,
      ...parsed,
      proxy: { ...DEFAULT_SETTINGS.proxy, ...(parsed.proxy || {}) },
      failoverOrder: Array.isArray(parsed.failoverOrder)
        ? (parsed.failoverOrder.filter(Boolean) as SourceName[])
        : [...DEFAULT_SETTINGS.failoverOrder],
    };
    // The discover page needs a concrete, playlist-capable source.
    if (!DISCOVER_SOURCES.some((source) => source.id === merged.defaultSource)) {
      merged.defaultSource = 'netease';
    }
    return merged;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export const settingsState = reactive<AppSettings>(readSettings());

export function applyTheme(): void {
  document.documentElement.dataset.theme = settingsState.theme;
  document.documentElement.style.colorScheme = settingsState.theme;
}

/** The reused engine reads these two localStorage keys when failing over. */
export function syncEngineSettings(): void {
  localStorage.setItem('enable_auto_choose_source', JSON.stringify(settingsState.autoFailover));
  localStorage.setItem(
    'auto_choose_source_list',
    JSON.stringify(settingsState.failoverOrder.length ? settingsState.failoverOrder : ['kuwo']),
  );
}

export function saveSettings(): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settingsState));
  syncEngineSettings();
}

export function setTheme(theme: 'dark' | 'light'): void {
  settingsState.theme = theme;
  applyTheme();
  saveSettings();
}

export function toggleTheme(): void {
  setTheme(settingsState.theme === 'dark' ? 'light' : 'dark');
}

export async function applyProxySettings(): Promise<void> {
  if (!window.l1) return;
  await window.l1.proxy.set({
    mode: settingsState.proxy.mode,
    host: settingsState.proxy.host,
    port: settingsState.proxy.port,
  });
}

export function setProxy(proxy: ProxyConfig): void {
  settingsState.proxy = proxy;
  saveSettings();
  void applyProxySettings();
}

export function initSettings(): void {
  applyTheme();
  syncEngineSettings();
  void applyProxySettings();
  watch(
    () => settingsState,
    () => saveSettings(),
    { deep: true },
  );
}
