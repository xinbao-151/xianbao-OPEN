<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import type { SourceName } from '@/types';
import Icon from '@/components/Icon.vue';
import SourceChips from '@/components/SourceChips.vue';
import {
  applyProxySettings,
  saveSettings,
  setProxy,
  setTheme,
  settingsState,
} from '@/stores/settings';
import { clearRecent } from '@/stores/search';
import { clearLocalMusic, libraryState } from '@/stores/library';
import { downloadsFolder, openDownloadsFolder } from '@/stores/downloads';
import { DISCOVER_SOURCES, sourceMeta, SEARCH_SOURCES } from '@/engine/format';
import { search as engineSearch, resolveTrackUrl } from '@/engine/media';
import { probePlayable } from '@/engine/playback';
import { toast } from '@/stores/ui';

interface SourceCheck {
  source: string;
  status: 'idle' | 'running' | 'ok' | 'fail';
  count: number;
  ms: number;
  playable?: boolean;
  error?: string;
}

const appInfo = reactive({
  version: '1.0.0',
  electron: '-',
  chrome: '-',
  packaged: false,
});

const checks = ref<SourceCheck[]>([]);
const checking = ref(false);
const downloadDir = ref('');
const proxyHost = ref(settingsState.proxy.host || '127.0.0.1');
const proxyPort = ref(String(settingsState.proxy.port || 7890));

const lyricCacheSize = ref(0);
const localCount = computed(() => libraryState.localPlaylist.tracks.length);
const failoverCandidates = computed(() => {
  const prioritized = settingsState.failoverOrder
    .map((id) => SEARCH_SOURCES.find((source) => source.id === id))
    .filter((source): source is (typeof SEARCH_SOURCES)[number] => Boolean(source));
  const rest = SEARCH_SOURCES.filter((source) => !settingsState.failoverOrder.includes(source.id));
  return [...prioritized, ...rest];
});

onMounted(async () => {
  const info = await window.l1?.app.info();
  if (info) {
    appInfo.version = info.version;
    appInfo.electron = info.electron;
    appInfo.chrome = info.chrome;
    appInfo.packaged = info.packaged;
  }
  downloadDir.value = await downloadsFolder();
  refreshCacheSize();
});

function refreshCacheSize(): void {
  let size = 0;
  for (let i = 0; i < localStorage.length; i += 1) {
    const key = localStorage.key(i);
    if (key?.startsWith('ll.lyric.')) size += 1;
  }
  lyricCacheSize.value = size;
}

function updateTheme(theme: 'dark' | 'light'): void {
  setTheme(theme);
}

function updateDefaultSource(source: string): void {
  settingsState.defaultSource = source as SourceName;
  saveSettings();
}

function toggleFailoverSource(source: SourceName): void {
  const index = settingsState.failoverOrder.indexOf(source);
  if (index >= 0) settingsState.failoverOrder.splice(index, 1);
  else settingsState.failoverOrder.push(source);
  saveSettings();
}

function isFailoverSource(source: SourceName): boolean {
  return settingsState.failoverOrder.includes(source);
}

function setProxyMode(mode: 'system' | 'direct' | 'fixed'): void {
  settingsState.proxy = { ...settingsState.proxy, mode };
  saveSettings();
  void applyProxySettings();
}

async function saveProxy(): Promise<void> {
  const port = Number(proxyPort.value) || 7890;
  setProxy({ mode: settingsState.proxy.mode, host: proxyHost.value.trim(), port });
  await applyProxySettings();
  toast('代理设置已应用', 'success');
}

function clearLyricCache(): void {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i += 1) {
    const key = localStorage.key(i);
    if (key?.startsWith('ll.lyric.')) keys.push(key);
  }
  keys.forEach((key) => localStorage.removeItem(key));
  refreshCacheSize();
  toast(`已清理 ${keys.length} 条歌词缓存`, 'success');
}

