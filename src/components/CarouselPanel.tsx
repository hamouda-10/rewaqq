import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Artifact } from '../types';
import { CroppedThumb } from './CroppedThumb';

interface CarouselPanelProps {
  artifacts: Artifact[];
  currentIndex: number;
  onSelect: (index: number) => void;
  pointerOffset: { mx: number; my: number };
  depthEnabled: boolean;
}

export function CarouselPanel({
  artifacts,
  currentIndex,
  onSelect,
  pointerOffset,
  depthEnabled,
}: CarouselPanelProps) {
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{
    startX: number;
    startY: number;
    ox: number;
    oy: number;
  } | null>(null);

  // Slide window of 3 thumbnails centered near currentIndex
  const visibleCount = 3;
  const maxStart = Math.max(0, artifacts.length - visibleCount);
  const startIndex = Math.max(0, Math.min(maxStart, currentIndex - 1));

  const onHandlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      ox: dragOffset.x,
      oy: dragOffset.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onHandlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    setDragOffset({
      x: dragRef.current.ox + (e.clientX - dragRef.current.startX),
      y: dragRef.current.oy + (e.clientY - dragRef.current.startY),
    });
  };

  const onHandlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handlePrev = () => {
    onSelect((currentIndex - 1 + artifacts.length) % artifacts.length);
  };

  const handleNext = () => {
    onSelect((currentIndex + 1) % artifacts.length);
  };

  const px = depthEnabled ? pointerOffset.mx * -9 : 0;
  const py = depthEnabled ? pointerOffset.my * -9 : 0;
  const rotY = depthEnabled ? pointerOffset.mx * 2.2 : 0;
  const rotX = depthEnabled ? pointerOffset.my * -2.2 : 0;

  // Each thumbnail slot width (56px) + gap (6px) = 62px
  const slotStep = 62;

  return (
    <aside
      aria-label="مختارات القاعة"
      className="fixed top-1/2 z-20 hidden w-[252px] md:block"
      style={{
        right: 'max(66px, 4.8vw)',
        transform: `translate3d(${dragOffset.x + px}px, calc(-50% + ${
          dragOffset.y + py
        }px), 0) perspective(1100px) rotateY(${rotY}deg) rotateX(${rotX}deg)`,
        transformStyle: 'preserve-3d',
      }}
    >
      <div className="glass rounded-[20px] px-3 pb-3 pt-2.5">
        {/* Draggable header handle */}
        <div
          onPointerDown={onHandlePointerDown}
          onPointerMove={onHandlePointerMove}
          onPointerUp={onHandlePointerUp}
          onDoubleClick={() => setDragOffset({ x: 0, y: 0 })}
          title="اسحب لتحريك اللوحة · انقر مرتين لإعادتها"
          className="mb-2.5 cursor-grab text-center font-ruqaa text-[14.5px] tracking-wide text-[var(--soft)] active:cursor-grabbing"
        >
          روائع في القاعة
        </div>

        {/* Thumbnails row with RTL chevron buttons */}
        <div className="flex items-center justify-between gap-1.5">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="القطعة السابقة"
            className="flex h-[22px] w-[22px] shrink-0 cursor-pointer items-center justify-center rounded-full border border-[rgba(29,27,23,0.18)] bg-transparent text-[var(--ink)] transition hover:bg-white/60"
          >
            <ChevronRight size={13} />
          </button>

          <div
            className="overflow-hidden px-1 py-1"
            style={{ width: `${visibleCount * 56 + (visibleCount - 1) * 6 + 8}px` }}
          >
            <div
              className="flex gap-[6px]"
              style={{
                // RTL strip slides right (+translateX) as index grows
                transform: `translateX(${startIndex * slotStep}px)`,
                transition: 'transform 0.58s cubic-bezier(0.2, 0.7, 0.1, 1)',
              }}
            >
              {artifacts.map((art) => {
                const isCurrent = art.index === currentIndex;
                return (
                  <button
                    key={art.id}
                    type="button"
                    onClick={() => onSelect(art.index)}
                    aria-label={art.title}
                    aria-current={isCurrent ? 'true' : undefined}
                    className="group relative h-[56px] w-[56px] shrink-0 cursor-pointer rounded-[10px] border-0 bg-transparent p-0 transition-transform duration-200 hover:-translate-y-0.5"
                    style={{
                      outline: isCurrent ? '1.5px solid var(--ink)' : 'none',
                      outlineOffset: '3px',
                    }}
                  >
                    <CroppedThumb
                      src={art.image}
                      alt={art.title}
                      crop={art.thumbCrop}
                      className="h-full w-full rounded-[10px]"
                      smooth={false}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={handleNext}
            aria-label="القطعة التالية"
            className="flex h-[22px] w-[22px] shrink-0 cursor-pointer items-center justify-center rounded-full border border-[rgba(29,27,23,0.18)] bg-transparent text-[var(--ink)] transition hover:bg-white/60"
          >
            <ChevronLeft size={13} />
          </button>
        </div>

        {/* Pagination dots */}
        <div className="mt-2.5 flex items-center justify-center gap-1.5">
          {artifacts.map((art) => {
            const isCurrent = art.index === currentIndex;
            return (
              <button
                key={art.id}
                type="button"
                aria-label={`الانتقال إلى ${art.title}`}
                onClick={() => onSelect(art.index)}
                className="cursor-pointer rounded-full border-0 p-0 transition-all duration-200"
                style={{
                  width: isCurrent ? '7px' : '5px',
                  height: isCurrent ? '7px' : '5px',
                  backgroundColor: isCurrent
                    ? 'var(--ink)'
                    : 'rgba(29, 27, 23, 0.28)',
                }}
              />
            );
          })}
        </div>
      </div>
    </aside>
  );
}
