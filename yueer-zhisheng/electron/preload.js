const { contextBridge, ipcRenderer } = require('electron');

const smokeArg = process.argv.find((arg) => arg.startsWith('--smoke='));
const shotDirArg = process.argv.find((arg) => arg.startsWith('--shot-dir='));

const invoke = (channel, ...args) => ipcRenderer.invoke(channel, ...args);

contextBridge.exposeInMainWorld('l1', {
  platform: process.platform,
  isSmoke: Boolean(smokeArg),
  smokeMode: smokeArg ? smokeArg.slice('--smoke='.length) : null,
  shotDir: shotDirArg ? shotDirArg.slice('--shot-dir='.length) : null,

  app: {
    info: () => invoke('l1:app-info'),
    setNowPlaying: (track) => invoke('l1:app-now-playing', track),
    quit: () => invoke('l1:app-quit'),
    minimizeToTray: () => invoke('l1:app-minimize-to-tray'),
  },

  win: {
    minimize: () => invoke('l1:win-minimize'),
    toggleMaximize: () => invoke('l1:win-toggle-max'),
    close: () => invoke('l1:win-close'),
    isMaximized: () => invoke('l1:win-is-maximized'),
    onMaximizeChange: (cb) => {
      const listener = (_event, maximized) => cb(maximized);
      ipcRenderer.on('l1:win-max-change', listener);
      return () => ipcRenderer.removeListener('l1:win-max-change', listener);
    },
  },

  cookies: {
    get: (url, name) => invoke('l1:cookies-get', url, name),
    set: (cookie) => invoke('l1:cookies-set', cookie),
    remove: (url, name) => invoke('l1:cookies-remove', url, name),
  },

  dialog: {
    openAudioFiles: () => invoke('l1:dialog-open-audio'),
  },

  downloads: {
    track: (payload) => invoke('l1:download-track', payload),
    dir: () => invoke('l1:downloads-dir'),
    openFolder: () => invoke('l1:open-downloads'),
  },

  shell: {
    openExternal: (url) => invoke('l1:shell-open-external', url),
    showItemInFolder: (filePath) => invoke('l1:shell-show-item', filePath),
  },

  proxy: {
    get: () => invoke('l1:proxy-get'),
    set: (config) => invoke('l1:proxy-set', config),
  },

  store: {
    get: (key) => invoke('l1:store-get', key),
    set: (key, value) => invoke('l1:store-set', key, value),
  },

  onMediaKey: (cb) => {
    const listener = (_event, action) => cb(action);
    ipcRenderer.on('l1:media-key', listener);
    return () => ipcRenderer.removeListener('l1:media-key', listener);
  },

  // Smoke-test support (only usable when the app was started with --smoke=).
  smokeShot: (name) => invoke('l1:smoke-shot', name),
});
