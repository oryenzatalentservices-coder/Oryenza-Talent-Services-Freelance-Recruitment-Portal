import React, { useState, useEffect, useRef, useCallback } from 'react';
import { X, Loader2 } from 'lucide-react';

export default function CropPhotoModal({
  file,
  onCancel,
  onConfirm,
  uploading = false,
  title = 'Crop your photo',
  aspectLabel = '1:1',
  frameWidth = 264,
  frameHeight = 264,
  outputWidth = 512,
  outputHeight = 512
}) {
  const [imgSrc, setImgSrc] = useState('');
  const [naturalSize, setNaturalSize] = useState({ w: 1, h: 1 });
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);

  const imgRef = useRef(null);
  const dragStartRef = useRef({ px: 0, py: 0, ox: 0, oy: 0 });

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setImgSrc(url);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !uploading) onCancel?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onCancel, uploading]);

  // Base cover scale so image fills frameWidth x frameHeight completely at zoom = 1
  const baseScale = Math.max(frameWidth / naturalSize.w, frameHeight / naturalSize.h);
  const effectiveScale = baseScale * zoom;
  const displayW = naturalSize.w * effectiveScale;
  const displayH = naturalSize.h * effectiveScale;

  const clampOffset = useCallback((x, y, z = zoom) => {
    const eff = baseScale * z;
    const maxX = Math.max(0, (naturalSize.w * eff - frameWidth) / 2);
    const maxY = Math.max(0, (naturalSize.h * eff - frameHeight) / 2);
    return {
      x: Math.max(-maxX, Math.min(maxX, x)),
      y: Math.max(-maxY, Math.min(maxY, y))
    };
  }, [baseScale, naturalSize, frameWidth, frameHeight, zoom]);

  const handleImageLoad = (e) => {
    const { naturalWidth, naturalHeight } = e.currentTarget;
    if (naturalWidth && naturalHeight) {
      setNaturalSize({ w: naturalWidth, h: naturalHeight });
      setOffset({ x: 0, y: 0 });
      setZoom(1);
    }
  };

  const handlePointerDown = (e) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setDragging(true);
    dragStartRef.current = { px: e.clientX, py: e.clientY, ox: offset.x, oy: offset.y };
  };

  const handlePointerMove = (e) => {
    if (!dragging) return;
    const dx = e.clientX - dragStartRef.current.px;
    const dy = e.clientY - dragStartRef.current.py;
    setOffset(clampOffset(dragStartRef.current.ox + dx, dragStartRef.current.oy + dy));
  };

  const handlePointerUp = () => setDragging(false);

  const handleZoomChange = (nextZoom) => {
    const clampedZ = Math.max(1, Math.min(3, Number(nextZoom)));
    setZoom(clampedZ);
    setOffset(prev => clampOffset(prev.x, prev.y, clampedZ));
  };

  const handleWheel = (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.08 : -0.08;
    handleZoomChange(zoom + delta);
  };

  const handleUsePhoto = () => {
    const img = imgRef.current;
    if (!img || !img.complete || uploading) return;

    const canvas = document.createElement('canvas');
    canvas.width = outputWidth;
    canvas.height = outputHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Map visible crop frame back to natural image coordinates
    const ratioX = outputWidth / frameWidth;
    const ratioY = outputHeight / frameHeight;
    const drawW = displayW * ratioX;
    const drawH = displayH * ratioY;
    const drawX = (outputWidth - drawW) / 2 + offset.x * ratioX;
    const drawY = (outputHeight - drawH) / 2 + offset.y * ratioY;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, outputWidth, outputHeight);
    ctx.drawImage(img, drawX, drawY, drawW, drawH);

    const outType = file?.type === 'image/png' ? 'image/png' : 'image/jpeg';
    const outExt = outType === 'image/png' ? 'png' : 'jpg';

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const croppedFile = new File([blob], `crop-${Date.now()}.${outExt}`, { type: outType });
        onConfirm?.(croppedFile);
      },
      outType,
      0.92
    );
  };

  if (!file) return null;

  return (
    <div
      data-lenis-prevent
      data-lenis-prevent-wheel
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={() => !uploading && onCancel?.()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[560px] bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col font-sans"
      >
        {/* Header */}
        <div className="px-6 py-4 flex items-center justify-between border-b border-slate-100">
          <h3 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
            {title}
          </h3>
          <button
            type="button"
            disabled={uploading}
            onClick={onCancel}
            className="w-8 h-8 rounded-xl hover:bg-slate-100 text-slate-500 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
            aria-label="Close crop dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-4">
          {/* Interactive Crop Stage */}
          <div
            onWheel={handleWheel}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className={`relative w-full h-[310px] rounded-2xl bg-[#111827] overflow-hidden flex items-center justify-center select-none touch-none ${
              dragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            {/* Source Image */}
            {imgSrc && (
              <img
                ref={imgRef}
                src={imgSrc}
                alt="Crop preview"
                onLoad={handleImageLoad}
                draggable={false}
                style={{
                  width: `${displayW}px`,
                  height: `${displayH}px`,
                  transform: `translate(${offset.x}px, ${offset.y}px)`
                }}
                className="max-w-none max-h-none pointer-events-none select-none will-change-transform"
              />
            )}

            {/* Rounded Cutout Frame with outer dark scrim */}
            <div
              style={{
                width: `${frameWidth}px`,
                height: `${frameHeight}px`,
                boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.62)'
              }}
              className="pointer-events-none absolute rounded-2xl border-2 border-white/95"
            />

            {/* Resolution pill badge */}
            <span className="pointer-events-none absolute top-3 left-3 px-2.5 py-1 rounded-full bg-slate-900/75 text-white text-[11px] font-bold font-mono tracking-tight backdrop-blur-xs border border-white/15">
              {aspectLabel} • {outputWidth}×{outputHeight} out
            </span>
          </div>

          {/* Zoom Slider */}
          <div className="flex items-center gap-4">
            <label htmlFor="avatar-zoom-slider" className="text-xs font-bold text-slate-600 shrink-0">
              Zoom
            </label>
            <input
              id="avatar-zoom-slider"
              type="range"
              min={1}
              max={3}
              step={0.01}
              value={zoom}
              onChange={(e) => handleZoomChange(e.target.value)}
              className="flex-1 h-2 bg-slate-200 rounded-full appearance-none cursor-pointer accent-[#2057e6]"
            />
            <span className="text-xs font-bold font-mono text-slate-800 w-12 text-right tabular-nums">
              {zoom.toFixed(2)}×
            </span>
          </div>

          <p className="text-xs text-slate-500">
            Drag to reposition. Use scroll wheel or slider to zoom. Saved when you click <strong className="text-slate-700">Use photo</strong>.
          </p>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-end gap-2.5 bg-white">
          <button
            type="button"
            disabled={uploading}
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={uploading || !imgSrc}
            onClick={handleUsePhoto}
            className="px-5 py-2 rounded-xl bg-[#2057e6] hover:bg-[#1a44b8] text-white text-xs font-bold shadow-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            {uploading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{uploading ? 'Uploading...' : 'Use photo'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
