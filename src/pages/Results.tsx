import React, { useEffect, useState, useRef } from 'react';
import { ArrowLeft, Copy, Check, RefreshCw, AlertTriangle, Sparkles, Loader2, X } from 'lucide-react';
import type { AISettings } from '../ai/ai';
import { generateReply } from '../ai/ai';
import { chromeStorage } from '../store/store';
import { runOcr } from '../ocr/ocr';

interface ResultsProps {
  settings: AISettings & { theme: 'light' | 'dark'; autoCopy: boolean };
  onNavigate: (view: 'home' | 'settings' | 'results') => void;
}

export const Results: React.FC<ResultsProps> = ({ settings, onNavigate }) => {
  const [screenshot, setScreenshot] = useState<string>('');
  const [status, setStatus] = useState<string>('idle');
  const [ocrProgress, setOcrProgress] = useState<number>(0);
  const [ocrStatusText, setOcrStatusText] = useState<string>('Reading text...');
  const [extractedText, setExtractedText] = useState<string>('');
  const [reply, setReply] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [isRegenerating, setIsRegenerating] = useState<boolean>(false);
  const [rawStorageStatus, setRawStorageStatus] = useState<string>('loading');
  const [rawStorageReply, setRawStorageReply] = useState<string>('loading');
  
  const ocrInitialized = useRef(false);

  // Sync state from store on mount
  useEffect(() => {
    chromeStorage.local.get(['screenshot', 'status', 'extractedText', 'suggestedReply', 'error'], (res) => {
      if (res.screenshot) setScreenshot(res.screenshot);
      
      setRawStorageStatus(res.status === undefined ? 'undefined' : String(res.status));
      setRawStorageReply(res.suggestedReply === undefined ? 'undefined' : JSON.stringify(res.suggestedReply));

      // Self-healing check: if status is success but reply is empty, reset to ocr_pending
      if (res.status === 'success' && (!res.suggestedReply || !res.suggestedReply.trim())) {
        chromeStorage.local.set({ status: 'ocr_pending' });
        setStatus('ocr_pending');
      } else {
        if (res.status) setStatus(res.status);
      }
      
      if (res.extractedText) setExtractedText(res.extractedText);
      if (res.suggestedReply) setReply(res.suggestedReply);
      if (res.error) setError(res.error);
    });

    // Listen for storage changes to stay in sync
    const handleStorageChange = (changes: any) => {
      if (changes.screenshot) setScreenshot(changes.screenshot.newValue);
      if (changes.status) {
        setStatus(changes.status.newValue);
        setRawStorageStatus(changes.status.newValue === undefined ? 'undefined' : String(changes.status.newValue));
      }
      if (changes.extractedText) setExtractedText(changes.extractedText.newValue);
      if (changes.suggestedReply) {
        setReply(changes.suggestedReply.newValue);
        setRawStorageReply(changes.suggestedReply.newValue === undefined ? 'undefined' : JSON.stringify(changes.suggestedReply.newValue));
      }
      if (changes.error) setError(changes.error.newValue);
    };

    chromeStorage.onChanged.addListener(handleStorageChange);
    return () => chromeStorage.onChanged.removeListener(handleStorageChange);
  }, []);

  // Main OCR and AI process effect
  useEffect(() => {
    if (status !== 'ocr_pending' || ocrInitialized.current || !screenshot) return;
    ocrInitialized.current = true;

    const runOcrAndAiFlow = async () => {
      try {
        // 1. Update status to ocr_processing
        chromeStorage.local.set({ status: 'ocr_processing', error: '' });
        setStatus('ocr_processing');
        setOcrProgress(0);

        // 2. Call decoupled OCR service
        const text = await runOcr(screenshot, (statusText, progress) => {
          setOcrStatusText(`${statusText} (${Math.round(progress * 100)}%)`);
          setOcrProgress(progress);
        });

        const cleanedText = text.trim();
        chromeStorage.local.set({ extractedText: cleanedText });
        setExtractedText(cleanedText);

        if (!cleanedText) {
          throw new Error('No text could be extracted from the image. Please make sure the screenshot is clear and contains readable messages.');
        }

        // 3. Update status to generating
        chromeStorage.local.set({ status: 'generating' });
        setStatus('generating');

        // 4. Call AI service
        const suggestedReply = await generateReply(cleanedText, settings);
        
        // 5. Success
        chromeStorage.local.set({
          status: 'success',
          suggestedReply: suggestedReply
        });
        setReply(suggestedReply);
        setStatus('success');

        // Auto copy if enabled
        if (settings.autoCopy) {
          navigator.clipboard.writeText(suggestedReply);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }
      } catch (err: any) {
        console.error('OCR/AI Error:', err);
        const errMsg = err.message || 'An unexpected error occurred during processing.';
        chromeStorage.local.set({ status: 'error', error: errMsg });
        setStatus('error');
        setError(errMsg);
      } finally {
        ocrInitialized.current = false;
      }
    };

    runOcrAndAiFlow();
  }, [status, screenshot, settings]);

  const handleCopy = () => {
    if (!reply) return;
    navigator.clipboard.writeText(reply);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRegenerate = async () => {
    if (!extractedText || isRegenerating) return;
    setIsRegenerating(true);
    setError('');

    try {
      chromeStorage.local.set({ status: 'generating', suggestedReply: '' });
      setStatus('generating');
      setReply('');

      const suggestedReply = await generateReply(extractedText, settings);
      
      chromeStorage.local.set({
        status: 'success',
        suggestedReply: suggestedReply
      });
      setReply(suggestedReply);
      setStatus('success');

      if (settings.autoCopy) {
        navigator.clipboard.writeText(suggestedReply);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch (err: any) {
      console.error('Regenerate error:', err);
      const errMsg = err.message || 'Failed to regenerate reply.';
      chromeStorage.local.set({ status: 'error', error: errMsg });
      setStatus('error');
      setError(errMsg);
    } finally {
      setIsRegenerating(false);
    }
  };

  const handleClose = () => {
    if (window.electronAPI && typeof window.electronAPI.closeReplyWindow === 'function') {
      window.electronAPI.closeReplyWindow();
    }
  };

  return (
    <div className="flex flex-col h-full justify-between p-5">
      {/* Header (with drag region support for frameless windows) */}
      <div 
        className="flex items-center justify-between border-b border-neutral-100 dark:border-brand-900/20 pb-3"
        style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
      >
        <div className="flex items-center gap-3 select-none">
          <button
            onClick={() => onNavigate('home')}
            className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-900 dark:text-brand-300 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-brand-900/30 transition-all duration-200"
            style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h2 className="text-sm font-bold text-neutral-800 dark:text-neutral-200">Scan Results</h2>
            <p className="text-[10px] text-neutral-400 dark:text-neutral-500 font-medium">Your custom reply is ready</p>
          </div>
        </div>

        <button
          onClick={handleClose}
          className="p-1.5 rounded-lg text-neutral-500 hover:text-red-500 dark:text-brand-300 dark:hover:text-red-400 hover:bg-neutral-100 dark:hover:bg-brand-900/30 transition-all duration-200"
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
          title="Close"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto my-3 space-y-4 pr-1">
        {/* Screenshot Preview */}
        {screenshot && (
          <div className="relative rounded-2xl border border-neutral-100 dark:border-brand-900/30 bg-neutral-50 dark:bg-brand-950/20 overflow-hidden shadow-inner max-h-[160px] flex items-center justify-center group">
            <img
              src={screenshot}
              alt="Scanned chat preview"
              className="max-h-[160px] object-contain w-full"
            />
            {/* Shimmer Overlay during OCR */}
            {status === 'ocr_processing' && (
              <div className="absolute inset-0 bg-brand-950/40 backdrop-blur-[1px] flex flex-col items-center justify-center p-4">
                {/* Glowing Laser Line Sweep */}
                <div className="absolute left-0 w-full h-[3px] bg-gradient-to-r from-transparent via-brand-400 to-transparent shadow-[0_0_10px_#8b5cf6] animate-[pulse_1s_infinite] top-0 animate-[bounce_2s_infinite]" />
                <Loader2 className="w-6 h-6 text-brand-400 animate-spin mb-2" />
                <span className="text-xs font-semibold text-white tracking-wide">{ocrStatusText}</span>
              </div>
            )}
            {/* Shimmer Overlay during AI thinking */}
            {status === 'generating' && (
              <div className="absolute inset-0 bg-brand-950/20 backdrop-blur-[1px]" />
            )}
          </div>
        )}

        {/* Processing State Description */}
        {(status === 'ocr_processing' || status === 'generating') && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs text-brand-600 dark:text-brand-400 font-semibold px-1">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>{status === 'ocr_processing' ? ocrStatusText : 'Crafting Perfect Reply...'}</span>
            </div>
            <div className="h-12 w-full rounded-2xl shimmer-bg border border-brand-500/10" />
          </div>
        )}

        {/* Error State */}
        {status === 'error' && (
          <div className="p-4 rounded-2xl border border-red-100 dark:border-red-950/30 bg-red-50/50 dark:bg-red-950/10 flex gap-3 text-red-700 dark:text-red-400">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="text-xs">
              <h3 className="font-bold">Generation Error</h3>
              <p className="mt-1 leading-relaxed">{error}</p>
              <button
                onClick={handleRegenerate}
                className="mt-2.5 px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold transition-colors duration-200"
              >
                Retry Request
              </button>
            </div>
          </div>
        )}

        {/* AI Suggested Reply (Success State) */}
        {status === 'success' && reply && (
          <div className="space-y-2.5 animate-[fadeIn_0.3s_ease-out]">
            <span className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 px-1 block">
              Suggested Reply
            </span>
            <div className="w-full p-4 rounded-2xl bg-brand-500/5 dark:bg-brand-500/10 border-2 border-brand-500/20 shadow-md font-sans text-[13px] leading-relaxed text-neutral-800 dark:text-neutral-100 break-words selection:bg-brand-500/30">
              {reply}
            </div>
          </div>
        )}
      </div>

      {/* Diagnostic Debug Output */}
      <div className="mt-1 text-[9px] text-neutral-400 dark:text-neutral-500 text-center opacity-40 select-none">
        Status: {status} | Reply length: {reply?.length || 0} | ExtractedText: {extractedText ? 'yes' : 'no'} | Model: {settings.customModel || 'none'} | Provider: {settings.apiProvider || 'none'} | Error: {error || 'none'} | StorStatus: {rawStorageStatus} | StorReply: {rawStorageReply}
      </div>

      {/* Footer Controls (Buttons: Copy & Regenerate) */}
      {status === 'success' && reply && (
        <div className="flex gap-2">
          <button
            onClick={handleCopy}
            className={`flex-1 py-2.5 rounded-xl text-xs font-semibold shadow-md flex items-center justify-center gap-1.5 transition-all duration-300 ${
              copied
                ? 'bg-green-600 hover:bg-green-700 text-white'
                : 'bg-brand-600 hover:bg-brand-700 text-white hover:shadow-brand-500/20'
            }`}
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 animate-bounce" /> Copied!
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" /> Copy Message
              </>
            )}
          </button>

          <button
            onClick={handleRegenerate}
            disabled={isRegenerating}
            className="px-4 py-2.5 rounded-xl border border-neutral-100 dark:border-brand-900/30 bg-white/50 dark:bg-brand-950/40 hover:bg-neutral-50 dark:hover:bg-brand-900/20 text-neutral-600 dark:text-brand-300 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            title="Regenerate suggested reply"
          >
            <RefreshCw className={`w-4 h-4 ${isRegenerating ? 'animate-spin' : ''}`} />
          </button>
        </div>
      )}
    </div>
  );
};
