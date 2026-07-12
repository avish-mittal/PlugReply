import React, { useEffect, useRef, useState } from 'react';

export const Capture: React.FC = () => {
  const [screenshotUrl, setScreenshotUrl] = useState<string>('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  
  const displayId = new URLSearchParams(window.location.search).get('displayId') || '';

  useEffect(() => {
    if (displayId) {
      window.electronAPI.getScreenshot(displayId).then((url) => {
        setScreenshotUrl(url);
      });
    }
  }, [displayId]);

  useEffect(() => {
    if (!screenshotUrl || !canvasRef.current) return;

    const canvas = canvasRef.current;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Initial overlay draw (semi-transparent dark overlay)
    drawOverlay(ctx, 0, 0, 0, 0);

    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let currentX = 0;
    let currentY = 0;

    function drawOverlay(
      context: CanvasRenderingContext2D,
      sx: number,
      sy: number,
      w: number,
      h: number
    ) {
      const cw = canvas.width;
      const ch = canvas.height;

      // Clear previous drawing
      context.clearRect(0, 0, cw, ch);

      // Draw dark background mask
      context.fillStyle = 'rgba(0, 0, 0, 0.45)';
      context.fillRect(0, 0, cw, ch);

      if (w > 0 && h > 0) {
        // Cut out the selected crop area (make it fully transparent)
        context.save();
        context.globalCompositeOperation = 'destination-out';
        context.fillRect(sx, sy, w, h);
        context.restore();

        // Draw dashed selection border
        context.strokeStyle = '#8b5cf6'; // Brand purple
        context.lineWidth = 2;
        context.setLineDash([6, 4]);
        context.strokeRect(sx, sy, w, h);

        // Draw helper size pill above or below selection
        const text = `${Math.round(w)} x ${Math.round(h)}`;
        context.font = 'bold 12px sans-serif';
        const textWidth = context.measureText(text).width;
        const tooltipW = textWidth + 16;
        const tooltipH = 24;
        const tooltipX = Math.max(8, Math.min(cw - tooltipW - 8, sx + (w - tooltipW) / 2));
        const tooltipY = sy - tooltipH - 8 > 8 ? sy - tooltipH - 8 : sy + h + 8;

        // Tooltip background
        context.fillStyle = '#1e1b4b'; // Sleek dark blue/indigo
        context.beginPath();
        context.roundRect(tooltipX, tooltipY, tooltipW, tooltipH, 4);
        context.fill();

        // Tooltip text
        context.fillStyle = '#ede9fe'; // Light purple/white
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(text, tooltipX + tooltipW / 2, tooltipY + tooltipH / 2);
      }
    }

    const handleMouseDown = (e: MouseEvent) => {
      isDragging = true;
      startX = e.clientX;
      startY = e.clientY;
      currentX = startX;
      currentY = startY;
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      currentX = e.clientX;
      currentY = e.clientY;

      const x = Math.min(startX, currentX);
      const y = Math.min(startY, currentY);
      const w = Math.abs(currentX - startX);
      const h = Math.abs(currentY - startY);

      drawOverlay(ctx, x, y, w, h);
    };

    const handleMouseUp = () => {
      if (!isDragging) return;
      isDragging = false;

      const x = Math.min(startX, currentX);
      const y = Math.min(startY, currentY);
      const w = Math.abs(currentX - startX);
      const h = Math.abs(currentY - startY);

      // If selection is too small, cancel/do nothing
      if (w < 10 || h < 10) {
        drawOverlay(ctx, 0, 0, 0, 0);
        return;
      }

      // Crop the image and save
      cropImage(x, y, w, h);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        window.electronAPI.cancelCapture();
      }
    };

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      drawOverlay(ctx, 0, 0, 0, 0);
    };

    canvas.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);

    return () => {
      canvas.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
    };
  }, [screenshotUrl]);

  const cropImage = (x: number, y: number, w: number, h: number) => {
    if (!screenshotUrl) return;
    
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      
      // Scale coordinates from CSS pixels to natural image pixels
      const scaleX = img.naturalWidth / window.innerWidth;
      const scaleY = img.naturalHeight / window.innerHeight;
      
      const cropX = x * scaleX;
      const cropY = y * scaleY;
      const cropW = w * scaleX;
      const cropH = h * scaleY;
      
      canvas.width = cropW;
      canvas.height = cropH;
      
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      
      ctx.drawImage(img, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
      const croppedDataUrl = canvas.toDataURL('image/png');
      
      window.electronAPI.saveCrop(croppedDataUrl);
    };
    img.src = screenshotUrl;
  };

  if (!screenshotUrl) {
    return null; // Don't render until screenshot is fetched from main process
  }

  return (
    <div
      ref={containerRef}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        backgroundImage: `url(${screenshotUrl})`,
        backgroundSize: '100% 100%',
        backgroundRepeat: 'no-repeat',
        cursor: 'crosshair',
        userSelect: 'none',
        zIndex: 99999999
      }}
    >
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%'
        }}
      />
    </div>
  );
};