async function runSelfCheck(): Promise<void> {
  if (checking.value) return;
  checking.value = true;
  checks.value = SEARCH_SOURCES.map((source) => ({
    source: source.id,
    status: 'idle',
    count: 0,
    ms: 0,
  }));

  for (const check of checks.value) {
    check.status = 'running';
    const started = performance.now();
    try {
      const response = await engineSearch(check.source, { keywords: '周杰伦', page: 1, type: '0' });
      check.ms = Math.round(performance.now() - started);
      check.count = response.result?.length || 0;
      check.status = check.count > 0 ? 'ok' : 'fail';
      if (check.status === 'fail') check.error = '未返回结果';
      const first = response.result?.[0];
      if (first) {
        try {
          const resolved = await resolveTrackUrl(first);
          check.playable = await probePlayable(resolved.url);
        } catch {
          check.playable = false;
        }
      }
    } catch (error) {
      check.ms = Math.round(performance.now() - started);
      check.status = 'fail';
      check.error = error instanceof Error ? error.message : '请求失败';
    }
  }
  checking.value = false;
  const usable = checks.value.filter((check) => check.status === 'ok').length;
  toast(`检测完成：${usable} / ${checks.value.length} 个音源可用`, usable ? 'success' : 'error');
}

function openExternal(url: string): void {
  void window.l1?.shell.openExternal(url);
}

const themeOptions = [
  { id: 'dark', label: '深色', hint: '默认，适合夜间' },
  { id: 'light', label: '浅色', hint: '明亮清爽' },
] as const;

const proxyOptions = [
  { id: 'system', label: '跟随系统' },
  { id: 'direct', label: '直连' },
  { id: 'fixed', label: '自定义代理' },
] as const;
</script>

