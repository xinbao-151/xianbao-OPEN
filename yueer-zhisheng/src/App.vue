<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import AppTitleBar from '@/components/AppTitleBar.vue';
import SideNav from '@/components/SideNav.vue';
import PlayerBar from '@/components/PlayerBar.vue';
import ToastHost from '@/components/ToastHost.vue';
import QueueDrawer from '@/components/QueueDrawer.vue';
import LyricsDrawer from '@/components/LyricsDrawer.vue';
import AddToPlaylistModal from '@/components/AddToPlaylistModal.vue';
import HomeView from '@/views/HomeView.vue';
import DiscoverView from '@/views/DiscoverView.vue';
import HistoryView from '@/views/HistoryView.vue';
import FavoritesView from '@/views/FavoritesView.vue';
import PlaylistView from '@/views/PlaylistView.vue';
import LibraryView from '@/views/LibraryView.vue';
import SettingsView from '@/views/SettingsView.vue';
import { uiState } from '@/stores/ui';
import { currentTrack, next, prev, toggle } from '@/stores/player';
import { loadMyPlaylists } from '@/stores/library';

const ready = ref(false);
let unsubscribeMediaKey: (() => void) | undefined;

const viewComponent = computed(() => {
  switch (uiState.view) {
    case 'discover':
      return DiscoverView;
    case 'history':
      return HistoryView;
    case 'favorites':
      return FavoritesView;
    case 'playlist':
      return PlaylistView;
    case 'library':
      return LibraryView;
    case 'settings':
      return SettingsView;
    default:
      return HomeView;
  }
});

function onKeydown(event: KeyboardEvent): void {
  const target = event.target as HTMLElement | null;
  const typing =
    target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable;
  if (typing) return;

  if (event.code === 'Space') {
    event.preventDefault();
    toggle();
  }
  if (event.key === 'Escape' && uiState.drawer) {
    uiState.drawer = null;
  }
  if (event.ctrlKey && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    const input = document.querySelector<HTMLInputElement>('input[type="text"]');
    input?.focus();
  }
}

onMounted(() => {
  ready.value = true;
  void loadMyPlaylists();
  window.addEventListener('keydown', onKeydown);
  unsubscribeMediaKey = window.l1?.onMediaKey((action) => {
    if (action === 'next') next();
    else if (action === 'prev') prev();
    else toggle();
  });
  if (currentTrack.value) {
    void window.l1?.app.setNowPlaying({
      title: currentTrack.value.title,
      artist: currentTrack.value.artist,
    });
  }
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown);
  unsubscribeMediaKey?.();
});
</script>

<template>
  <div class="app" :data-testid="ready ? 'app-ready' : 'app-mount'">
    <AppTitleBar />

    <div class="workspace">
      <SideNav />

      <main class="content">
        <component :is="viewComponent" />
      </main>

      <Transition name="drawer">
        <QueueDrawer v-if="uiState.drawer === 'queue'" />
      </Transition>
      <Transition name="drawer">
        <LyricsDrawer v-if="uiState.drawer === 'lyrics'" />
      </Transition>
    </div>

    <PlayerBar />
    <ToastHost />
    <AddToPlaylistModal v-if="uiState.addTrackTarget" />
  </div>
</template>

<style scoped>
.app {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--bg);
  overflow: hidden;
}

.workspace {
  flex: 1;
  display: flex;
  min-height: 0;
  position: relative;
  overflow: hidden;
}

.content {
  flex: 1;
  min-width: 0;
  overflow-y: auto;
  overflow-x: hidden;
  background: var(--bg);
}

.drawer-enter-active,
.drawer-leave-active {
  transition: transform 220ms var(--ease), opacity 220ms var(--ease);
}

.drawer-enter-from,
.drawer-leave-to {
  transform: translateX(24px);
  opacity: 0;
}
</style>
