import { useState, useEffect } from 'react';
import { Home } from './pages/Home';
import { Settings } from './pages/Settings';
import { Results } from './pages/Results';
import { Capture } from './pages/Capture';
import { chromeStorage, chromeRuntime } from './store/store';
import type { AISettings } from './ai/ai';

type ViewType = 'home' | 'settings' | 'results' | 'capture';

interface FullSettings extends AISettings {
  theme: 'light' | 'dark';
  autoCopy: boolean;
  keyboardShortcut: string;
}

const DEFAULT_SETTINGS: FullSettings = {
  apiProvider: 'gemini',
  apiKey: '',
  customModel: 'gemini-3.5-flash',
  customEndpoint: '',
  theme: 'dark',
  autoCopy: true,
  keyboardShortcut: 'Ctrl+Shift+Space', // Desktop default
};

export default function App() {
  const [view, setView] = useState<ViewType>('home');
  const [settings, setSettings] = useState<FullSettings>(DEFAULT_SETTINGS);
  const [hasPreviousResult, setHasPreviousResult] = useState<boolean>(false);
  const [isLoadingSettings, setIsLoadingSettings] = useState<boolean>(true);

  // 1. Load settings and status on mount
  useEffect(() => {
    // Read route view parameter from URL query string
    const urlParams = new URLSearchParams(window.location.search);
    const viewParam = urlParams.get('view') as ViewType;
    if (viewParam) {
      setView(viewParam);
    }

    chromeStorage.local.get(
      [
        'apiProvider',
        'apiKey',
        'customModel',
        'customEndpoint',
        'theme',
        'autoCopy',
        'keyboardShortcut',
        'screenshot',
        'status',
      ],
      (res) => {
        let customModel = res.customModel || DEFAULT_SETTINGS.customModel;
        if (customModel === 'gemini-1.5-flash') {
          customModel = 'gemini-3.5-flash';
          chromeStorage.local.set({ customModel: 'gemini-3.5-flash' });
        }

        const loadedSettings: FullSettings = {
          apiProvider: res.apiProvider || DEFAULT_SETTINGS.apiProvider,
          apiKey: res.apiKey || DEFAULT_SETTINGS.apiKey,
          customModel: customModel,
          customEndpoint: res.customEndpoint || DEFAULT_SETTINGS.customEndpoint,
          theme: res.theme || DEFAULT_SETTINGS.theme,
          autoCopy: res.autoCopy !== undefined ? res.autoCopy : DEFAULT_SETTINGS.autoCopy,
          keyboardShortcut: res.keyboardShortcut || DEFAULT_SETTINGS.keyboardShortcut,
        };

        setSettings(loadedSettings);
        applyTheme(loadedSettings.theme);

        // If there's an existing screenshot, we enable the history option
        if (res.screenshot) {
          setHasPreviousResult(true);
        }

        // Redirect to results if pending/processing, but only if not in fullscreen capture mode
        if (viewParam !== 'capture') {
          if (res.status === 'ocr_pending' || res.status === 'ocr_processing' || res.status === 'generating') {
            setView('results');
          }
        }

        setIsLoadingSettings(false);
      }
    );

    // Sync updates if storage changes from outside (e.g. background capture completion)
    const handleStorageChange = (changes: any) => {
      if (changes.screenshot && changes.screenshot.newValue) {
        setHasPreviousResult(true);
      }
      if (changes.status) {
        const newStatus = changes.status.newValue;
        if (newStatus === 'ocr_pending' || newStatus === 'ocr_processing' || newStatus === 'generating') {
          setView('results');
        }
      }
    };

    chromeStorage.onChanged.addListener(handleStorageChange);
    return () => chromeStorage.onChanged.removeListener(handleStorageChange);
  }, []);

  // Theme application helper
  const applyTheme = (themeMode: 'light' | 'dark') => {
    const root = document.documentElement;
    if (themeMode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  };

  const handleSaveSettings = (newSettings: FullSettings) => {
    setSettings(newSettings);
    applyTheme(newSettings.theme);
    chromeStorage.local.set(newSettings);
  };

  const handleStartCustomScan = () => {
    chromeRuntime.sendMessage({ action: 'START_SELECTION' }, (response) => {
      if (response && response.success) {
        // If in main window, we can hide/close the window
        if (window.electronAPI && typeof window.electronAPI.closeReplyWindow === 'function') {
          // Just close/hide main window
        }
      } else {
        console.error('Failed to trigger selection overlay:', response?.error);
      }
    });
  };

  const handleStartFullTabScan = () => {
    chromeRuntime.sendMessage({ action: 'CAPTURE_FULL_TAB' }, (response) => {
      if (response && response.success) {
        setView('results');
      } else {
        console.error('Failed to capture screen:', response?.error);
      }
    });
  };

  if (view === 'capture') {
    return <Capture />;
  }

  if (isLoadingSettings) {
    return (
      <div className="w-[360px] h-[520px] bg-slate-950 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const containerClasses = view === 'results'
    ? "w-full h-full flex flex-col glass-panel rounded-3xl text-neutral-800 dark:text-neutral-200 transition-colors duration-300 overflow-hidden font-sans border border-brand-500/20"
    : "w-[360px] h-[520px] flex flex-col bg-neutral-50 dark:bg-slate-950 text-neutral-800 dark:text-neutral-200 transition-colors duration-300 overflow-hidden font-sans border border-neutral-100 dark:border-brand-900/10";

  return (
    <main className={containerClasses}>
      {view === 'home' && (
        <Home
          onNavigate={setView}
          onStartCustomScan={handleStartCustomScan}
          onStartFullTabScan={handleStartFullTabScan}
          hasPreviousResult={hasPreviousResult}
        />
      )}

      {view === 'settings' && (
        <Settings
          settings={settings}
          onSave={handleSaveSettings}
          onNavigate={setView}
        />
      )}

      {view === 'results' && (
        <Results
          settings={settings}
          onNavigate={setView}
        />
      )}
    </main>
  );
}
