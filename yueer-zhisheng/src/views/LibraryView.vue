<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import type { Track } from '@/types';
import Icon from '@/components/Icon.vue';
import CoverArt from '@/components/CoverArt.vue';
import TrackList from '@/components/TrackList.vue';
import EmptyState from '@/components/EmptyState.vue';
import {
  clearLocalMusic,
  createPlaylist,
  deletePlaylist,
  importLocalFiles,
  libraryState,
  loadMyPlaylists,
  removeLocalTrack,
  renamePlaylist,
} from '@/stores/library';
import { openPlaylist, toast } from '@/stores/ui';

type TabId = 'playlists' | 'local';
const tab = ref<TabId>('playlists');
const creating = ref(false);
const newName = ref('');
const editingId = ref('');
const editingName = ref('');

const TABS: Array<{ id: TabId; label: string }> = [
  { id: 'playlists', label: '我的歌单' },
  { id: 'local', label: '本地音乐' },
];

const localTracks = computed(() => libraryState.localPlaylist.tracks);

onMounted(() => {
  void loadMyPlaylists();
});

async function submitCreate(): Promise<void> {
  const name = newName.value.trim();
  if (!name) {
    creating.value = false;
    return;
  }
  await createPlaylist(name, []);
  newName.value = '';
  creating.value = false;
}

function open(playlistId: string, title: string, cover?: string): void {
  openPlaylist({ id: playlistId, title, cover, kind: 'mine' });
}

function startRename(playlistId: string, title: string): void {
  editingId.value = playlistId;
  editingName.value = title;
}

async function commitRename(): Promise<void> {
  const id = editingId.value;
  const name = editingName.value.trim();
  editingId.value = '';
  if (!id || !name) return;
  await renamePlaylist(id, name);
  toast('已重命名', 'success');
}

async function onDelete(playlistId: string, title: string): Promise<void> {
  if (!window.confirm(`确定删除歌单「${title}」吗？`)) return;
  await deletePlaylist(playlistId);
}

async function importFiles(): Promise<void> {
  const files = await window.l1?.dialog.openAudioFiles();
  if (files?.length) importLocalFiles(files);
}

function removeLocal(track: Track): void {
  removeLocalTrack(track.id);
}
</script>

<template>
  <div class="library" data-testid="library-view">
    <header class="page-head">
      <div>
        <h1>我的音乐</h1>
        <p class="sub">本地歌单与本地文件</p>
      </div>
      <div class="head-actions">
        <button v-if="tab === 'playlists'" class="btn btn-primary" @click="creating = !creating">
          <Icon name="plus" :size="15" />
          新建歌单
        </button>
        <button v-if="tab === 'local'" class="btn btn-primary" @click="importFiles()">
          <Icon name="folder-plus" :size="15" />
          导入本地文件
        </button>
        <button
          v-if="tab === 'local' && localTracks.length"
          class="btn btn-ghost"
          @click="clearLocalMusic()"
        >
          <Icon name="trash" :size="15" />
          清空
        </button>
      </div>
    </header>

    <div class="tabs">
      <button
        v-for="item in TABS"
        :key="item.id"
        class="tab"
        :class="{ 'is-active': tab === item.id }"
        @click="tab = item.id"
      >
        {{ item.label }}
        <span v-if="item.id === 'playlists'" class="count">{{ libraryState.myPlaylists.length }}</span>
        <span v-else class="count">{{ localTracks.length }}</span>
      </button>
    </div>

    <template v-if="tab === 'playlists'">
      <form v-if="creating" class="create-bar" @submit.prevent="submitCreate">
        <input
          v-model="newName"
          class="text-input"
          placeholder="给新歌单起个名字，回车创建"
          autofocus
          @keydown.esc="creating = false"
        />
        <button class="btn btn-primary" type="submit">创建</button>
        <button class="btn btn-ghost" type="button" @click="creating = false">取消</button>
      </form>

      <div v-if="libraryState.myPlaylists.length" class="grid">
        <div
          v-for="playlist in libraryState.myPlaylists"
          :key="playlist.info.id"
          class="lib-card"
        >
          <button class="lib-cover" @click="open(playlist.info.id, playlist.info.title, playlist.info.cover_img_url)">
            <CoverArt
              :src="playlist.info.cover_img_url"
              :seed="playlist.info.id"
              radius="14px"
              fill
            />
            <span class="lib-play"><Icon name="play" :size="16" /></span>
            <span class="lib-count">{{ playlist.tracks?.length ?? 0 }} 首</span>
          </button>
          <div class="lib-meta">
            <input
              v-if="editingId === playlist.info.id"
              v-model="editingName"
              class="rename-input"
              autofocus
              @keydown.enter="commitRename()"
              @keydown.esc="editingId = ''"
              @blur="commitRename()"
            />
            <span v-else class="lib-title ellipsis" @dblclick="startRename(playlist.info.id, playlist.info.title)">
              {{ playlist.info.title }}
            </span>
            <div class="lib-actions">
              <button
                class="icon-btn tiny"
                title="重命名"
                @click="startRename(playlist.info.id, playlist.info.title)"
              >
                <Icon name="sliders" :size="13" />
              </button>
              <button
                class="icon-btn tiny"
                title="删除歌单"
                @click="onDelete(playlist.info.id, playlist.info.title)"
              >
                <Icon name="trash" :size="13" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <EmptyState
        v-else
        icon="folder"
        title="还没有歌单"
        description="新建一个歌单，把喜欢的歌收进来。"
      >
        <template #action>
          <button class="btn btn-primary" @click="creating = true">
            <Icon name="plus" :size="15" />
            新建歌单
          </button>
        </template>
      </EmptyState>
    </template>

    <template v-else>
      <div v-if="localTracks.length" class="local-hint">
        <Icon name="info" :size="14" />
        支持 mp3 / flac / m4a / wav / ogg 等格式，文件路径会被记录，移动文件后需要重新导入。
      </div>
      <TrackList
        v-if="localTracks.length"
        :tracks="localTracks"
        removable
        @remove="removeLocal"
      />
      <EmptyState
        v-else
        icon="folder"
        title="还没有本地音乐"
        description="从电脑里挑选音乐文件，加入到 悦耳之声。"
      >
        <template #action>
          <button class="btn btn-primary" @click="importFiles()">
            <Icon name="folder-plus" :size="15" />
            导入本地文件
          </button>
        </template>
      </EmptyState>
    </template>
  </div>
