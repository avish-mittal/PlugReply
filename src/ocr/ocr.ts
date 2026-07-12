import { createWorker } from 'tesseract.js';

export async function runOcr(
  screenshot: string,
  onProgress: (status: string, progress: number) => void
): Promise<string> {
  const resolvedWorkerPath = new URL('./tesseract/worker.min.js', window.location.href).href;
  const resolvedCorePath = new URL('./tesseract/tesseract-core.wasm.js', window.location.href).href;
  const resolvedLangPath = new URL('./tesseract/', window.location.href).href;
  
  const worker = await createWorker('eng', 1, {
    workerPath: resolvedWorkerPath,
    corePath: resolvedCorePath,
    langPath: resolvedLangPath,
    cacheMethod: 'none',
    workerBlobURL: false,
    gzip: false,
    logger: (m) => {
      if (m.status) {
        onProgress(m.status, typeof m.progress === 'number' ? m.progress : 0);
      }
    }
  });
  
  try {
    const { data: { text } } = await worker.recognize(screenshot);
    return text.trim();
  } finally {
    await worker.terminate();
  }
}
