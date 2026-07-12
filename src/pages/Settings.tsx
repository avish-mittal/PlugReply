import React, { useState, useEffect } from 'react';
import { ArrowLeft, Check, Eye, EyeOff, Sun, Moon, Sparkles } from 'lucide-react';
import type { AISettings } from '../ai/ai';

interface SettingsProps {
  settings: AISettings & { theme: 'light' | 'dark'; autoCopy: boolean; keyboardShortcut: string };
  onSave: (settings: any) => void;
  onNavigate: (view: 'home' | 'settings' | 'results') => void;
}

const PROVIDER_MODELS: Record<string, string[]> = {
  gemini: ['gemini-3.5-flash', 'gemini-2.0-flash', 'gemini-2.5-pro'],
  claude: ['claude-3-5-sonnet-20241022', 'claude-3-haiku-20240307', 'claude-3-5-haiku-20241022'],
  openai: ['gpt-4o-mini', 'gpt-4o', 'gpt-3.5-turbo'],
  openrouter: ['google/gemini-2.5-flash', 'anthropic/claude-3.5-haiku', 'openai/gpt-4o-mini', 'meta-llama/llama-3-8b-instruct:free'],
};

export const Settings: React.FC<SettingsProps> = ({ settings, onSave, onNavigate }) => {
  const [provider, setProvider] = useState(settings.apiProvider);
  const [apiKey, setApiKey] = useState(settings.apiKey);
  const [customEndpoint, setCustomEndpoint] = useState(settings.customEndpoint || '');
  const [customModel, setCustomModel] = useState(settings.customModel || PROVIDER_MODELS[settings.apiProvider][0]);
  const [theme, setTheme] = useState(settings.theme);
  const [autoCopy, setAutoCopy] = useState(settings.autoCopy);
  const [shortcut, setShortcut] = useState(settings.keyboardShortcut);
  const [showKey, setShowKey] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  
  // Windows startup settings state
  const [isStartup, setIsStartup] = useState(false);

  useEffect(() => {
    // Read startup setting from Electron main process
    if (window.electronAPI && typeof window.electronAPI.getIsStartup === 'function') {
      window.electronAPI.getIsStartup().then((val) => {
        setIsStartup(val);
      });
    }
  }, []);

  const handleProviderChange = (newProvider: any) => {
    setProvider(newProvider);
    setCustomModel(PROVIDER_MODELS[newProvider]?.[0] || '');
  };

  const handleSave = async () => {
    onSave({
      apiProvider: provider,
      apiKey,
      customEndpoint,
      customModel,
      theme,
      autoCopy,
      keyboardShortcut: shortcut,
    });
    
    // Save startup state
    if (window.electronAPI && typeof window.electronAPI.setIsStartup === 'function') {
      await window.electronAPI.setIsStartup(isStartup);
    }
    
    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
    }, 2000);
  };

  return (
    <div className="flex flex-col h-full p-5 justify-between">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-neutral-100 dark:border-brand-900/20 pb-3">
        <button
          onClick={() => onNavigate('home')}
          className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-900 dark:text-brand-300 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-brand-900/30 transition-all duration-200"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h2 className="text-sm font-bold text-neutral-800 dark:text-neutral-200">Settings</h2>
          <p className="text-[10px] text-neutral-400 dark:text-neutral-500 font-medium">Configure desktop options</p>
        </div>
      </div>

      {/* Main Settings Form */}
      <div className="flex-1 overflow-y-auto my-3 pr-1 space-y-4">
        {/* API Settings Section */}
        <div className="space-y-3">
          <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
            AI Provider
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(['gemini', 'claude', 'openai', 'openrouter'] as const).map((prov) => (
              <button
                key={prov}
                onClick={() => handleProviderChange(prov)}
                className={`py-2 px-3 text-xs rounded-xl border text-center font-medium capitalize transition-all duration-200 ${
                  provider === prov
                    ? 'bg-brand-600/10 border-brand-500 text-brand-600 dark:text-brand-400 dark:bg-brand-500/10'
                    : 'bg-white/50 dark:bg-brand-950/20 border-neutral-100 dark:border-brand-900/30 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-brand-900/10'
                }`}
              >
                {prov}
              </button>
            ))}
          </div>
        </div>

        {/* API Key */}
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
            API Key
          </label>
          <div className="relative">
            <input
              type={showKey ? 'text' : 'password'}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={`Enter your ${provider} API key`}
              className="w-full text-xs py-2.5 pl-3 pr-10 rounded-xl border border-neutral-100 dark:border-brand-900/30 bg-white/50 dark:bg-brand-950/40 text-neutral-800 dark:text-neutral-200 focus:outline-none focus:border-brand-500 transition-colors"
            />
            <button
              onClick={() => setShowKey(!showKey)}
              className="absolute right-3 top-2.5 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200"
            >
              {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Model Selection */}
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
            AI Model
          </label>
          <select
            value={customModel}
            onChange={(e) => setCustomModel(e.target.value)}
            className="w-full text-xs py-2.5 px-3 rounded-xl border border-neutral-100 dark:border-brand-900/30 bg-white dark:bg-brand-950 text-neutral-800 dark:text-neutral-200 focus:outline-none focus:border-brand-500 transition-colors"
          >
            {PROVIDER_MODELS[provider]?.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
            <option value="custom">Custom Model Name...</option>
          </select>
          {customModel === 'custom' && (
            <input
              type="text"
              placeholder="e.g. gpt-4-turbo"
              value={customModel === 'custom' ? '' : customModel}
              onChange={(e) => setCustomModel(e.target.value)}
              className="w-full text-xs py-2 px-3 mt-1.5 rounded-xl border border-neutral-100 dark:border-brand-900/30 bg-white/50 dark:bg-brand-950/40 text-neutral-800 dark:text-neutral-200 focus:outline-none focus:border-brand-500"
            />
          )}
        </div>

        {/* Custom Endpoint (For OpenAI Compatible API) */}
        {provider === 'openai' && (
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              Custom Endpoint <span className="text-[10px] text-neutral-400 font-normal">(Optional)</span>
            </label>
            <input
              type="text"
              placeholder="https://api.openai.com/v1/chat/completions"
              value={customEndpoint}
              onChange={(e) => setCustomEndpoint(e.target.value)}
              className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-100 dark:border-brand-900/30 bg-white/50 dark:bg-brand-950/40 text-neutral-800 dark:text-neutral-200 focus:outline-none focus:border-brand-500"
            />
          </div>
        )}

        {/* Theme Settings */}
        <div className="flex items-center justify-between py-1 border-t border-neutral-50 dark:border-brand-900/10 pt-3">
          <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">Theme</span>
          <div className="flex items-center gap-1 bg-neutral-100 dark:bg-brand-900/30 p-0.5 rounded-xl">
            <button
              onClick={() => setTheme('light')}
              className={`p-1.5 rounded-lg flex items-center gap-1 text-xs transition-all duration-200 ${
                theme === 'light'
                  ? 'bg-white text-neutral-800 shadow-sm'
                  : 'text-neutral-400 hover:text-neutral-600'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setTheme('dark')}
              className={`p-1.5 rounded-lg flex items-center gap-1 text-xs transition-all duration-200 ${
                theme === 'dark'
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-neutral-400 hover:text-brand-200'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Auto Copy Preference */}
        <div className="flex items-center justify-between py-1">
          <div>
            <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">Auto Copy</span>
            <p className="text-[10px] text-neutral-400 dark:text-neutral-500">Copy output immediately after generation</p>
          </div>
          <button
            onClick={() => setAutoCopy(!autoCopy)}
            className={`w-10 h-5 flex items-center rounded-full p-0.5 transition-all duration-300 ${
              autoCopy ? 'bg-brand-600' : 'bg-neutral-200 dark:bg-brand-900/40'
            }`}
          >
            <div
              className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-300 ${
                autoCopy ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Launch on Windows Startup Setting */}
        <div className="flex items-center justify-between py-1">
          <div>
            <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">Launch on Startup</span>
            <p className="text-[10px] text-neutral-400 dark:text-neutral-500">Start application on Windows login</p>
          </div>
          <button
            onClick={() => setIsStartup(!isStartup)}
            className={`w-10 h-5 flex items-center rounded-full p-0.5 transition-all duration-300 ${
              isStartup ? 'bg-brand-600' : 'bg-neutral-200 dark:bg-brand-900/40'
            }`}
          >
            <div
              className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-300 ${
                isStartup ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Keyboard Shortcut Input */}
        <div className="space-y-1.5 border-t border-neutral-50 dark:border-brand-900/10 pt-3">
          <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
            Keyboard Shortcut
          </label>
          <input
            type="text"
            value={shortcut}
            onChange={(e) => setShortcut(e.target.value)}
            className="w-full text-xs py-2 px-3 rounded-xl border border-neutral-100 dark:border-brand-900/30 bg-white/50 dark:bg-brand-950/40 text-neutral-800 dark:text-neutral-200 focus:outline-none focus:border-brand-500 font-mono font-bold"
            placeholder="e.g. Ctrl+Shift+Space"
          />
          <p className="text-[9px] text-neutral-400 dark:text-neutral-500">
            Use standard modifiers (Ctrl, Alt, Shift) joined by + (e.g. Ctrl+Shift+Space, Alt+Shift+S).
          </p>
        </div>
      </div>

      {/* Save Button */}
      <button
        onClick={handleSave}
        className={`w-full py-2.5 rounded-xl text-xs font-semibold shadow-md flex items-center justify-center gap-1.5 transition-all duration-300 ${
          saveSuccess
            ? 'bg-green-600 hover:bg-green-700 text-white'
            : 'bg-brand-600 hover:bg-brand-700 text-white hover:shadow-brand-500/20'
        }`}
      >
        {saveSuccess ? (
          <>
            <Check className="w-4 h-4 animate-bounce" /> Saved Successfully!
          </>
        ) : (
          <>
            <Sparkles className="w-4 h-4" /> Save Preferences
          </>
        )}
      </button>
    </div>
  );
};
