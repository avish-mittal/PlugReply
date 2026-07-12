import { app, BrowserWindow, ipcMain, screen, desktopCapturer } from 'electron';
import * as path from 'path';
import Store from 'electron-store';
import { createTray, destroyTray } from './tray';
import { registerGlobalShortcuts, unregisterGlobalShortcuts } from './shortcuts';

// Initialize Electron Store
const store = new Store();

// Broadcast store changes to all windows in chrome-like changes format
store.onDidAnyChange((newValue: any, oldValue: any) => {
  const changes: Record<string, { newValue: any; oldValue: any }> = {};
  const oldObj = (oldValue || {}) as Record<string, any>;
  const newObj = (newValue || {}) as Record<string, any>;
  
  const allKeys = new Set([...Object.keys(oldObj), ...Object.keys(newObj)]);
  for (const key of allKeys) {
    if (JSON.stringify(oldObj[key]) !== JSON.stringify(newObj[key])) {
      changes[key] = {
        newValue: newObj[key],
        oldValue: oldObj[key]
      };
    }
  }
  
  if (Object.keys(changes).length > 0) {
    for (const win of BrowserWindow.getAllWindows()) {
      if (!win.isDestroyed()) {
        win.webContents.send('store-changed', changes);
      }
    }
  }
});

let mainWindow: BrowserWindow | null = null;
let replyWindow: BrowserWindow | null = null;
let captureWindows: BrowserWindow[] = [];
let screenshotsMap: Record<string, string> = {};
let isQuitting = false;

const isDev = !app.isPackaged;

function triggerCapture() {
  closeCaptureWindows();
  screenshotsMap = {};
  
  // Capture screenshots of all active displays
  const displays = screen.getAllDisplays();
  
  desktopCapturer.getSources({
    types: ['screen'],
    thumbnailSize: {
      width: 4000,
      height: 4000
    }
  }).then((sources) => {
    // Map screenshot to each display ID
    for (const display of displays) {
      const source = sources.find(s => s.display_id === display.id.toString())
        || sources[displays.indexOf(display)]
        || sources[0];
        
      if (source) {
        screenshotsMap[display.id.toString()] = source.thumbnail.toDataURL();
      }
    }
    
    // Open full-screen transparent crop window on each display
    for (const display of displays) {
      const win = new BrowserWindow({
        x: display.bounds.x,
        y: display.bounds.y,
        width: display.bounds.width,
        height: display.bounds.height,
        frame: false,
        transparent: true,
        alwaysOnTop: true,
        hasShadow: false,
        resizable: false,
        movable: false,
        skipTaskbar: true,
        enableLargerThanScreen: true,
        webPreferences: {
          preload: path.join(__dirname, 'preload.js'),
          contextIsolation: true,
          nodeIntegration: false
        }
      });
      
      const loadUrl = isDev
        ? `http://localhost:5173/?view=capture&displayId=${display.id}`
        : `file://${path.join(__dirname, '..', 'dist', 'index.html')}?view=capture&displayId=${display.id}`;
        
      win.loadURL(loadUrl);
      captureWindows.push(win);
    }
  }).catch((err) => {
    console.error('Failed to capture screen sources:', err);
  });
}

function closeCaptureWindows() {
  for (const win of captureWindows) {
    if (!win.isDestroyed()) win.destroy();
  }
  captureWindows = [];
}

function openMainWindow(view: 'home' | 'settings' = 'home') {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.show();
    mainWindow.focus();
    
    const loadUrl = isDev
      ? `http://localhost:5173/?view=${view}`
      : `file://${path.join(__dirname, '..', 'dist', 'index.html')}?view=${view}`;
    mainWindow.loadURL(loadUrl);
    return;
  }
  
  mainWindow = new BrowserWindow({
    width: 360,
    height: 520,
    title: 'PlugReply',
    resizable: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  
  mainWindow.setMenuBarVisibility(false);
  
  const loadUrl = isDev
    ? `http://localhost:5173/?view=${view}`
    : `file://${path.join(__dirname, '..', 'dist', 'index.html')}?view=${view}`;
    
  mainWindow.loadURL(loadUrl);
  
  mainWindow.on('close', (e) => {
    if (!isQuitting) {
      e.preventDefault();
      mainWindow?.hide();
    }
  });
  
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function openReplyWindow() {
  if (replyWindow && !replyWindow.isDestroyed()) {
    replyWindow.show();
    replyWindow.focus();
    
    const loadUrl = isDev
      ? 'http://localhost:5173/?view=results'
      : `file://${path.join(__dirname, '..', 'dist', 'index.html')}?view=results`;
    replyWindow.loadURL(loadUrl);
    return;
  }
  
  replyWindow = new BrowserWindow({
    width: 360,
    height: 520,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    resizable: false,
    hasShadow: false,
    skipTaskbar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  
  const loadUrl = isDev
    ? 'http://localhost:5173/?view=results'
    : `file://${path.join(__dirname, '..', 'dist', 'index.html')}?view=results`;
    
  replyWindow.loadURL(loadUrl);
  
  replyWindow.on('closed', () => {
    replyWindow = null;
  });
}

// IPC Responders
ipcMain.handle('store-get', (_event, key: string) => {
  return store.get(key);
});

ipcMain.handle('store-set', (_event, key: string, value: any) => {
  store.set(key, value);
  
  // Dynamic hotkey binding if settings shortcut changed
  if (key === 'keyboardShortcut') {
    registerGlobalShortcuts(value, triggerCapture);
  }
  return true;
});

ipcMain.handle('store-delete', (_event, key: string) => {
  store.delete(key);
  return true;
});

ipcMain.handle('get-screenshot', (_event, displayId: string) => {
  return screenshotsMap[displayId] || '';
});

ipcMain.on('save-crop', (_event, croppedDataUrl: string) => {
  closeCaptureWindows();
  
  store.set('screenshot', croppedDataUrl);
  store.set('status', 'ocr_pending');
  store.set('extractedText', '');
  store.set('suggestedReply', '');
  store.set('error', '');
  
  openReplyWindow();
});

ipcMain.on('cancel-capture', () => {
  closeCaptureWindows();
});

ipcMain.on('close-reply-window', () => {
  if (replyWindow && !replyWindow.isDestroyed()) {
    replyWindow.close();
  }
});

ipcMain.on('open-settings', () => {
  openMainWindow('settings');
});

ipcMain.on('start-capture', () => {
  triggerCapture();
});

ipcMain.handle('get-is-startup', () => {
  const loginSettings = app.getLoginItemSettings();
  return loginSettings.openAtLogin;
});

ipcMain.handle('set-is-startup', (_event, value: boolean) => {
  app.setLoginItemSettings({
    openAtLogin: value,
    path: app.getPath('exe')
  });
  return true;
});

// App Startup Lifecycle
app.whenReady().then(() => {
  // Create Tray Icon
  createTray(
    triggerCapture,
    () => openMainWindow('home'),
    () => openMainWindow('settings'),
    () => {
      isQuitting = true;
      app.quit();
    }
  );
  
  // Register default or saved global shortcut
  const savedShortcut = (store.get('keyboardShortcut') as string) || 'Ctrl+Shift+Space';
  registerGlobalShortcuts(savedShortcut, triggerCapture);
  
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      openMainWindow('home');
    }
  });
});

app.on('window-all-closed', () => {
  // Overridden to run in tray background
  if (process.platform !== 'darwin') {
    // Keep running silently in background tray
  }
});

app.on('will-quit', () => {
  unregisterGlobalShortcuts();
  destroyTray();
});
