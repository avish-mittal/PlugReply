import React from 'react';
import { Crop, Monitor, Settings, Sparkles } from 'lucide-react';

interface HomeProps {
  onNavigate: (view: 'home' | 'settings' | 'results') => void;
  onStartCustomScan: () => void;
  onStartFullTabScan: () => void;
  hasPreviousResult: boolean;
}

export const Home: React.FC<HomeProps> = ({
  onNavigate,
  onStartCustomScan,
  onStartFullTabScan,
  hasPreviousResult,
}) => {
  return (
    <div className="flex flex-col h-full justify-between p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-brand-600 to-brand-400 flex items-center justify-center shadow-lg shadow-brand-500/20">
            <Sparkles className="w-4 h-4 text-white animate-pulse" />
          </div>
          <div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-neutral-900 to-neutral-700 dark:from-white dark:to-brand-200">
              PlugReply
            </h1>
            <p className="text-[10px] text-neutral-400 dark:text-neutral-500 font-medium tracking-wide uppercase">
              AI Chat Assistant
            </p>
          </div>
        </div>

        <button
          onClick={() => onNavigate('settings')}
          className="p-2 rounded-xl text-neutral-500 hover:text-neutral-900 dark:text-brand-300 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-brand-900/30 transition-all duration-200"
          title="Settings"
        >
          <Settings className="w-5 h-5" />
        </button>
      </div>

      {/* Hero / Action Section */}
      <div className="flex flex-col gap-4 my-auto">
        <button
          onClick={onStartCustomScan}
          className="group relative flex items-center gap-4 p-5 rounded-2xl border border-neutral-100 dark:border-brand-900/30 bg-white/50 dark:bg-brand-950/40 hover:bg-brand-50/50 dark:hover:bg-brand-900/10 hover:border-brand-200 dark:hover:border-brand-500/30 transition-all duration-300 shadow-sm"
        >
          <div className="w-12 h-12 rounded-xl bg-brand-50 dark:bg-brand-900/20 flex items-center justify-center text-brand-600 dark:text-brand-400 group-hover:scale-110 transition-transform duration-300">
            <Crop className="w-6 h-6" />
          </div>
          <div className="text-left">
            <h2 className="text-sm font-semibold text-neutral-800 dark:text-neutral-200 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors duration-200">
              Scan Custom Area
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              Drag a box over the chat conversation
            </p>
          </div>
          <div className="absolute right-4 w-1.5 h-1.5 rounded-full bg-brand-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
        </button>

        <button
          onClick={onStartFullTabScan}
          className="group relative flex items-center gap-4 p-5 rounded-2xl border border-neutral-100 dark:border-brand-900/30 bg-white/50 dark:bg-brand-950/40 hover:bg-brand-50/50 dark:hover:bg-brand-900/10 hover:border-brand-200 dark:hover:border-brand-500/30 transition-all duration-300 shadow-sm"
        >
          <div className="w-12 h-12 rounded-xl bg-brand-50 dark:bg-brand-900/20 flex items-center justify-center text-brand-600 dark:text-brand-400 group-hover:scale-110 transition-transform duration-300">
            <Monitor className="w-6 h-6" />
          </div>
          <div className="text-left">
            <h2 className="text-sm font-semibold text-neutral-800 dark:text-neutral-200 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors duration-200">
              Capture Full Screen
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              Instantly scan everything visible
            </p>
          </div>
          <div className="absolute right-4 w-1.5 h-1.5 rounded-full bg-brand-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
        </button>
      </div>

      {/* Footer */}
      <div className="text-center">
        {hasPreviousResult ? (
          <button
            onClick={() => onNavigate('results')}
            className="inline-flex items-center gap-1.5 text-xs text-brand-600 dark:text-brand-400 font-semibold hover:underline bg-brand-500/5 dark:bg-brand-500/10 px-3 py-1.5 rounded-full border border-brand-500/10 hover:border-brand-500/20 transition-all duration-200"
          >
            <Sparkles className="w-3.5 h-3.5" />
            View Latest Generated Reply
          </button>
        ) : (
          <span className="text-[11px] text-neutral-400 dark:text-neutral-500 font-medium">
            Ready to screenshot and reply
          </span>
        )}
      </div>
    </div>
  );
};
