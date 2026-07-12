// Emulate Chrome Extension storage and runtime APIs using Electron IPC/Store
export const chromeStorageLocal = {
  get: (keys: string[], callback: (result: Record<string, any>) => void) => {
    Promise.all(
      keys.map(async (key) => {
        const val = await window.electronAPI.storeGet(key);
        return [key, val];
      })
    ).then((pairs) => {
      const result = Object.fromEntries(pairs);
      callback(result);
    });
  },
  set: (data: Record<string, any>, callback?: () => void) => {
    Promise.all(
      Object.entries(data).map(([key, val]) => window.electronAPI.storeSet(key, val))
    ).then(() => {
      if (callback) callback();
    });
  }
};

const listeners = new Set<(changes: any) => void>();
let unsubscribeIPC: (() => void) | null = null;

export const chromeStorage = {
  local: chromeStorageLocal,
  onChanged: {
    addListener: (callback: (changes: any) => void) => {
      listeners.add(callback);
      if (listeners.size === 1) {
        unsubscribeIPC = window.electronAPI.storeOnChange((changes) => {
          listeners.forEach((listener) => listener(changes));
        });
      }
    },
    removeListener: (callback: (changes: any) => void) => {
      listeners.delete(callback);
      if (listeners.size === 0 && unsubscribeIPC) {
        unsubscribeIPC();
        unsubscribeIPC = null;
      }
    }
  }
};

export const chromeRuntime = {
  sendMessage: (message: any, callback?: (response: any) => void) => {
    if (message.action === 'START_SELECTION' || message.action === 'CAPTURE_FULL_TAB') {
      window.electronAPI.startCapture();
      if (callback) {
        callback({ success: true });
      }
    }
  }
};

// Global polyfill helper
export function setupChromePolyfill() {
  if (typeof window !== 'undefined') {
    (window as any).chrome = {
      storage: chromeStorage,
      runtime: chromeRuntime,
    };
  }
}
