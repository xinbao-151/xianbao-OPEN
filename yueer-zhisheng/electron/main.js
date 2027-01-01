const { app, BrowserWindow, ipcMain, Menu, Tray, dialog, globalShortcut, nativeImage, net, session, shell } = require('electron');
const { join } = require('path');
const { createWriteStream, cpSync, mkdirSync, existsSync, rmSync, unlinkSync } = require('fs');
const { JsonStore } = require('./store');
const { installRefererRewrite } = require('./referer');
const { registerCookieHandlers } = require('./cookies');

const APP_ID = 'com.yueerzhisheng.player';
const IS_DEV = Boolean(process.env.VITE_DEV_SERVER_URL);
const ASSETS = join(__dirname, 'assets');

const argv = process.argv.slice(1);
const smokeArg = argv.find((arg) => arg.startsWith('--smoke='));
const smokeMode = smokeArg ? smokeArg.slice('--smoke='.length) : null;
const shotDirArg = argv.find((arg) => arg.startsWith('--shot-dir='));
const shotDir = shotDirArg ? shotDirArg.slice('--shot-dir='.length) : null;

function musicDownloadsDir() {
  const dir = join(app.getPath('music'), '悦耳之声');
  mkdirSync(dir, { recursive: true });
  return dir;
}

function sanitizeFileName(value) {
  return String(value || 'audio')
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/[. ]+$/g, '')
    .trim()
    .slice(0, 140) || 'audio';
}

function guessExtension(rawUrl, contentType) {
  const fromUrl = /\.([a-z0-9]{2,5})(?:[?#]|$)/i.exec(rawUrl || '');
  if (fromUrl) return fromUrl[1].toLowerCase();
  const type = String(contentType || '').toLowerCase();
  if (type.includes('mpeg')) return 'mp3';
  if (type.includes('mp4')) return 'm4a';
  if (type.includes('aac')) return 'aac';
  if (type.includes('flac')) return 'flac';
  if (type.includes('ogg')) return 'ogg';
  return 'mp3';
}

async function downloadToMusicDir({ url, filename }) {
  if (typeof url !== 'string' || !/^https?:/i.test(url)) {
    throw new Error('没有可用的下载地址');
  }
  if (/\.m3u8(?:[?#]|$)/i.test(url)) {
    throw new Error('该音源为流媒体格式，暂不支持下载');
  }

  const response = await net.fetch(url, { session: session.defaultSession });
  if (!response.ok || !response.body) {
    throw new Error(`下载失败（HTTP ${response.status}）`);
  }

  const extension = guessExtension(url, response.headers.get('content-type'));
  const base = sanitizeFileName(filename).replace(/\.[a-z0-9]{2,5}$/i, '');
  const dir = musicDownloadsDir();
  let target = join(dir, `${base}.${extension}`);
  let suffix = 1;
  while (existsSync(target)) {
    target = join(dir, `${base} (${suffix}).${extension}`);
    suffix += 1;
  }

  const file = createWriteStream(target);
  const reader = response.body.getReader();
  const total = Number(response.headers.get('content-length') || 0);
  let received = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        received += value.length;
        file.write(Buffer.from(value));
        const win = BrowserWindow.getAllWindows()[0];
        if (total > 0 && win) {
          win.setProgressBar(Math.min(1, received / total));
        }
      }
    }
    await new Promise((resolve, reject) => {
      file.end(resolve);
      file.on('error', reject);
    });
  } catch (error) {
    file.destroy();
    try {
      unlinkSync(target);
    } catch {
      // ignore partial cleanup failure
    }
    throw error;
  } finally {
    const win = BrowserWindow.getAllWindows()[0];
    if (win) win.setProgressBar(-1);
  }

  return target;
}

// Keep the singleton lock tight: a second launch should focus the existing app.
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}

