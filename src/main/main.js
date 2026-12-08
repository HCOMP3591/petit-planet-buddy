'use strict';
const path = require('path');
const { app, BrowserWindow, globalShortcut, ipcMain, screen, shell, Tray, Menu, nativeImage } = require('electron');
const pkg = require('../../package.json');
const { createStore } = require('./store');
const { loadData } = require('./dataUpdater');
const { isNewer } = require('../core/version');

const CFG = pkg.buddy || {};
const SMOKE = process.argv.includes('--smoke-test');
const isPlaceholder = (s) => !s || /OWNER/.test(s);

if (process.env.HB_USER_DATA) app.setPath('userData', process.env.HB_USER_DATA);
if (!process.env.HB_E2E_SCRIPT && !app.requestSingleInstanceLock()) app.quit();

let win = null, tray = null, store = null;
let collapsedPrev = null, clickThrough = false;

const DEFAULT_KEYS = { toggle: 'F8', click: 'F10' };

function emit(name, payload) {
  if (win && !win.isDestroyed()) win.webContents.send('hb:event', name, payload);
}

function createWindow() {
  const b = store.get('bounds', { width: 420, height: 680 });
  win = new BrowserWindow({
    width: b.width, height: b.height, x: b.x, y: b.y,
    minWidth: 360, minHeight: 420,
    frame: false, transparent: true, hasShadow: false,
    alwaysOnTop: true, skipTaskbar: false, show: false, resizable: true,
    backgroundColor: '#00000000',
    icon: path.join(__dirname, '..', '..', 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: true,
    },
  });
  win.setAlwaysOnTop(true, 'screen-saver');
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.setOpacity(store.get('opacity', 0.96));
  win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
  // Dev runs (screenshots, e2e) can render off-screen so nothing pops up on the desktop.
  if (process.env.HB_OFFSCREEN) win.once('ready-to-show', () => { win.setSkipTaskbar(true); win.setAlwaysOnTop(false); win.setIgnoreMouseEvents(true); win.setOpacity(0); win.showInactive(); });
  else win.once('ready-to-show', () => { win.show(); });
  win.webContents.on('did-finish-load', () => {
    if (SMOKE) setTimeout(() => app.exit(0), 500);
  });
  const saveBounds = () => { if (!collapsedPrev && !win.isDestroyed()) store.set('bounds', win.getBounds()); };
  win.on('moved', saveBounds); win.on('resized', saveBounds);
  win.on('closed', () => { win = null; });
}

function setClickThrough(on) {
  clickThrough = !!on;
  if (win) win.setIgnoreMouseEvents(clickThrough, { forward: true });
  emit('clickThrough', clickThrough);
}

function registerShortcuts(keys) {
  globalShortcut.unregisterAll();
  const k = { ...DEFAULT_KEYS, ...keys };
  const tryReg = (acc, fn) => { try { globalShortcut.register(acc, fn); } catch { /* invalid accelerator */ } };
  tryReg(k.toggle, () => {
    if (!win) return;
    if (win.isVisible()) win.hide(); else { win.show(); setClickThrough(false); }
  });
  tryReg(k.click, () => setClickThrough(!clickThrough));
}

