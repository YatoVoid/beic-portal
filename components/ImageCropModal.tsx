"use client";

import { useEffect, useRef, useState } from "react";

const CONTAINER_SIZE = 260;
const OUTPUT_SIZE = 512;
const MAX_ZOOM = 3;

export function ImageCropModal({
  src,
  saving,
  error,
  onCancel,
  onConfirm,
}: {
  src: string;
  saving: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: (blob: Blob) => void;
}) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{ startX: number; startY: number; startOffset: { x: number; y: number } } | null>(null);

  useEffect(() => {
    const img = new Image();
    img.onload = () => setNatural({ w: img.naturalWidth, h: img.naturalHeight });
    img.src = src;
  }, [src]);

  const baseScale = natural ? Math.max(CONTAINER_SIZE / natural.w, CONTAINER_SIZE / natural.h) : 1;
  const scale = baseScale * zoom;
  const displayW = natural ? natural.w * scale : 0;
  const displayH = natural ? natural.h * scale : 0;
  const maxOffsetX = Math.max(0, (displayW - CONTAINER_SIZE) / 2);
  const maxOffsetY = Math.max(0, (displayH - CONTAINER_SIZE) / 2);

  function clamp(value: { x: number; y: number }) {
    return {
      x: Math.min(maxOffsetX, Math.max(-maxOffsetX, value.x)),
      y: Math.min(maxOffsetY, Math.max(-maxOffsetY, value.y)),
    };
  }

  function handlePointerDown(e: React.PointerEvent) {
    (e.target as Element).setPointerCapture(e.pointerId);
    dragRef.current = { startX: e.clientX, startY: e.clientY, startOffset: offset };
    setDragging(true);
  }

  function handlePointerMove(e: React.PointerEvent) {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setOffset(clamp({ x: dragRef.current.startOffset.x + dx, y: dragRef.current.startOffset.y + dy }));
  }

  function handlePointerUp() {
    dragRef.current = null;
    setDragging(false);
  }

  function handleZoomChange(next: number) {
    setZoom(next);
    const nextBase = natural ? Math.max(CONTAINER_SIZE / natural.w, CONTAINER_SIZE / natural.h) : 1;
    const nextScale = nextBase * next;
    const nextDisplayW = natural ? natural.w * nextScale : 0;
    const nextDisplayH = natural ? natural.h * nextScale : 0;
    const nextMaxX = Math.max(0, (nextDisplayW - CONTAINER_SIZE) / 2);
    const nextMaxY = Math.max(0, (nextDisplayH - CONTAINER_SIZE) / 2);
    setOffset({
      x: Math.min(nextMaxX, Math.max(-nextMaxX, offset.x)),
      y: Math.min(nextMaxY, Math.max(-nextMaxY, offset.y)),
    });
  }

  function handleConfirm() {
    if (!natural) return;
    const cropSize = CONTAINER_SIZE / scale;
    let cropX = natural.w / 2 - CONTAINER_SIZE / (2 * scale) - offset.x / scale;
    let cropY = natural.h / 2 - CONTAINER_SIZE / (2 * scale) - offset.y / scale;
    cropX = Math.min(Math.max(cropX, 0), Math.max(0, natural.w - cropSize));
    cropY = Math.min(Math.max(cropY, 0), Math.max(0, natural.h - cropSize));

    const canvas = document.createElement("canvas");
    canvas.width = OUTPUT_SIZE;
    canvas.height = OUTPUT_SIZE;
    const ctx = canvas.getContext("2d");
    if (!ctx || !imgRef.current) return;
    ctx.drawImage(imgRef.current, cropX, cropY, cropSize, cropSize, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
    canvas.toBlob((blob) => {
      if (blob) onConfirm(blob);
    }, "image/png");
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 px-4">
      <div className="flex w-full max-w-sm flex-col gap-4 rounded-xl border border-line bg-paper-raised p-6">
        <div>
          <h2 className="font-display text-base font-bold">Set profile photo</h2>
          <p className="mt-0.5 text-xs text-ink-soft">Drag to reposition, use the slider to zoom.</p>
        </div>

        <div
          className="mx-auto touch-none select-none overflow-hidden rounded-full border-2 border-line"
          style={{ width: CONTAINER_SIZE, height: CONTAINER_SIZE, cursor: dragging ? "grabbing" : "grab" }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
        >
          {natural && (
            <img
              ref={imgRef}
              src={src}
              alt=""
              draggable={false}
              style={{
                position: "relative",
                width: displayW,
                height: displayH,
                top: "50%",
                left: "50%",
                transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
              }}
            />
          )}
        </div>

        <input
          type="range"
          min={1}
          max={MAX_ZOOM}
          step={0.01}
          value={zoom}
          onChange={(e) => handleZoomChange(Number(e.target.value))}
          aria-label="Zoom"
          className="w-full accent-green"
        />

        {error && <p className="text-xs text-rust">{error}</p>}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="rounded-md border border-line px-3 py-1.5 text-sm text-ink-soft hover:border-ink disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={saving || !natural}
            className="rounded-md bg-green px-3 py-1.5 text-sm font-semibold text-ink disabled:opacity-50"
          >
            {saving ? "Saving…" : "Set as profile photo"}
          </button>
        </div>
      </div>
    </div>
  );
}
