import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import type { AppSettings, Artifact, Hotspot } from '../types';

interface SceneStageProps {
  artifacts: Artifact[];
  currentIndex: number;
  onSelectIndex: (index: number) => void;
  activeHotspotId: string | null;
  onSelectHotspot: (hotspot: Hotspot | null) => void;
  pointerOffset: { mx: number; my: number };
  settings: AppSettings;
  isMobile: boolean;
  onSceneClick: () => void;
  onOpenFullViewer: () => void;
}

export function SceneStage({
  artifacts,
  currentIndex,
  onSelectIndex,
  activeHotspotId,
  onSelectHotspot,
  pointerOffset,
  settings,
  isMobile,
  onSceneClick,
}: SceneStageProps) {
  const artifact = artifacts[currentIndex];
  const stageRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState({
    w: typeof window !== 'undefined' ? window.innerWidth : 1440,
    h: typeof window !== 'undefined' ? window.innerHeight : 900,
  });

  // Gentle camera inspection offset: panX (-1..1), panY (-1..1), zoom (1..1.65)
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const [showHint, setShowHint] = useState(true);
  const [hoveredHotspotId, setHoveredHotspotId] = useState<string | null>(null);
  const [isResetting, setIsResetting] = useState(false);

  const dragStartRef = useRef<{
    x: number;
    y: number;
    panX: number;
    panY: number;
    moved: boolean;
    pointerType: string;
    lastTime: number;
    lastX: number;
    vx: number;
  } | null>(null);
  const inertiaRafRef = useRef<number | null>(null);

  useEffect(() => {
    const onResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Reset camera framing smoothly when artifact changes
  useEffect(() => {
    if (inertiaRafRef.current) {
      cancelAnimationFrame(inertiaRafRef.current);
      inertiaRafRef.current = null;
    }
    setIsResetting(true);
    setPan({ x: 0, y: 0 });
    setZoom(1);
    const t = window.setTimeout(() => setIsResetting(false), 550);
    return () => window.clearTimeout(t);
  }, [artifact.id]);

  // Fade out helper hint after 6.5s
  useEffect(() => {
    const timer = window.setTimeout(() => setShowHint(false), 6500);
    return () => window.clearTimeout(timer);
  }, []);

  const resetView = useCallback(() => {
    if (inertiaRafRef.current) {
      cancelAnimationFrame(inertiaRafRef.current);
      inertiaRafRef.current = null;
    }
    setIsResetting(true);
    setPan({ x: 0, y: 0 });
    setZoom(1);
    window.setTimeout(() => setIsResetting(false), 560);
  }, []);

  // Compute exact 16:9 cover framing with focal alignment
  const AR = 16 / 9;
  const coverW = Math.max(viewport.w, viewport.h * AR);
  const coverH = coverW / AR;
  const depthScale = settings.depthParallax && !isMobile ? 1.035 : 1;
  const frameW = coverW * depthScale * zoom;
  const frameH = coverH * depthScale * zoom;

  const targetScreenX = isMobile ? viewport.w * 0.5 : viewport.w * 0.585;
  const targetScreenY = isMobile ? viewport.h * 0.36 : viewport.h * 0.49;

  const getSlideOffsets = (slideArtifact: Artifact, isActive: boolean) => {
    let left = targetScreenX - slideArtifact.focalX * frameW;
    let top = targetScreenY - slideArtifact.focalY * frameH;

    if (settings.depthParallax && !isMobile) {
      left += -pointerOffset.mx * 14;
      top += -pointerOffset.my * 9;
    }

    if (isActive) {
      const maxExtraPanX = Math.max(80, (frameW - viewport.w) * 0.5 + 32);
      const maxExtraPanY = Math.max(40, (frameH - viewport.h) * 0.5 + 24);
      left += pan.x * (zoom > 1.05 ? maxExtraPanX * 0.85 : Math.min(72, maxExtraPanX));
      top += pan.y * (zoom > 1.05 ? maxExtraPanY * 0.85 : Math.min(36, maxExtraPanY));
    }

    const minLeft = viewport.w - frameW;
    const minTop = viewport.h - frameH;
    if (left > 0) left = 0;
    if (left < minLeft) left = minLeft;
    if (top > 0) top = 0;
    if (top < minTop) top = minTop;

    return { left, top };
  };

  const activeOffset = getSlideOffsets(artifact, true);
  const angleDeg = Math.round(pan.x * 45);
  const isOffCenter = Math.abs(angleDeg) > 4 || zoom > 1.06;
  const hotspotsVisible =
    settings.hotspots && Math.abs(angleDeg) <= 14 && zoom <= 1.25;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    if (inertiaRafRef.current) {
      cancelAnimationFrame(inertiaRafRef.current);
      inertiaRafRef.current = null;
    }
    setIsDragging(true);
    setShowHint(false);
    setIsResetting(false);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
      moved: false,
      pointerType: e.pointerType,
      lastTime: performance.now(),
      lastX: e.clientX,
      vx: 0,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.hypot(dx, dy) > 5) {
      start.moved = true;
    }

    // On touch devices, wait for swipe release to navigate vertically between artifacts
    if (start.pointerType === 'touch' && zoom <= 1.05 && Math.abs(dy) > Math.abs(dx)) {
      return;
    }

    const now = performance.now();
    const dt = Math.max(8, now - start.lastTime);
    start.vx = ((e.clientX - start.lastX) / dt) * 16;
    start.lastTime = now;
    start.lastX = e.clientX;

    const sens = Math.max(260, frameW * 0.28);
    const nextX = Math.max(-1, Math.min(1, start.panX + dx / sens));
    const nextY = Math.max(-1, Math.min(1, start.panY + dy / (sens * 0.85)));
    setPan({ x: nextX, y: nextY });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    dragStartRef.current = null;
    setIsDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (!start) return;

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;

    // Touch vertical swipe navigates smoothly through all artifacts one by one
    if (
      start.pointerType === 'touch' &&
      zoom <= 1.05 &&
      Math.abs(dy) > 48 &&
      Math.abs(dy) > Math.abs(dx) * 1.25
    ) {
      if (dy < 0) {
        onSelectIndex(currentIndex + 1);
      } else {
        onSelectIndex(currentIndex - 1);
      }
      return;
    }

    if (!start.moved) {
      onSceneClick();
      return;
    }

    // Smooth gentle inertia on horizontal drag release
    const restMs = performance.now() - start.lastTime;
    if (restMs < 90 && Math.abs(start.vx) > 0.6) {
      let vx = start.vx / Math.max(260, frameW * 0.28);
      let currentX = pan.x;
      const step = () => {
        vx *= 0.88;
        currentX = Math.max(-1, Math.min(1, currentX + vx));
        setPan((prev) => ({ x: currentX, y: prev.y }));
        if (Math.abs(vx) > 0.001 && Math.abs(currentX) < 1) {
          inertiaRafRef.current = requestAnimationFrame(step);
        } else {
          inertiaRafRef.current = null;
        }
      };
      inertiaRafRef.current = requestAnimationFrame(step);
    }
  };

  // Ctrl/Cmd + Wheel zooms; normal wheel is handled at App level to scroll between artifacts
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      e.stopPropagation();
      setShowHint(false);
      setIsResetting(false);
      setZoom((prev) => {
        const next = Math.max(1, Math.min(1.8, prev - e.deltaY * 0.002));
        if (next <= 1.01) {
          setPan({ x: 0, y: 0 });
        }
        return next;
      });
    } else {
      setShowHint(false);
    }
  };

  // Ruler dragging
  const handleRulerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const startX = e.clientX;
    const startPanX = pan.x;
    setShowHint(false);
    setIsResetting(false);
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      setPan((prev) => ({
        ...prev,
        x: Math.max(-1, Math.min(1, startPanX + dx / 130)),
      }));
    };
    const onUp = (ev: PointerEvent) => {
      if (el.hasPointerCapture(ev.pointerId)) {
        el.releasePointerCapture(ev.pointerId);
      }
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
    };
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
  };

  const rulerLeft = isMobile
    ? viewport.w * 0.5
    : Math.min(viewport.w - 280, Math.max(410, activeOffset.left + artifact.focalX * frameW));
  const rulerBottom = isMobile ? 'auto' : '84px';
  const rulerTop = isMobile ? `${Math.round(viewport.h * 0.53)}px` : 'auto';

  const hintLeft = isMobile
    ? viewport.w * 0.5
    : Math.min(viewport.w - 300, Math.max(410, activeOffset.left + artifact.focalX * frameW));

  const arabicIndex = String(currentIndex + 1).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
  const arabicTotal = String(artifacts.length).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);

  return (
    <div
      ref={stageRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onWheel={handleWheel}
      className={`fixed inset-0 overflow-hidden bg-[#e9e3d8] touch-none ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
      aria-label={`منصة عرض ${artifact.title}`}
    >
      {/* Vertical full-resolution slide stack: butter-smooth scroll transition between all artifacts */}
      {artifacts.map((slideArt, idx) => {
        const delta = idx - currentIndex;
        const isActive = idx === currentIndex;
        const isNear = Math.abs(delta) <= 1;
        const slideOffset = getSlideOffsets(slideArt, isActive);

        return (
          <div
            key={slideArt.id}
            aria-hidden={!isActive}
            style={{
              position: 'absolute',
              inset: 0,
              overflow: 'hidden',
              transform: `translate3d(0, ${delta * 100}%, 0)`,
              transition: 'transform 0.72s cubic-bezier(0.22, 0.8, 0.2, 1)',
              willChange: 'transform',
              zIndex: isActive ? 2 : 1,
              pointerEvents: isActive ? 'auto' : 'none',
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: `${frameW}px`,
                height: `${frameH}px`,
                transform: `translate3d(${slideOffset.left}px, ${slideOffset.top}px, 0)`,
                transition:
                  isActive && isResetting
                    ? 'transform 0.52s cubic-bezier(0.2, 0.7, 0.1, 1), width 0.52s cubic-bezier(0.2, 0.7, 0.1, 1), height 0.52s cubic-bezier(0.2, 0.7, 0.1, 1)'
                    : 'none',
                willChange: 'transform',
              }}
            >
              <img
                src={slideArt.image}
                alt={`${slideArt.title} — ${slideArt.currentMuseum}، ${slideArt.currentCity}`}
                referrerPolicy="no-referrer"
                decoding="sync"
                fetchPriority={isActive || isNear ? 'high' : 'low'}
                draggable={false}
                className={`block h-full w-full object-cover select-none ${
                  isActive && !isDragging && zoom <= 1.01 ? 'hall-breathe' : ''
                }`}
                style={{
                  transform: 'translateZ(0)',
                }}
              />

              {/* Interactive Close-up Hotspots glued strictly to active sculpture */}
              {isActive &&
                slideArt.hotspots.map((hs) => {
                  const isSelected = activeHotspotId === hs.id;
                  const isHovered = hoveredHotspotId === hs.id;
                  const showLabel = isSelected || isHovered;
                  return (
                    <div
                      key={hs.id}
                      style={{
                        position: 'absolute',
                        left: `${hs.x * 100}%`,
                        top: `${hs.y * 100}%`,
                        transform: `translate(-50%, -50%) scale(${hotspotsVisible ? 1 : 0})`,
                        opacity: hotspotsVisible ? 1 : 0,
                        pointerEvents: hotspotsVisible ? 'auto' : 'none',
                        transition:
                          'transform 0.35s cubic-bezier(0.3, 1.5, 0.5, 1), opacity 0.25s ease',
                      }}
                    >
                      <button
                        type="button"
                        aria-label={`تفصيل: ${hs.label}`}
                        aria-pressed={isSelected}
                        onMouseEnter={() => setHoveredHotspotId(hs.id)}
                        onMouseLeave={() => setHoveredHotspotId(null)}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectHotspot(isSelected ? null : hs);
                        }}
                        className="relative flex h-[34px] w-[34px] cursor-pointer items-center justify-center rounded-full border-0 bg-transparent focus-visible:outline-2"
                      >
                        {!isSelected && (
                          <span
                            className="hotspot-ring pointer-events-none absolute h-[22px] w-[22px] rounded-full border border-white/95"
                            aria-hidden="true"
                          />
                        )}
                        <span
                          className="block rounded-full transition-all duration-200"
                          style={{
                            width: isSelected ? '15px' : '13px',
                            height: isSelected ? '15px' : '13px',
                            backgroundColor: isSelected ? 'var(--blue)' : '#ffffff',
                            border: isSelected
                              ? '3px solid #ffffff'
                              : '1px solid rgba(29,27,23,0.28)',
                            boxShadow: '0 2px 10px rgba(29,27,23,0.22)',
                            transform: isHovered && !isSelected ? 'scale(1.24)' : 'scale(1)',
                          }}
                        />
                      </button>

                      <div
                        className="glass pointer-events-none absolute top-1/2 whitespace-nowrap rounded-full px-3 py-1 font-ruqaa text-[13px] text-[var(--ink)]"
                        style={{
                          right: hs.x > 0.72 ? 'auto' : '38px',
                          left: hs.x > 0.72 ? '38px' : 'auto',
                          transform: `translateY(-50%) scale(${showLabel ? 1 : 0.92})`,
                          opacity: showLabel ? 1 : 0,
                          transition:
                            'opacity 0.2s ease, transform 0.24s cubic-bezier(0.2, 0.7, 0.1, 1)',
                        }}
                      >
                        {hs.label}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        );
      })}

      {/* Quiet vertical scroll-progress rail on outer right edge (desktop) */}
      {!isMobile && (
        <div
          aria-label="مؤشر التنقل بين القطع"
          className="glass fixed right-[14px] top-1/2 z-20 flex -translate-y-1/2 flex-col items-center gap-2 rounded-full px-1.5 py-2.5"
        >
          <button
            type="button"
            aria-label="القطعة السابقة"
            onClick={() => onSelectIndex(currentIndex - 1)}
            className="flex h-[20px] w-[20px] cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-[var(--soft)] hover:bg-white/60 hover:text-[var(--ink)]"
          >
            <ChevronUp size={13} />
          </button>

          <div className="flex flex-col items-center gap-[5px] py-0.5">
            {artifacts.map((item) => {
              const active = item.index === currentIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`${item.title}`}
                  title={item.title}
                  onClick={() => onSelectIndex(item.index)}
                  className="cursor-pointer rounded-full border-0 p-0 transition-all duration-300"
                  style={{
                    width: active ? '6px' : '4.5px',
                    height: active ? '14px' : '4.5px',
                    backgroundColor: active
                      ? 'var(--blue)'
                      : 'rgba(29, 27, 23, 0.28)',
                  }}
                />
              );
            })}
          </div>

          <button
            type="button"
            aria-label="القطعة التالية"
            onClick={() => onSelectIndex(currentIndex + 1)}
            className="flex h-[20px] w-[20px] cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-[var(--soft)] hover:bg-white/60 hover:text-[var(--ink)]"
          >
            <ChevronDown size={13} />
          </button>

          <span className="font-body text-[10px] font-medium tabular-nums text-[var(--soft)]">
            {arabicIndex}/{arabicTotal}
          </span>
        </div>
      )}

      {/* Subtle hint pill above vitrine */}
      <div
        className="glass pointer-events-none fixed z-10 whitespace-nowrap rounded-full px-4 py-1.5 font-ruqaa text-[14px] text-[var(--ink)]"
        style={{
          top: isMobile ? '66px' : '16%',
          left: `${hintLeft}px`,
          transform: `translateX(-50%) translateY(${showHint ? '0' : '-6px'})`,
          opacity: showHint ? 1 : 0,
          transition: 'opacity 0.45s ease, transform 0.45s ease',
        }}
      >
        مرّر للأسفل للتقليب بين القطع · اضغط النقاط للتفاصيل
      </div>

      {/* Quiet Turn / Inspection Ruler pill under vitrine */}
      <div
        role="slider"
        tabIndex={0}
        aria-label="زاوية استعراض القطعة"
        aria-valuemin={-45}
        aria-valuemax={45}
        aria-valuenow={angleDeg}
        onPointerDown={handleRulerPointerDown}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            setPan((p) => ({ ...p, x: Math.max(-1, p.x - 0.12) }));
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            setPan((p) => ({ ...p, x: Math.min(1, p.x + 0.12) }));
          } else if (e.key === 'Home' || e.key === '0') {
            resetView();
          }
        }}
        className="glass fixed z-10 flex h-[32px] cursor-ew-resize items-center gap-2 rounded-full px-3 select-none"
        style={{
          width: isMobile ? '174px' : '196px',
          left: `${rulerLeft}px`,
          top: rulerTop,
          bottom: rulerBottom,
          transform: 'translateX(-50%)',
        }}
      >
        <RotateCcw size={13} className="shrink-0 opacity-60" aria-hidden="true" />
        <div className="relative h-[14px] flex-1 overflow-hidden">
          <div
            className="ruler-ticks absolute inset-y-0 -inset-x-10"
            style={{
              transform: `translateX(${pan.x * 36}px)`,
              transition: isResetting ? 'transform 0.5s cubic-bezier(0.2,0.7,0.1,1)' : 'none',
            }}
          />
        </div>
        {isOffCenter ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              resetView();
            }}
            className="font-ruqaa shrink-0 cursor-pointer border-0 bg-transparent px-1 text-[13px] font-bold text-[var(--blue)] hover:underline"
          >
            الواجهة
          </button>
        ) : (
          <span className="shrink-0 min-w-[28px] text-left font-body text-[11px] font-medium tabular-nums text-[var(--ink)]">
            {zoom > 1.03 ? `${zoom.toFixed(1)}×` : `${angleDeg}°`}
          </span>
        )}
      </div>
    </div>
  );
}
