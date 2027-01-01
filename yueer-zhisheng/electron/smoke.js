const { join } = require('path');
const { mkdirSync, writeFileSync } = require('fs');

function resolveOutDir(app, shotDir) {
  const base = shotDir || (app.isPackaged
    ? join(app.getPath('temp'), 'yueer-smoke')
    : join(app.getAppPath(), 'release', 'smoke'));
  mkdirSync(base, { recursive: true });
  return base;
}

async function saveScreenshot({ win, shotDir, name }) {
  const { app } = require('electron');
  const dir = resolveOutDir(app, shotDir);
  const file = join(dir, name.endsWith('.png') ? name : `${name}.png`);

  if (!win.isVisible()) win.show();
  win.moveTop();
  // Give the compositor a chance to present the current DOM state; capturePage
  // can otherwise hand back the previously presented frame on Windows.
  try {
    await win.webContents.executeJavaScript(
      'new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))',
    );
  } catch {
    // ignore
  }
  await sleep(180);

  let buffer = null;
  try {
    const debuggerApi = win.webContents.debugger;
    if (!debuggerApi.isAttached()) debuggerApi.attach('1.3');
    const result = await debuggerApi.sendCommand('Page.captureScreenshot', {
      format: 'png',
      fromSurface: true,
      captureBeyondViewport: false,
    });
    buffer = Buffer.from(result.data, 'base64');
  } catch {
    buffer = null;
  }

  if (!buffer) {
    const image = await win.webContents.capturePage();
    buffer = image.toPNG();
  }

  writeFileSync(file, buffer);
  return file;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForRenderer(win, expression, timeoutMs = 45000) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    try {
      const ok = await win.webContents.executeJavaScript(`Boolean(${expression})`);
      if (ok) return true;
    } catch (error) {
      // Keep the last error around for diagnostics.
      win.__smokeEvalError = error;
    }
    await sleep(250);
  }
  try {
    const diagnostics = await win.webContents.executeJavaScript(
      `({ readyState: document.readyState, l1: typeof window.l1, engine: typeof window.__L1_ENGINE__, smoke: typeof window.__l1_smoke, enginesReady: window.__L1_ENGINE__ ? window.__L1_ENGINE__.ready : null, bodyLength: document.body ? document.body.innerHTML.length : 0 })`,
    );
    console.log('[listen-lite] smoke diagnostics:', JSON.stringify(diagnostics));
  } catch (error) {
    console.log('[listen-lite] smoke diagnostics failed:', String(error), String(win.__smokeEvalError || ''));
  }
  return false;
}

async function runSmoke({ app, win, mode, shotDir, log }) {
  const ready = await waitForRenderer(win, 'window.__l1_smoke && window.__l1_smoke.ready');
  if (!ready) {
    log('SMOKE_RESULT:', JSON.stringify({ ok: false, error: 'renderer never became ready' }));
    app.exit(1);
    return;
  }

  if (mode === 'engine') {
    log('running provider matrix...');
    const matrix = await win.webContents.executeJavaScript('window.__l1_smoke.providerMatrix()');
    const file = join(resolveOutDir(app, shotDir), 'providers.json');
    writeFileSync(file, JSON.stringify(matrix, null, 2), 'utf8');
    for (const row of matrix.sources || []) {
      log(
        `SMOKE source=${row.source} ok=${row.ok} count=${row.count} playable=${row.playable} ms=${row.ms}` +
          (row.error ? ` error=${row.error}` : '') +
          (row.platform ? ` platform=${row.platform}` : '')
      );
    }
    log('SMOKE_RESULT:', JSON.stringify({ ok: matrix.ok, file }));
    app.exit(matrix.ok ? 0 : 2);
    return;
  }

  if (mode === 'debug') {
    log('running provider debug...');
    const debug = await win.webContents.executeJavaScript('window.__l1_smoke.debugProviders()');
    const file = join(resolveOutDir(app, shotDir), 'provider-debug.json');
    writeFileSync(file, JSON.stringify(debug, null, 2), 'utf8');
    log('SMOKE_DEBUG:', JSON.stringify(debug.summary));
    log('SMOKE_RESULT:', JSON.stringify({ ok: true, file }));
    app.exit(0);
    return;
  }

  if (mode === 'mobile') {
    log('running mobile preview flow...');
    const report = await win.webContents.executeJavaScript('window.__l1_smoke.runMobile()');
    const file = join(resolveOutDir(app, shotDir), 'mobile-report.json');
    writeFileSync(file, JSON.stringify(report, null, 2), 'utf8');
    for (const step of report.steps || []) {
      log(`SMOKE mobile step=${step.name} ok=${step.ok} ${step.detail || ''}`);
    }
    log('SMOKE_RESULT:', JSON.stringify({ ok: report.ok, file, screenshots: report.screenshots || [] }));
    app.exit(report.ok ? 0 : 2);
    return;
  }

  if (mode === 'boot') {
    log('running bootstrap debug...');
    const debug = await win.webContents.executeJavaScript('window.__l1_smoke.debugBootstrap()');
    const file = join(resolveOutDir(app, shotDir), 'provider-bootstrap.json');
    writeFileSync(file, JSON.stringify(debug, null, 2), 'utf8');
    log('SMOKE_BOOT:', JSON.stringify(debug.results));
    log('SMOKE_RESULT:', JSON.stringify({ ok: true, file }));
    app.exit(0);
    return;
  }

  if (mode === 'download') {
    log('running download test...');
    const result = await win.webContents.executeJavaScript('window.__l1_smoke.testDownload()');
    const file = join(resolveOutDir(app, shotDir), 'download-report.json');
    writeFileSync(file, JSON.stringify(result, null, 2), 'utf8');
    log('SMOKE_DOWNLOAD:', JSON.stringify(result));
    log('SMOKE_RESULT:', JSON.stringify({ ok: Boolean(result.ok), file }));
    app.exit(result.ok ? 0 : 2);
    return;
  }

  log('running e2e flow...');
  const report = await win.webContents.executeJavaScript('window.__l1_smoke.runE2E()');
  const file = join(resolveOutDir(app, shotDir), 'e2e-report.json');
  writeFileSync(file, JSON.stringify(report, null, 2), 'utf8');
  for (const step of report.steps || []) {
    log(`SMOKE step=${step.name} ok=${step.ok} ${step.detail || ''}`);
  }
  log('SMOKE_RESULT:', JSON.stringify({ ok: report.ok, file, screenshots: report.screenshots || [] }));
  app.exit(report.ok ? 0 : 2);
}

module.exports = { runSmoke, saveScreenshot };