<template>
  <div class="settings" data-testid="settings-view">
    <header class="page-head">
      <div>
        <h1>设置</h1>
        <p class="sub">外观、播放行为、网络与音源状态</p>
      </div>
    </header>

    <section class="panel">
      <div class="panel-head">
        <h2>外观</h2>
        <span class="hint">主题会跟随设置保存</span>
      </div>
      <div class="segmented theme-segmented">
        <button
          v-for="option in themeOptions"
          :key="option.id"
          class="seg-btn"
          :class="{ 'is-active': settingsState.theme === option.id }"
          @click="updateTheme(option.id)"
        >
          <span class="swatch-dot" :class="`swatch-${option.id}`" />
          {{ option.label }}
        </button>
      </div>
    </section>

    <section class="panel">
      <div class="panel-head">
        <h2>播放</h2>
        <span class="hint">默认音源用于「发现」页</span>
      </div>
      <div class="field">
        <div class="field-label">
          <span>默认音源</span>
          <span class="muted">打开发现页时优先展示</span>
        </div>
        <SourceChips
          :model-value="settingsState.defaultSource"
          :sources="DISCOVER_SOURCES"
          :include-all="false"
          compact
          @update:model-value="updateDefaultSource"
        />
      </div>

      <div class="field row">
        <div class="field-label">
          <span>自动换源</span>
          <span class="muted">当前音源没有版权时，按顺序尝试其他平台</span>
        </div>
        <button
          class="switch"
          :class="{ 'is-on': settingsState.autoFailover }"
          :aria-checked="settingsState.autoFailover"
          role="switch"
          @click="settingsState.autoFailover = !settingsState.autoFailover; saveSettings()"
        />
      </div>

      <div class="field">
        <div class="field-label">
          <span>换源优先级</span>
          <span class="muted">点击开启/关闭，顺序按列表从左到右</span>
        </div>
        <div class="failover-list">
          <button
            v-for="source in failoverCandidates"
            :key="source.id"
            class="chip"
            :class="{ 'is-active': isFailoverSource(source.id) }"
            @click="toggleFailoverSource(source.id)"
          >
            <i class="dot" :style="{ background: source.color }" />
            {{ sourceMeta(source.id).short }}
            <span v-if="isFailoverSource(source.id)" class="order">{{ settingsState.failoverOrder.indexOf(source.id) + 1 }}</span>
          </button>
        </div>
      </div>
    </section>

    <section class="panel">
      <div class="panel-head">
        <h2>网络</h2>
        <span class="hint">部分音源在特定网络下需要代理</span>
      </div>
      <div class="segmented">
        <button
          v-for="option in proxyOptions"
          :key="option.id"
          class="seg-btn"
          :class="{ 'is-active': settingsState.proxy.mode === option.id }"
          @click="setProxyMode(option.id)"
        >
          {{ option.label }}
        </button>
      </div>
      <div v-if="settingsState.proxy.mode === 'fixed'" class="proxy-form">
        <input v-model="proxyHost" class="text-input" placeholder="127.0.0.1" />
        <input v-model="proxyPort" class="text-input" placeholder="7890" inputmode="numeric" />
        <button class="btn btn-primary" @click="saveProxy()">应用</button>
      </div>
      <p class="hint-line">修改后立即生效，无需重启。</p>
    </section>

    <section class="panel">
      <div class="panel-head">
        <h2>音源自检</h2>
        <button class="btn" :disabled="checking" @click="runSelfCheck()">
          <Icon v-if="checking" name="loader" :size="14" class="spin" />
          {{ checking ? '检测中…' : '开始检测' }}
        </button>
      </div>
      <p class="hint-line">用同一个关键词依次请求各音源，并尝试解析首个结果的可播放地址。</p>
      <div v-if="checks.length" class="check-list">
        <div v-for="check in checks" :key="check.source" class="check-row">
          <span class="dot" :style="{ background: sourceMeta(check.source).color }" />
          <span class="check-name">{{ sourceMeta(check.source).label }}</span>
          <span class="check-state" :class="`state-${check.status}`">
            {{ check.status === 'running' ? '检测中' : check.status === 'ok' ? `${check.count} 条结果` : '不可用' }}
          </span>
          <span class="check-ms">{{ check.ms ? `${check.ms} ms` : '' }}</span>
          <span class="check-play" :class="{ ok: check.playable }">
            {{ check.playable === undefined ? '' : check.playable ? '可播放' : '不可播放' }}
          </span>
          <span v-if="check.error" class="check-error">{{ check.error }}</span>
        </div>
      </div>
    </section>

    <section class="panel">
      <div class="panel-head">
        <h2>下载</h2>
        <span class="hint">播放栏下载按钮 / 歌曲右键菜单</span>
      </div>
      <div class="storage-row">
        <div class="storage-info">
          <strong>下载目录</strong>
          <span class="muted path" :title="downloadDir">{{ downloadDir || '音乐/悦耳之声' }}</span>
        </div>
        <button class="btn btn-ghost" @click="openDownloadsFolder()">打开</button>
      </div>
      <p class="hint-line">下载的文件会按「歌手 - 歌名.扩展名」命名，自动去重。</p>
    </section>

    <section class="panel">
      <div class="panel-head">
        <h2>存储</h2>
      </div>
      <div class="storage-row">
        <div class="storage-info">
          <strong>歌词缓存</strong>
          <span class="muted">{{ lyricCacheSize }} 条</span>
        </div>
        <button class="btn btn-ghost" @click="clearLyricCache()">清理</button>
      </div>
      <div class="storage-row">
        <div class="storage-info">
          <strong>本地音乐索引</strong>
          <span class="muted">{{ localCount }} 首</span>
        </div>
        <button class="btn btn-ghost" :disabled="!localCount" @click="clearLocalMusic()">清空</button>
      </div>
      <div class="storage-row">
        <div class="storage-info">
          <strong>搜索历史</strong>
          <span class="muted">最近关键词</span>
        </div>
        <button class="btn btn-ghost" @click="clearRecent()">清空</button>
      </div>
    </section>

    <section class="panel about">
      <div class="panel-head">
        <h2>关于</h2>
        <span class="hint">v{{ appInfo.version }}</span>
      </div>
      <p class="about-text">
        悦耳之声 是一个基于
        <button class="link" @click="openExternal('https://github.com/listen1/listen1_chrome_extension')">
          Listen 1
        </button>
        音源引擎重写的桌面播放器，界面与交互为全新实现，音源解析代码遵循上游 MIT 许可。
      </p>
      <div class="about-grid">
        <div><span class="muted">Electron</span><strong>{{ appInfo.electron }}</strong></div>
        <div><span class="muted">Chromium</span><strong>{{ appInfo.chrome }}</strong></div>
        <div><span class="muted">运行方式</span><strong>{{ appInfo.packaged ? '打包版' : '开发模式' }}</strong></div>
        <div><span class="muted">引擎版本</span><strong>Listen 1 2.33.0</strong></div>
      </div>
      <div class="about-links">
        <button class="btn btn-ghost" @click="openExternal('https://github.com/listen1/listen1_desktop')">
          <Icon name="external" :size="14" /> 上游项目
        </button>
        <button class="btn btn-ghost" @click="openExternal('https://github.com/listen1/listen1_chrome_extension')">
          <Icon name="external" :size="14" /> 音源引擎
        </button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.settings {
  max-width: 820px;
  margin: 0 auto;
  padding: 24px 30px 48px;
}

.page-head {
  margin-bottom: 18px;
}

