import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Minus,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import type { Artifact } from '../types';

interface FullResViewerProps {
  open: boolean;
  artifacts: Artifact[];
  currentIndex: number;
  onSelectIndex: (index: number) => void;
  onClose: () => void;
}

export function FullResViewer({
  open,
  artifacts,
  currentIndex,
  onSelectIndex,
  onClose,
}: FullResViewerProps) {
  const artifact = artifacts[currentIndex];
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{
    x: number;
    y: number;
    ox: number;
    oy: number;
  } | null>(null);

  useEffect(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, [currentIndex, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      } else if (e.key === 'ArrowLeft') {
        e.stopPropagation();
        onSelectIndex(currentIndex + 1);
      } else if (e.key === 'ArrowRight') {
        e.stopPropagation();
        onSelectIndex(currentIndex - 1);
      } else if (e.key === '+' || e.key === '=') {
        setScale((s) => Math.min(4, +(s + 0.5).toFixed(2)));
      } else if (e.key === '-') {
        setScale((s) => {
          const next = Math.max(1, +(s - 0.5).toFixed(2));
          if (next === 1) setOffset({ x: 0, y: 0 });
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, currentIndex, onSelectIndex, onClose]);

  if (!open) return null;

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.stopPropagation();
    setScale((prev) => {
      const next = Math.max(1, Math.min(4, +(prev - e.deltaY * 0.0018).toFixed(2)));
      if (next <= 1.02) {
        setOffset({ x: 0, y: 0 });
      }
      return next;
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (scale <= 1.02) return;
    setDragging(true);
    dragRef.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    setOffset({
      x: dragRef.current.ox + (e.clientX - dragRef.current.x),
      y: dragRef.current.oy + (e.clientY - dragRef.current.y),
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current = null;
    setDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`عرض الصورة الأصلية لـ ${artifact.title}`}
      data-full-viewer="true"
      onWheel={handleWheel}
      className="fixed inset-0 z-50 flex flex-col bg-[#e9e3d8]"
    >
      {/* Clean top floating control bar */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-10 flex items-center justify-between p-4">
        <div className="glass-strong pointer-events-auto flex items-center gap-3 rounded-full px-4 py-1.5">
          <span className="font-ruqaa text-[18px] font-bold text-[var(--ink)]">
            {artifact.title}
          </span>
          <span className="hidden font-body text-[11.5px] text-[var(--soft)] sm:inline">
            {artifact.currentMuseum} · {artifact.currentCity}
          </span>
        </div>

        <div className="glass-strong pointer-events-auto flex items-center gap-1 rounded-full p-1">
          <button
            type="button"
            aria-label="تصغير"
            onClick={() =>
              setScale((s) => {
                const next = Math.max(1, +(s - 0.5).toFixed(2));
                if (next === 1) setOffset({ x: 0, y: 0 });
                return next;
              })
            }
            className="flex h-[32px] w-[32px] cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-[var(--ink)] hover:bg-white/60"
          >
            <Minus size={15} />
          </button>
          <span className="min-w-[42px] text-center font-body text-[11.5px] font-medium tabular-nums text-[var(--ink)]">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            aria-label="تكبير"
            onClick={() => setScale((s) => Math.min(4, +(s + 0.5).toFixed(2)))}
            className="flex h-[32px] w-[32px] cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-[var(--ink)] hover:bg-white/60"
          >
            <Plus size={15} />
          </button>
          {scale > 1 && (
            <button
              type="button"
              aria-label="إعادة الضبط"
              onClick={() => {
                setScale(1);
                setOffset({ x: 0, y: 0 });
              }}
              className="flex h-[32px] w-[32px] cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-[var(--blue)] hover:bg-white/60"
            >
              <RotateCcw size={14} />
            </button>
          )}
          <span className="mx-0.5 h-[18px] w-[1px] bg-[var(--hair)]" aria-hidden="true" />
          <a
            href={artifact.image}
            download={`${artifact.id}.jpg`}
            aria-label="تحميل الصورة الأصلية"
            title="تحميل الصورة بجودتها الأصلية"
            className="flex h-[32px] cursor-pointer items-center gap-1.5 rounded-full px-3 font-ruqaa text-[13.5px] text-[var(--ink)] no-underline hover:bg-white/60"
          >
            <Download size={14} />
            <span className="hidden sm:inline">تحميل الأصلية</span>
          </a>
          <button
            type="button"
            aria-label="إغلاق العرض الكامل"
            onClick={onClose}
            className="flex h-[32px] w-[32px] cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-[var(--ink)] hover:bg-white/70"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Unobstructed original-quality photo canvas */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={() => {
          if (scale > 1.2) {
            setScale(1);
            setOffset({ x: 0, y: 0 });
          } else {
            setScale(2.2);
          }
        }}
        className={`relative flex flex-1 items-center justify-center overflow-hidden p-4 pt-20 pb-16 sm:p-10 sm:pt-20 ${
          scale > 1 ? (dragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in'
        }`}
      >
        <img
          src={artifact.image}
          alt={artifact.title}
          referrerPolicy="no-referrer"
          decoding="sync"
          draggable={false}
          className="max-h-full max-w-full rounded-[12px] object-contain shadow-[0_18px_50px_rgba(70,56,30,0.14)] select-none"
          style={{
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
            transition: dragging ? 'none' : 'transform 0.28s cubic-bezier(0.2, 0.7, 0.1, 1)',
            willChange: 'transform',
          }}
        />
      </div>

      {/* Bottom prev/next switcher */}
      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-10 flex items-center justify-center">
        <div className="glass-strong pointer-events-auto flex items-center gap-2 rounded-full px-3 py-1.5">
          <button
            type="button"
            aria-label="الصورة السابقة"
            onClick={() => onSelectIndex(currentIndex - 1)}
            className="flex h-[30px] cursor-pointer items-center gap-1 rounded-full border-0 bg-transparent px-2.5 font-ruqaa text-[14px] text-[var(--ink)] hover:bg-white/60"
          >
            <ChevronRight size={15} />
            السابقة
          </button>
          <span className="min-w-[44px] text-center font-body text-[11.5px] font-medium tabular-nums text-[var(--soft)]">
            {currentIndex + 1} / {artifacts.length}
          </span>
          <button
            type="button"
            aria-label="الصورة التالية"
            onClick={() => onSelectIndex(currentIndex + 1)}
            className="flex h-[30px] cursor-pointer items-center gap-1 rounded-full border-0 bg-transparent px-2.5 font-ruqaa text-[14px] text-[var(--ink)] hover:bg-white/60"
          >
            التالية
            <ChevronLeft size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