</template>

<style scoped>
.library {
  max-width: 1160px;
  margin: 0 auto;
  padding: 26px 34px 44px;
}

.page-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
  margin-bottom: 18px;
}

.eyebrow {
  margin: 0 0 8px;
  font-size: 10px;
  letter-spacing: 0.18em;
  color: var(--accent);
  font-weight: 600;
}

h1 {
  margin: 0 0 6px;
  font-size: 26px;
  letter-spacing: -0.02em;
  font-weight: 700;
}

.sub {
  margin: 0;
  font-size: 12.5px;
  color: var(--text-3);
}

.head-actions {
  display: flex;
  gap: 8px;
}

.tabs {
  display: flex;
  gap: 3px;
  padding: 4px;
  border-radius: 12px;
  border: 1px solid var(--line);
  background: var(--elev);
  width: fit-content;
  margin-bottom: 18px;
}

.tab {
  display: flex;
  align-items: center;
  gap: 7px;
  height: 30px;
  padding: 0 15px;
  border-radius: 9px;
  font-size: 12.5px;
  color: var(--text-3);
  transition: all var(--dur) var(--ease);
}

.tab:hover {
  color: var(--text);
}

.tab.is-active {
  color: var(--text);
  background: var(--hover);
  box-shadow: inset 0 0 0 1px var(--line);
}

.count {
  font-size: 10.5px;
  color: var(--text-3);
  font-variant-numeric: tabular-nums;
}

.create-bar {
  display: flex;
  gap: 8px;
  margin-bottom: 18px;
  max-width: 560px;
}

.create-bar .text-input {
  flex: 1;
}

.create-bar .btn {
  height: 38px;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(172px, 1fr));
  gap: 22px 16px;
}

.lib-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.lib-cover {
  position: relative;
  width: 100%;
  aspect-ratio: 1 / 1;
  border-radius: 14px;
  overflow: hidden;
  background: var(--elev);
  box-shadow: var(--shadow-soft);
  transition: transform 220ms var(--ease), box-shadow 220ms var(--ease);
}

.lib-card:hover .lib-cover {
  transform: translateY(-3px);
  box-shadow: var(--shadow);
}

.lib-play {
  position: absolute;
  right: 10px;
  bottom: 10px;
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  color: #fff;
  background: var(--accent-gradient);
  opacity: 0;
  transform: translateY(6px);
  transition: all 220ms var(--ease);
}

.lib-card:hover .lib-play {
  opacity: 1;
  transform: none;
}

.lib-count {
  position: absolute;
  left: 9px;
  top: 9px;
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 10.5px;
  color: #fff;
  background: rgba(8, 10, 16, 0.55);
  backdrop-filter: blur(8px);
}

.lib-meta {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
}

.lib-title {
  flex: 1;
  font-size: 12.5px;
  color: var(--text);
}

.rename-input {
  flex: 1;
  min-width: 0;
  height: 26px;
  padding: 0 7px;
  border-radius: 7px;
  border: 1px solid var(--accent);
  background: var(--elev);
  color: var(--text);
  font-size: 12.5px;
  outline: none;
}

.lib-actions {
  display: flex;
  opacity: 0;
  transition: opacity var(--dur) var(--ease);
}

.lib-card:hover .lib-actions {
  opacity: 1;
}

.icon-btn.tiny {
  width: 24px;
  height: 24px;
  border-radius: 7px;
}

.local-hint {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 12px;
  margin-bottom: 12px;
  border-radius: 10px;
  border: 1px solid var(--line);
  background: var(--elev);
  color: var(--text-3);
  font-size: 11.5px;
}
</style>
