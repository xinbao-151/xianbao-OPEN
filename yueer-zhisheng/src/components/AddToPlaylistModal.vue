<script setup lang="ts">
import { ref } from 'vue';
import Icon from './Icon.vue';
import CoverArt from './CoverArt.vue';
import {
  addTrackToPlaylist,
  createPlaylist,
  libraryState,
  loadMyPlaylists,
} from '@/stores/library';
import { closeAddToPlaylist, toast, uiState } from '@/stores/ui';

const newName = ref('');
const busy = ref(false);

async function addTo(playlistId: string): Promise<void> {
  const track = uiState.addTrackTarget;
  if (!track || busy.value) return;
  busy.value = true;
  try {
    await addTrackToPlaylist(playlistId, track);
    closeAddToPlaylist();
  } finally {
    busy.value = false;
  }
}

async function createAndAdd(): Promise<void> {
  const track = uiState.addTrackTarget;
  const name = newName.value.trim();
  if (!track) return;
  if (!name) {
    toast('请输入歌单名称', 'error');
    return;
  }
  busy.value = true;
  try {
    await createPlaylist(name, [track]);
    await loadMyPlaylists();
    closeAddToPlaylist();
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <Teleport to="body">
    <div class="modal-mask" @click.self="closeAddToPlaylist()">
      <div class="modal card">
        <header>
          <div>
            <h3>添加到歌单</h3>
            <p class="muted ellipsis">{{ uiState.addTrackTarget?.title }} · {{ uiState.addTrackTarget?.artist }}</p>
          </div>
          <button class="icon-btn" title="关闭" @click="closeAddToPlaylist()">
            <Icon name="close" :size="16" />
          </button>
        </header>

        <div class="playlist-picker">
          <button
            v-for="playlist in libraryState.myPlaylists"
            :key="playlist.info.id"
            class="picker-row"
            :disabled="busy"
            @click="addTo(playlist.info.id)"
          >
            <CoverArt
              :src="playlist.info.cover_img_url"
              :seed="playlist.info.id"
              :size="36"
              radius="9px"
            />
            <span class="picker-meta">
              <span class="ellipsis">{{ playlist.info.title }}</span>
              <span class="muted">{{ playlist.tracks?.length ?? 0 }} 首</span>
            </span>
            <Icon name="plus" :size="15" />
          </button>
          <p v-if="!libraryState.myPlaylists.length" class="muted empty-hint">
            还没有歌单，在下面输入名称直接创建一个。
          </p>
        </div>

        <form class="create-row" @submit.prevent="createAndAdd">
          <input v-model="newName" class="text-input" placeholder="新建歌单并添加" />
          <button class="btn btn-primary" type="submit" :disabled="busy">创建</button>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.modal-mask {
  position: fixed;
  inset: 0;
  z-index: 110;
  display: grid;
  place-items: center;
  background: rgba(4, 6, 10, 0.55);
  backdrop-filter: blur(6px);
  animation: fade-in 160ms var(--ease) both;
}

@keyframes fade-in {
  from {
    opacity: 0;
  }
}

.modal {
  width: 420px;
  max-height: 70vh;
  display: flex;
  flex-direction: column;
  padding: 18px;
  box-shadow: var(--shadow);
  animation: fade-up 200ms var(--ease) both;
  background: var(--elev);
}

header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

h3 {
  margin: 0 0 3px;
  font-size: 15px;
  font-weight: 650;
}

header p {
  margin: 0;
  font-size: 11.5px;
  max-width: 300px;
}

.playlist-picker {
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-height: 60px;
  padding-right: 2px;
}

.picker-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 9px;
  border-radius: 10px;
  color: var(--text-2);
  text-align: left;
  transition: background var(--dur) var(--ease), color var(--dur) var(--ease);
}

.picker-row:hover {
  background: var(--hover);
  color: var(--text);
}

.picker-row:disabled {
  opacity: 0.5;
}

.picker-meta {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
  font-size: 12.5px;
  gap: 1px;
}

.picker-meta .muted {
  font-size: 10.5px;
}

.empty-hint {
  font-size: 12px;
  line-height: 1.6;
  padding: 10px 4px;
}

.create-row {
  display: flex;
  gap: 8px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--line);
}

.create-row .text-input {
  flex: 1;
}

.create-row .btn {
  height: 38px;
}
</style>