h1 {
  margin: 0 0 5px;
  font-size: 23px;
  letter-spacing: -0.02em;
  font-weight: 700;
}

.sub {
  margin: 0;
  font-size: 12px;
  color: var(--text-3);
}

.panel {
  padding: 16px 18px;
  border-radius: 14px;
  border: 1px solid var(--line);
  background: var(--elev);
  margin-bottom: 12px;
}

.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.panel-head h2 {
  margin: 0;
  font-size: 13.5px;
  font-weight: 650;
}

.hint {
  font-size: 11px;
  color: var(--text-3);
}

.theme-segmented {
  margin: 0;
}

.swatch-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 1px solid var(--line-strong);
  flex: none;
}

.swatch-dark {
  background: linear-gradient(135deg, #0b0d12 45%, #2a3348 45%);
}

.swatch-light {
  background: linear-gradient(135deg, #ffffff 45%, #cfd6e4 45%);
}

.field {
  padding: 12px 0;
  border-top: 1px solid var(--line);
}

.field:first-of-type {
  border-top: none;
  padding-top: 0;
}

.field.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.field-label {
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 12.5px;
  margin-bottom: 9px;
}

.field.row .field-label {
  margin-bottom: 0;
}

.field-label .muted {
  font-size: 11px;
}

.failover-list {
  display: flex;
  gap: 7px;
  flex-wrap: wrap;
}

.failover-list .dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}

.failover-list .order {
  font-size: 9.5px;
  min-width: 13px;
  height: 13px;
  display: grid;
  place-items: center;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  color: var(--text-3);
}

.failover-list .chip.is-active .order {
  background: rgba(124, 92, 255, 0.25);
  color: var(--text);
}

.segmented {
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border-radius: 10px;
  background: var(--bg-2);
  border: 1px solid var(--line);
  width: fit-content;
}

.seg-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  padding: 0 14px;
  border-radius: 8px;
  font-size: 12px;
  color: var(--text-3);
}

.seg-btn.is-active {
  color: var(--text);
  background: var(--hover);
  box-shadow: inset 0 0 0 1px var(--line);
}

.proxy-form {
  display: flex;
  gap: 8px;
  margin-top: 12px;
  max-width: 520px;
}

.proxy-form .text-input {
  flex: 1;
}

.proxy-form .text-input:nth-child(2) {
  max-width: 110px;
}

.proxy-form .btn {
  height: 38px;
}

.hint-line {
  margin: 10px 0 0;
  font-size: 11px;
  color: var(--text-3);
}

.check-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-top: 10px;
}

.check-row {
  display: grid;
  grid-template-columns: 8px 110px 1fr 70px 70px;
  align-items: center;
  gap: 10px;
  height: 34px;
  padding: 0 8px;
  border-radius: 8px;
  font-size: 12px;
}

.check-row:hover {
  background: var(--hover);
}

.check-row .dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}

.check-state {
  color: var(--text-3);
  font-size: 11.5px;
}

.state-ok {
  color: var(--success);
}

.state-fail {
  color: #fca5a5;
}

.check-ms {
  font-size: 10.5px;
  color: var(--text-3);
  font-variant-numeric: tabular-nums;
  text-align: right;
}

.check-play {
  font-size: 10.5px;
  color: var(--text-3);
  text-align: right;
}

.check-play.ok {
  color: var(--success);
}

.check-error {
  grid-column: 2 / -1;
  font-size: 10.5px;
  color: #fca5a5;
  padding-bottom: 4px;
}

.storage-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 10px 0;
  border-top: 1px solid var(--line);
}

.storage-row:first-of-type {
  border-top: none;
  padding-top: 0;
}

.storage-info {
  display: flex;
  align-items: baseline;
  gap: 10px;
  font-size: 12.5px;
}

.storage-info .muted {
  font-size: 11px;
}

.storage-info .path {
  max-width: 360px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.about-text {
  margin: 0 0 14px;
  font-size: 12.5px;
  line-height: 1.75;
  color: var(--text-2);
}

.link {
  color: var(--accent);
  text-decoration: underline;
  text-underline-offset: 2px;
}

.about-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 10px;
  margin-bottom: 14px;
}

.about-grid > div {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--bg-2);
  border: 1px solid var(--line);
  font-size: 12.5px;
}

.about-grid .muted {
  font-size: 10.5px;
}

.about-links {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
</style>
