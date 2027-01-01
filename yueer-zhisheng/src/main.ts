import { createApp } from 'vue';
import './styles/tokens.css';
import './styles/base.css';
import './styles/mobile.css';
import App from './App.vue';
import { setupPlatform } from './mobile/bridge';
import { initSettings } from './stores/settings';
import { initPlayer } from './stores/player';
import { setupSmoke } from './smoke';

setupPlatform();

initSettings();
initPlayer();

createApp(App).mount('#app');

if (window.l1?.isSmoke) {
  setupSmoke();
}
