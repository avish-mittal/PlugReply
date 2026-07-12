import { app, Menu, Tray, nativeImage } from 'electron';
import * as path from 'path';

let tray: Tray | null = null;

export function createTray(
  onCapture: () => void,
  onOpen: () => void,
  onSettings: () => void,
  onQuit: () => void
) {
  if (tray) return tray;
  
  const isDev = !app.isPackaged;
  const iconPath = isDev
    ? path.join(__dirname, '..', 'public', 'icons', 'icon16.png')
    : path.join(__dirname, '..', 'dist', 'icons', 'icon16.png');
    
  try {
    tray = new Tray(iconPath);
  } catch (err) {
    console.warn('Failed to load tray icon, falling back to empty native image', err);
    tray = new Tray(nativeImage.createEmpty());
  }
  
  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Capture Conversation',
      accelerator: 'Ctrl+Shift+Space',
      click: onCapture
    },
    {
      label: 'Open',
      click: onOpen
    },
    {
      label: 'Settings',
      click: onSettings
    },
    {
      type: 'separator'
    },
    {
      label: 'Quit',
      click: onQuit
    }
  ]);
  
  tray.setToolTip('PlugReply');
  tray.setContextMenu(contextMenu);
  
  // Double-click the tray icon to open the app home
  tray.on('double-click', onOpen);
  
  return tray;
}

export function destroyTray() {
  if (tray) {
    tray.destroy();
    tray = null;
  }
}