if (gotLock) {
  app.setAppUserModelId(APP_ID);
  app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

  // Smoke runs must not touch the real profile (playlists, cookies, window state).
  if (smokeMode) {
    const smokeDir = join(app.getPath('temp'), 'yueer-smoke');
    try {
      rmSync(smokeDir, { recursive: true, force: true });
    } catch {
      // A previous smoke instance may still hold a lock; keep going.
    }
    app.setPath('userData', smokeDir);
  } else {
    // Carry over data from previous product names (科技小胡 / Listen Lite).
    try {
      const currentDir = app.getPath('userData');
      if (!existsSync(currentDir)) {
        for (const legacyName of ['科技小胡', 'Listen Lite']) {
          const legacyDir = join(app.getPath('appData'), legacyName);
          if (existsSync(legacyDir)) {
            cpSync(legacyDir, currentDir, { recursive: true });
            break;
          }
        }
      }
    } catch (error) {
      console.warn('[yueer] profile migration skipped', error);
    }
  }

  /** @type {BrowserWindow | null} */
  let mainWindow = null;
  /** @type {Tray | null} */
  let tray = null;
  let quitting = false;
  /** @type {JsonStore | null} */
  let store = null;
  let proxyConfig = { mode: 'system' };
  let currentTrack = { title: '悦耳之声', artist: '未在播放' };
  let smokeFinished = false;

  const log = (...args) => console.log('[yueer]', ...args);

  function defaultWindowState() {
    return { width: 1180, height: 780, x: undefined, y: undefined, maximized: false };
  }

  function restoreWindowState() {
    const saved = store.get('window', null);
    return { ...defaultWindowState(), ...(saved || {}) };
  }

  function createWindow() {
    const state = restoreWindowState();
    const mobilePreview = smokeMode === 'mobile';

    mainWindow = new BrowserWindow({
      width: mobilePreview ? 390 : state.width,
      height: mobilePreview ? 844 : state.height,
      x: mobilePreview ? undefined : state.x,
      y: mobilePreview ? undefined : state.y,
      minWidth: mobilePreview ? 320 : 960,
      minHeight: mobilePreview ? 480 : 620,
      show: false,
      frame: false,
      titleBarStyle: 'hidden',
      backgroundColor: '#0a0b0f',
      icon: join(ASSETS, 'icon.png'),
      webPreferences: {
        preload: join(__dirname, 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: false,
        // Renderer argv is not inherited from the main process, so smoke mode
        // has to be forwarded explicitly for the preload bridge.
        additionalArguments: smokeMode ? [`--smoke=${smokeMode}`] : [],
        // The renderer only loads local UI and talks to public music APIs that
        // do not send CORS headers. Disabling web security here removes CORS,
        // preflight and mixed-content blockers; node is still unavailable.
        webSecurity: false,
        backgroundThrottling: false,
      },
    });

    Menu.setApplicationMenu(null);

    mainWindow.once('ready-to-show', () => {
      if (state.maximized) mainWindow.maximize();
      mainWindow.show();
      if (smokeMode) {
        mainWindow.setAlwaysOnTop(true, 'screen-saver');
      }
    });

    mainWindow.on('maximize', () => mainWindow.webContents.send('l1:win-max-change', true));
    mainWindow.on('unmaximize', () => mainWindow.webContents.send('l1:win-max-change', false));

    const persistBounds = () => {
      if (!mainWindow || mainWindow.isDestroyed()) return;
      if (mainWindow.isMaximized() || mainWindow.isFullScreen()) {
        store.set('window', { ...restoreWindowState(), maximized: true });
        return;
      }
      const [width, height] = mainWindow.getSize();
      const [x, y] = mainWindow.getPosition();
      store.set('window', { width, height, x, y, maximized: false });
    };
    mainWindow.on('resize', persistBounds);
    mainWindow.on('move', persistBounds);

    mainWindow.on('close', (event) => {
      if (quitting) return;
      event.preventDefault();
      mainWindow.hide();
    });

    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
      if (/^https?:/i.test(url)) shell.openExternal(url);
      return { action: 'deny' };
    });

    mainWindow.webContents.on('will-navigate', (event, url) => {
      const allowed = IS_DEV ? url.startsWith(process.env.VITE_DEV_SERVER_URL) : url.startsWith('file://');
      if (!allowed) {
        event.preventDefault();
        if (/^https?:/i.test(url)) shell.openExternal(url);
      }
    });

    if (IS_DEV) {
      mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
    } else {
      const target = join(__dirname, '..', 'dist', 'index.html');
      mainWindow.loadFile(
        target,
        mobilePreview ? { query: { mobile: '1' } } : undefined,
      );
    }

    mainWindow.webContents.on('did-finish-load', () => {
      if (smokeMode) {
        const { runSmoke } = require('./smoke');
        runSmoke({ app, win: mainWindow, mode: smokeMode, shotDir, log }).catch((error) => {
          console.error('[listen-lite] smoke failed', error);
          app.exit(1);
        });
      }
    });

    if (smokeMode) {
      // Electron >= 30 passes a single details object, older versions pass
      // (event, level, message). Support both shapes.
      mainWindow.webContents.on('console-message', (...args) => {
        const details = args[0] && typeof args[0] === 'object' && 'message' in args[0] ? args[0] : null;
        const level = details ? details.level : args[1];
        const message = details ? details.message : args[2];
        if (level === 'error' || level === 3) log('renderer console error:', message);
      });
    }

    return mainWindow;
  }

  function buildTrayMenu() {
    return Menu.buildFromTemplate([
      { label: currentTrack.title, click: () => mainWindow?.show() },
      { label: `歌手: ${currentTrack.artist}`, click: () => mainWindow?.show() },
      { type: 'separator' },
      { label: '播放 / 暂停', click: () => mainWindow?.webContents.send('l1:media-key', 'toggle') },
      { label: '上一首', click: () => mainWindow?.webContents.send('l1:media-key', 'prev') },
      { label: '下一首', click: () => mainWindow?.webContents.send('l1:media-key', 'next') },
      { label: '显示 / 隐藏窗口', click: () => (mainWindow?.isVisible() ? mainWindow.hide() : mainWindow?.show()) },
      { type: 'separator' },
      { label: '退出悦耳之声', click: () => quitApp() },
    ]);
  }

  function refreshTray() {
    if (!tray) {
      tray = new Tray(nativeImage.createFromPath(join(ASSETS, 'icon_32.png')));
      tray.setToolTip('悦耳之声');
      tray.on('click', () => {
        if (!mainWindow) return;
        if (mainWindow.isVisible()) mainWindow.hide();
        else mainWindow.show();
      });
    }
    tray.setToolTip(`${currentTrack.title} - ${currentTrack.artist}`);
    tray.setContextMenu(buildTrayMenu());
  }

  function registerMediaShortcuts() {
    const mapping = {
      MediaPlayPause: 'toggle',
      MediaNextTrack: 'next',
      MediaPreviousTrack: 'prev',
      'CmdOrCtrl+Alt+Left': 'prev',
      'CmdOrCtrl+Alt+Right': 'next',
      'CmdOrCtrl+Alt+Space': 'toggle',
    };
    for (const [accelerator, action] of Object.entries(mapping)) {
      try {
        globalShortcut.register(accelerator, () => {
          mainWindow?.webContents.send('l1:media-key', action);
        });
      } catch (error) {
        log('failed to register shortcut', accelerator, error);
      }
    }
  }

  function applyProxy(config) {
    proxyConfig = config || { mode: 'system' };
    let proxy = { mode: 'system' };
    if (proxyConfig.mode === 'direct') proxy = { mode: 'direct' };
    if (proxyConfig.mode === 'fixed' && proxyConfig.host) {
      const authority = `${proxyConfig.host}:${proxyConfig.port || 7890}`;
      proxy = { mode: 'fixed_servers', proxyRules: `http=${authority};https=${authority}` };
    }
    session.defaultSession.setProxy(proxy).then(() => session.defaultSession.forceReloadProxyConfig());
    store.set('proxy', proxyConfig);
  }

  function quitApp() {
    quitting = true;
    app.quit();
  }

  function registerIpc() {
    registerCookieHandlers(session.defaultSession);

    ipcMain.handle('l1:app-info', () => ({
      version: app.getVersion(),
      name: app.getName(),
      electron: process.versions.electron,
      chrome: process.versions.chrome,
      packaged: app.isPackaged,
    }));
    ipcMain.handle('l1:app-now-playing', (_event, track) => {
      if (track && typeof track.title === 'string') {
        currentTrack = { title: track.title || '未知曲目', artist: track.artist || '未知歌手' };
        refreshTray();
      }
      return true;
    });
    ipcMain.handle('l1:app-quit', () => quitApp());
    ipcMain.handle('l1:app-minimize-to-tray', () => mainWindow?.hide());

    ipcMain.handle('l1:win-minimize', () => mainWindow?.minimize());
    ipcMain.handle('l1:win-toggle-max', () => {
      if (!mainWindow) return false;
      if (mainWindow.isMaximized()) mainWindow.unmaximize();
      else mainWindow.maximize();
      return mainWindow.isMaximized();
    });
    ipcMain.handle('l1:win-close', () => mainWindow?.close());
    ipcMain.handle('l1:win-is-maximized', () => Boolean(mainWindow?.isMaximized()));

    ipcMain.handle('l1:dialog-open-audio', async () => {
      if (!mainWindow) return [];
      const result = await dialog.showOpenDialog(mainWindow, {
        title: '选择音乐文件',
        properties: ['openFile', 'multiSelections'],
        filters: [
          { name: '音频文件', extensions: ['mp3', 'flac', 'm4a', 'aac', 'wav', 'ogg', 'opus', 'ape', 'wma'] },
          { name: '全部文件', extensions: ['*'] },
        ],
      });
      return result.canceled ? [] : result.filePaths;
    });

    ipcMain.handle('l1:shell-open-external', (_event, url) => {
      if (typeof url !== 'string' || !/^(https?:|mailto:)/i.test(url)) return false;
      shell.openExternal(url);
      return true;
    });
    ipcMain.handle('l1:shell-show-item', (_event, filePath) => {
      if (typeof filePath !== 'string' || !filePath) return false;
      shell.showItemInFolder(filePath);
      return true;
    });

    ipcMain.handle('l1:downloads-dir', () => musicDownloadsDir());
    ipcMain.handle('l1:open-downloads', () => shell.openPath(musicDownloadsDir()));
    ipcMain.handle('l1:download-track', async (_event, payload) => {
      try {
        const file = await downloadToMusicDir(payload || {});
        return { ok: true, path: file };
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : String(error) };
      }
    });

    ipcMain.handle('l1:proxy-get', () => proxyConfig);
    ipcMain.handle('l1:proxy-set', (_event, config) => {
      applyProxy(config);
      return proxyConfig;
    });

    ipcMain.handle('l1:store-get', (_event, key) => (store ? store.get(key, null) : null));
    ipcMain.handle('l1:store-set', (_event, key, value) => {
      if (store) store.set(key, value);
      return true;
    });

    ipcMain.handle('l1:smoke-shot', async (_event, name) => {
      if (!smokeMode || !mainWindow) return null;
      const { saveScreenshot } = require('./smoke');
      return saveScreenshot({ win: mainWindow, shotDir, name });
    });
  }

  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  });

  app.whenReady().then(() => {
    app.setAppUserModelId(APP_ID);
    store = new JsonStore();
    proxyConfig = store.get('proxy', { mode: 'system' });

    installRefererRewrite(session.defaultSession);
    applyProxy(proxyConfig);
    registerIpc();
    createWindow();
    refreshTray();
    registerMediaShortcuts();
    log(`ready (dev=${IS_DEV}, smoke=${smokeMode || 'off'})`);
  });

  app.on('window-all-closed', () => {
    if (smokeMode) {
      if (!smokeFinished) app.exit(1);
      return;
    }
    // Keep running in the tray on Windows/Linux.
    if (process.platform === 'darwin') app.quit();
  });

  app.on('activate', () => {
    if (mainWindow) mainWindow.show();
  });

  app.on('before-quit', () => {
    quitting = true;
    if (store) store.save();
  });

  app.on('will-quit', () => {
    globalShortcut.unregisterAll();
    smokeFinished = true;
  });
}
