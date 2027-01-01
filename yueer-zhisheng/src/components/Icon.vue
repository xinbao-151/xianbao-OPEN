<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(
  defineProps<{
    name: string;
    size?: number;
    strokeWidth?: number;
  }>(),
  { size: 20, strokeWidth: 1.7 },
);

const FILLED = new Set(['play', 'pause', 'prev', 'next', 'heart-filled', 'more', 'disc']);

const ICONS: Record<string, string> = {
  search: '<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5 21 21"/>',
  home: '<path d="M3 10.6 12 3l9 7.6V20a1 1 0 0 1-1 1h-5.2v-6.2H9.2V21H4a1 1 0 0 1-1-1z"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.6 8.4-2.2 5-5 2.2 2.2-5z"/>',
  library:
    '<rect x="3.2" y="4.2" width="3.4" height="15.6" rx="1.4"/><path d="M9.6 5.4h11M9.6 12h11M9.6 18.6h7.4"/>',
  settings:
    '<circle cx="12" cy="12" r="3.1"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.9 1.9M16.6 16.6l1.9 1.9M18.5 5.5l-1.9 1.9M7.4 16.6l-1.9 1.9"/>',
  play: '<path d="M8 5.4v13.2L19 12z"/>',
  pause: '<rect x="7" y="5" width="3.6" height="14" rx="1.2"/><rect x="13.4" y="5" width="3.6" height="14" rx="1.2"/>',
  prev: '<rect x="5" y="5" width="2.6" height="14" rx="1.2"/><path d="M20 5.6v12.8L9.4 12z"/>',
  next: '<rect x="16.4" y="5" width="2.6" height="14" rx="1.2"/><path d="M4 5.6v12.8L14.6 12z"/>',
  heart:
    '<path d="M12 20.2c-.4 0-7.7-4.4-7.7-9.4A4.5 4.5 0 0 1 12 7.6a4.5 4.5 0 0 1 7.7 3.2c0 5-7.3 9.4-7.7 9.4z"/>',
  'heart-filled':
    '<path d="M12 20.2c-.4 0-7.7-4.4-7.7-9.4A4.5 4.5 0 0 1 12 7.6a4.5 4.5 0 0 1 7.7 3.2c0 5-7.3 9.4-7.7 9.4z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  queue: '<path d="M4 6.5h11M4 12h11M4 17.5h7"/><path d="M17.5 15.2v-4.7l3.5-.8v4.7"/><circle cx="16" cy="17.6" r="1.6"/><circle cx="19.5" cy="16.8" r="1.6"/>',
  lyrics: '<path d="M4 6.5h16M4 12h11M4 17.5h13"/>',
  volume:
    '<path d="M4 9.6v4.8h3.2L11 17.8V6.2L7.2 9.6z"/><path d="M15.4 9.2a4.2 4.2 0 0 1 0 5.6"/><path d="M17.9 6.6a8 8 0 0 1 0 10.8"/>',
  'volume-mute': '<path d="M4 9.6v4.8h3.2L11 17.8V6.2L7.2 9.6z"/><path d="m15.5 9.5 5 5M20.5 9.5l-5 5"/>',
  'chevron-left': '<path d="M15 5.5 8 12l7 6.5"/>',
  'chevron-right': '<path d="M9 5.5 16 12l-7 6.5"/>',
  'chevron-down': '<path d="M5.5 9 12 15.5 18.5 9"/>',
  'arrow-left': '<path d="M19 12H5M11 18l-6-6 6-6"/>',
  'arrow-right': '<path d="M5 12h14M13 6l6 6-6 6"/>',
  minimize: '<path d="M5 12h14"/>',
  maximize: '<rect x="5" y="5" width="14" height="14" rx="2"/>',
  restore: '<rect x="4.5" y="7.5" width="11" height="11" rx="1.8"/><path d="M8.5 7.5V5.5A1.5 1.5 0 0 1 10 4h8a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 18 15h-2"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  more: '<circle cx="6" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="18" cy="12" r="1.5"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4.5V10h-5.4"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.8h5V7M6.5 7l.9 12.2h9.2L17.5 7"/>',
  folder: '<path d="M3.5 6.5h5.2l2 2.2h9.8v10.8h-17z"/>',
  sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.4 5.4l1.7 1.7M16.9 16.9l1.7 1.7M18.6 5.4l-1.7 1.7M7.1 16.9l-1.7 1.7"/>',
  moon: '<path d="M20.3 14.6A8.6 8.6 0 0 1 9.4 3.7a8.6 8.6 0 1 0 10.9 10.9z"/>',
  check: '<path d="M5 12.8 9.2 17 19 7"/>',
  music: '<path d="M9.4 17.6V6.4l10-2.1v11"/><circle cx="6.6" cy="18" r="2.8"/><circle cx="16.6" cy="15.8" r="2.8"/>',
  repeat: '<path d="M17 3.5 20.5 7 17 10.5M7 20.5 3.5 17 7 13.5"/><path d="M4 12V9.4A2.4 2.4 0 0 1 6.4 7h14M20 12v2.6a2.4 2.4 0 0 1-2.4 2.4h-14"/>',
  'repeat-one': '<path d="M17 3.5 20.5 7 17 10.5M7 20.5 3.5 17 7 13.5"/><path d="M4 12V9.4A2.4 2.4 0 0 1 6.4 7h14M20 12v2.6a2.4 2.4 0 0 1-2.4 2.4h-14"/><path d="M12 9.6h1.2v5.2"/>',
  shuffle: '<path d="M16 3.5h4.5V8M4 20 20.5 3.5M16 20.5h4.5V16M14 14l6.5 6.5M4 4l5 5"/>',
  list: '<path d="M4 6.5h16M4 12h16M4 17.5h16"/>',
  'loader': '<path d="M12 3.5a8.5 8.5 0 1 0 8.5 8.5" opacity=".9"/>',
  external:
    '<path d="M14 4h6v6M20 4l-9 9M19 14.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 3 19V6a1.5 1.5 0 0 1 1.5-1.5H9"/>',
  copy: '<rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2"/><path d="M15.5 5.5v-1a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v9.5a1 1 0 0 0 1 1h1"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.6"/>',
  disc: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.6"/>',
  'folder-plus': '<path d="M3.5 6.5h5.2l2 2.2h9.8v10.8h-17z"/><path d="M12 12.4v4M10 14.4h4"/>',
  sliders:
    '<path d="M4 8h9M17 8h3M4 16h3M11 16h9"/><circle cx="15" cy="8" r="2"/><circle cx="9" cy="16" r="2"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7.2V12l3.4 2"/>',
  download: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M4.5 19.5h15"/>',
};

const markup = computed(() => ICONS[props.name] || ICONS.music);
const filled = computed(() => FILLED.has(props.name));
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    :fill="filled ? 'currentColor' : 'none'"
    :stroke="filled ? 'none' : 'currentColor'"
    :stroke-width="strokeWidth"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <g v-html="markup" />
  </svg>
</template>

<style scoped>
svg {
  display: block;
  flex: none;
}
</style>
