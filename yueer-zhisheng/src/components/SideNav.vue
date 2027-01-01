<script setup lang="ts">
import { onMounted, ref } from 'vue';
import Icon from './Icon.vue';
import CoverArt from './CoverArt.vue';
import { libraryState, loadMyPlaylists, createPlaylist } from '@/stores/library';
import { navigate, openPlaylist, uiState, toast } from '@/stores/ui';
import { settingsState, toggleTheme } from '@/stores/settings';

const creating = ref(false);
const newName = ref('');

onMounted(() => {
  void loadMyPlaylists();
});

const NAV = [
  { id: 'home', label: '搜索', icon: 'search' },
  { id: 'discover', label: '发现', icon: 'compass' },
  { id: 'history', label: '历史播放', icon: 'clock' },
  { id: 'favorites', label: '我的收藏', icon: 'heart' },
  { id: 'library', label: '我的音乐', icon: 'library' },
  { id: 'settings', label: '设置', icon: 'settings' },
] as const;

function openMyPlaylist(playlistId: string, title: string, cover?: string): void {
  openPlaylist({ id: playlistId, title, cover, kind: 'mine' });
}

async function submitNewPlaylist(): Promise<void> {
  const name = newName.value.trim();
  if (!name) {
    creating.value = false;
    return;
  }
  try {
    await createPlaylist(name, []);
    creating.value = false;
    newName.value = '';
  } catch (error) {
    toast(error instanceof Error ? error.message : '创建失败', 'error');
  }
}
</script>

<template>
  <aside class="sidebar">
    <nav class="nav-list">
      <button
        v-for="item in NAV"
        :key="item.id"
        class="nav-item"
        :class="{ 'is-active': uiState.view === item.id }"
        :data-testid="`nav-${item.id}`"
        @click="navigate(item.id)"
      >
        <Icon :name="item.icon" :size="18" />
        <span>{{ item.label }}</span>
      </button>
    </nav>

    <div class="section-head">
      <span>歌单</span>
      <button class="icon-btn small" title="新建歌单" @click="creating = !creating">
        <Icon :name="creating ? 'close' : 'plus'" :size="14" />
      </button>
    </div>

    <form v-if="creating" class="create-form" @submit.prevent="submitNewPlaylist">
      <input
        v-model="newName"
        class="text-input"
        placeholder="歌单名称，回车创建"
        autofocus
        @keydown.esc="creating = false"
      />
    </form>

    <div class="playlist-scroll">
      <div v-if="libraryState.loading && !libraryState.myPlaylists.length" class="playlist-skeleton">
        <div v-for="row in 4" :key="row" class="skeleton" style="height: 34px" />
      </div>

      <button
        v-for="playlist in libraryState.myPlaylists"
        :key="playlist.info.id"
        class="playlist-item"
        :class="{ 'is-active': uiState.view === 'playlist' && uiState.playlist?.id === playlist.info.id }"
        @click="openMyPlaylist(playlist.info.id, playlist.info.title, playlist.info.cover_img_url)"
      >
        <CoverArt :src="playlist.info.cover_img_url" :seed="playlist.info.id" :size="26" radius="7px" />
        <span class="playlist-name">{{ playlist.info.title }}</span>
        <span class="count">{{ playlist.tracks?.length ?? 0 }}</span>
      </button>

      <p v-if="!libraryState.loading && !libraryState.myPlaylists.length" class="empty-hint">
        还没有歌单
      </p>
    </div>

    <div class="sidebar-footer">
      <button class="theme-toggle" :title="settingsState.theme === 'dark' ? '切换浅色' : '切换深色'" @click="toggleTheme()">
        <Icon :name="settingsState.theme === 'dark' ? 'sun' : 'moon'" :size="15" />
        <span>{{ settingsState.theme === 'dark' ? '浅色模式' : '深色模式' }}</span>
      </button>
    </div>
  </aside>
</template>

<style scoped>
.sidebar {
  width: var(--sidebar-w);
  flex: none;
  display: flex;
  flex-direction: column;
  border-right: 1px solid var(--line);
  background: var(--bg-2);
  padding: 14px 10px 10px;
  min-height: 0;
}

.nav-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 11px;
  height: 38px;
  padding: 0 12px;
  border-radius: 10px;
  color: var(--text-2);
  font-size: 13.5px;
  font-weight: 500;
  transition: background var(--dur) var(--ease), color var(--dur) var(--ease);
  text-align: left;
}

.nav-item:hover {
  background: var(--hover);
  color: var(--text);
}

.nav-item.is-active {
  color: var(--text);
  background: var(--elev-2);
  box-shadow: inset 0 0 0 1px var(--line);
}

.nav-item.is-active :deep(svg) {
  color: var(--accent);
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 18px 4px 8px 12px;
  font-size: 11px;
  letter-spacing: 0.06em;
  color: var(--text-3);
  text-transform: uppercase;
}

.icon-btn.small {
  width: 24px;
  height: 24px;
  border-radius: 7px;
}

.create-form {
  padding: 2px 4px 8px;
}

.create-form .text-input {
  height: 32px;
  font-size: 12.5px;
}

.playlist-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 2px 2px 6px;
}

.playlist-skeleton {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 4px;
}

.playlist-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 5px 8px;
  border-radius: 9px;
  color: var(--text-2);
  font-size: 12.5px;
  text-align: left;
  transition: background var(--dur) var(--ease), color var(--dur) var(--ease);
}

.playlist-item:hover {
  background: var(--hover);
  color: var(--text);
}

.playlist-item.is-active {
  background: var(--elev-2);
  color: var(--text);
}

.playlist-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.count {
  font-size: 11px;
  color: var(--text-3);
  font-variant-numeric: tabular-nums;
}

.empty-hint {
  margin: 8px 6px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--text-3);
}

.sidebar-footer {
  padding-top: 8px;
  margin-top: 4px;
  border-top: 1px solid var(--line);
}

.theme-toggle {
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  height: 34px;
  padding: 0 12px;
  border-radius: 9px;
  color: var(--text-3);
  font-size: 12.5px;
}

.theme-toggle:hover {
  background: var(--hover);
  color: var(--text);
}
</style>
