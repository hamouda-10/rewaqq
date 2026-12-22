import type { CropTarget } from '../types';

interface CroppedThumbProps {
  src: string;
  alt: string;
  crop: CropTarget;
  className?: string;
  smooth?: boolean;
  extraZoom?: number;
  offsetX?: number;
  offsetY?: number;
}

export function CroppedThumb({
  src,
  alt,
  crop,
  className = '',
  smooth = true,
  extraZoom = 1,
  offsetX = 0,
  offsetY = 0,
}: CroppedThumbProps) {
  const effectiveZoom = crop.zoom * extraZoom;
  // Clamp crop target so scaled image stays tightly covering container edges
  const clampedCx = Math.max(0.5 / effectiveZoom, Math.min(1 - 0.5 / effectiveZoom, crop.cx + offsetX));
  const clampedCy = Math.max(0.28 / effectiveZoom, Math.min(1 - 0.28 / effectiveZoom, crop.cy + offsetY));

  return (
    <div
      className={`relative overflow-hidden bg-[#e5dfd3] ${className}`}
    >
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        decoding="sync"
        draggable={false}
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: `${effectiveZoom * 100}%`,
          maxWidth: 'none',
          height: 'auto',
          imageRendering: 'auto',
          transform: `translate(-${clampedCx * 100}%, -${clampedCy * 100}%) translateZ(0)`,
          transition: smooth
            ? 'transform 0.7s cubic-bezier(0.2, 0.7, 0.1, 1), width 0.7s cubic-bezier(0.2, 0.7, 0.1, 1)'
            : 'none',
          willChange: 'transform, width',
        }}
      />
    </div>
  );
}