function wireIpc() {
  ipcMain.handle('store:get', (_e, k, d) => store.get(k, d));
  ipcMain.handle('store:set', (_e, k, v) => { store.set(k, v); });
  ipcMain.handle('data:get', async () => {
    const baseUrl = process.env.HB_DATA_URL || (isPlaceholder(CFG.dataBaseUrl) ? null : CFG.dataBaseUrl);
    const r = await loadData({
      bundledDir: path.join(__dirname, '..', '..', 'data'),
      cacheDir: path.join(app.getPath('userData'), 'data-cache'),
      baseUrl, fetchImpl: baseUrl ? (u) => fetch(u, { cache: 'no-store' }) : null,
    });
    return { bundle: r.bundle, source: r.source, needsAppUpdate: !!r.needsAppUpdate, appVersion: app.getVersion() };
  });
  ipcMain.handle('app:checkUpdate', async () => {
    if (!process.env.HB_RELEASE_API && isPlaceholder(CFG.repo)) return null;
    try {
      const res = await fetch(process.env.HB_RELEASE_API || `https://api.github.com/repos/${CFG.repo}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } });
      if (!res.ok) return null;
      const j = await res.json();
      return isNewer(j.tag_name, app.getVersion()) ? { version: j.tag_name.replace(/^v/, ''), url: j.html_url } : null;
    } catch { return null; }
  });
  ipcMain.handle('app:openExternal', (_e, url) => { if (/^https:\/\//.test(url)) shell.openExternal(url); });
  ipcMain.handle('overlay:setClickThrough', (_e, on) => setClickThrough(on));
  ipcMain.handle('overlay:setOpacity', (_e, v) => { const o = Math.min(1, Math.max(0.3, +v || 1)); store.set('opacity', o); if (win) win.setOpacity(o); });
  ipcMain.handle('overlay:setShortcuts', (_e, keys) => { store.set('shortcuts', keys); registerShortcuts(keys); });
  ipcMain.handle('overlay:collapse', (_e, on) => {
    if (!win) return;
    if (on && !collapsedPrev) { collapsedPrev = win.getBounds(); win.setMinimumSize(1, 1); win.setBounds({ ...collapsedPrev, width: 76, height: 76 }); }
    else if (!on && collapsedPrev) { win.setMinimumSize(360, 420); win.setBounds(collapsedPrev); collapsedPrev = null; }
  });
}

app.whenReady().then(() => {
  store = createStore(path.join(app.getPath('userData'), 'userdata.json'));
  wireIpc();
  createWindow();
  registerShortcuts(store.get('shortcuts', DEFAULT_KEYS));
  try {
    const icon = nativeImage.createFromPath(path.join(__dirname, '..', '..', 'build', 'icon.png')).resize({ width: 16, height: 16 });
    tray = new Tray(icon);
    tray.setToolTip('Petit Planet Buddy');
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: 'Show / Hide', click: () => { if (win) (win.isVisible() ? win.hide() : win.show()); } },
      { label: 'Quit', click: () => app.quit() },
    ]));
    tray.on('click', () => { if (win) (win.isVisible() ? win.hide() : win.show()); });
  } catch { /* tray is optional */ }
  if (SMOKE) setTimeout(() => app.exit(2), 20000);
  if (process.env.HB_SHOT_DIR) win.webContents.once('did-finish-load', () => runShots(process.env.HB_SHOT_DIR));
  if (process.env.HB_E2E_SCRIPT) {
    win.webContents.once('did-finish-load', async () => {
      let code = 0;
      try {
        await require(process.env.HB_E2E_SCRIPT)({
          win, store, app, setClickThrough,
          reload: () => new Promise((r) => { win.webContents.once('did-finish-load', () => setTimeout(r, 400)); win.webContents.reload(); }),
        });
      } catch (e) { console.log('E2E FAILED:', e && e.stack ? e.stack : e); code = 1; }
      store.flush(); app.exit(code);
    });
  }
});


// Developer-only: render every tab in every language to PNGs (used for visual checks).
async function runShots(dir) {
  const fs = require('fs');
  fs.mkdirSync(dir, { recursive: true });
  const wc = win.webContents;
  wc.on('console-message', (e, level, msg) => { const m = e.message || msg; const lv = e.level ?? level; if (lv === 'error' || lv === 'warning' || lv >= 2) console.log('[renderer]', m); });
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const reload = () => new Promise((r) => { wc.once('did-finish-load', () => setTimeout(r, 500)); wc.reload(); });
  const langs = (process.env.HB_SHOT_LANGS || 'en').split(',');
  const tabs = (process.env.HB_SHOT_TABS || 'today,collection,cooking,neighbors,settings').split(',');
  win.setSize(420, 720);
  for (const lang of langs) {
    for (const tab of tabs) {
      store.set('lang', lang); store.set('tab', tab);
      await reload();
      const img = await wc.capturePage();
      fs.writeFileSync(path.join(dir, `${lang}-${tab}.png`), img.toPNG());
    }
  }
  app.exit(0);
}

app.on('second-instance', () => { if (win) { win.show(); win.focus(); } });
app.on('will-quit', () => { globalShortcut.unregisterAll(); if (store) store.flush(); });
app.on('window-all-closed', () => app.quit());
