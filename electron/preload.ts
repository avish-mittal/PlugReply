import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  // Store APIs
  storeGet: (key: string) => ipcRenderer.invoke('store-get', key),
  storeSet: (key: string, value: any) => ipcRenderer.invoke('store-set', key, value),
  storeDelete: (key: string) => ipcRenderer.invoke('store-delete', key),
  storeOnChange: (callback: (changes: any) => void) => {
    const subscription = (_event: any, changes: any) => callback(changes);
    ipcRenderer.on('store-changed', subscription);
    return () => {
      ipcRenderer.removeListener('store-changed', subscription);
    };
  },
  
  // Screen capture APIs
  getScreenshot: (displayId: string) => ipcRenderer.invoke('get-screenshot', displayId),
  saveCrop: (croppedDataUrl: string) => ipcRenderer.send('save-crop', croppedDataUrl),
  cancelCapture: () => ipcRenderer.send('cancel-capture'),
  
  // Window management and action APIs
  closeReplyWindow: () => ipcRenderer.send('close-reply-window'),
  openSettings: () => ipcRenderer.send('open-settings'),
  startCapture: () => ipcRenderer.send('start-capture'),
  
  // Startup APIs
  getIsStartup: () => ipcRenderer.invoke('get-is-startup'),
  setIsStartup: (value: boolean) => ipcRenderer.invoke('set-is-startup', value)
});
