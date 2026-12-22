import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Compass,
  Heart,
  HelpCircle,
  MapPin,
  Maximize2,
  Move,
  Share2,
  Volume2,
  X,
} from 'lucide-react';
import type { Artifact, Hotspot } from '../types';
import { CroppedThumb } from './CroppedThumb';

interface DetailCardProps {
  artifact: Artifact;
  activeHotspot: Hotspot | null;
  onClearHotspot: () => void;
  isSaved: boolean;
  onToggleSave: () => void;
  onNext: () => void;
  isLast: boolean;
  onOpenHelp: () => void;
  onOpenMap: () => void;
  onOpenFullViewer: () => void;
  onShare: () => void;
  isSpeaking: boolean;
  onToggleSpeak: (text: string) => void;
  pointerOffset: { mx: number; my: number };
  depthEnabled: boolean;
  isMobile: boolean;
}

export function DetailCard({
  artifact,
  activeHotspot,
  onClearHotspot,
  isSaved,
  onToggleSave,
  onNext,
  isLast,
  onOpenHelp,
  onOpenMap,
  onOpenFullViewer,
  onShare,
  isSpeaking,
  onToggleSpeak,
  pointerOffset,
  depthEnabled,
  isMobile,
}: DetailCardProps) {
  const [cardHidden, setCardHidden] = useState(false);
  const [tab, setTab] = useState<'overview' | 'history'>('overview');
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [loupe, setLoupe] = useState<{
    active: boolean;
    ox: number;
    oy: number;
  }>({ active: false, ox: 0, oy: 0 });

  const dragRef = useRef<{
    startX: number;
    startY: number;
    ox: number;
    oy: number;
  } | null>(null);

  // Reveal card automatically when a hotspot is clicked
  useEffect(() => {
    if (activeHotspot) {
      setCardHidden(false);
      setTab('overview');
    }
  }, [activeHotspot]);

  // Reset tab & loupe gently when switching artifact
  useEffect(() => {
    setLoupe({ active: false, ox: 0, oy: 0 });
  }, [artifact.id]);

  const onMoveHandleDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (isMobile) return;
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      ox: dragOffset.x,
      oy: dragOffset.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onMoveHandleMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current) return;
    setDragOffset({
      x: dragRef.current.ox + (e.clientX - dragRef.current.startX),
      y: dragRef.current.oy + (e.clientY - dragRef.current.startY),
    });
  };

  const onMoveHandleUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    dragRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const activeCrop = activeHotspot ? activeHotspot.crop : artifact.cardCrop;
  const headingLabel = activeHotspot
    ? activeHotspot.label
    : tab === 'overview'
    ? 'الوصف'
    : 'التاريخ والموقع';
  const bodyCopy = activeHotspot ? activeHotspot.note : artifact.summary;

  const speechText = activeHotspot
    ? `${artifact.title}. ${activeHotspot.label}. ${activeHotspot.note}`
    : tab === 'history'
    ? `${artifact.title}. موقع التواجد: ${artifact.currentMuseum} في ${artifact.currentCity}، ${artifact.country}. ${artifact.history}`
    : `${artifact.title}. ${artifact.civilization}. ${artifact.summary}`;

  const px = depthEnabled && !isMobile ? pointerOffset.mx * -12 : 0;
  const py = depthEnabled && !isMobile ? pointerOffset.my * -12 : 0;
  const rotY = depthEnabled && !isMobile ? pointerOffset.mx * -2.6 : 0;
  const rotX = depthEnabled && !isMobile ? pointerOffset.my * 2.6 : 0;

  const handleLoupeMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isMobile) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    // Scale gently inside cropped image coords
    const scale = activeCrop.zoom;
    setLoupe({
      active: true,
      ox: (nx * 0.45) / scale,
      oy: (ny * 0.45) / scale,
    });
  };

  const wrapperStyle = isMobile
    ? {
        position: 'fixed' as const,
        left: '12px',
        right: '12px',
        bottom: '74px',
        zIndex: 25,
      }
    : {
        position: 'fixed' as const,
        left: '3.6vw',
        top: '48%',
        width: 'min(334px, 27.5vw)',
        zIndex: 25,
        transform: `translate3d(${dragOffset.x + px}px, calc(-50% + ${
          dragOffset.y + py
        }px), 0) perspective(1100px) rotateY(${rotY}deg) rotateX(${rotX}deg)`,
        transformStyle: 'preserve-3d' as const,
      };

  return (
    <section aria-label={`بطاقة تفاصيل ${artifact.title}`} style={wrapperStyle}>
      {/* Top Row of 4 Round Floating Glass Buttons */}
      <div className="mb-2 flex items-center justify-between px-1">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label={isSpeaking ? 'إيقاف الدليل الصوتي' : 'تشغيل الدليل الصوتي'}
            aria-pressed={isSpeaking}
            onClick={() => onToggleSpeak(speechText)}
            className={`glass flex h-[30px] w-[30px] cursor-pointer items-center justify-center rounded-full border transition hover:scale-105 ${
              isSpeaking
                ? 'bg-white/85 text-[var(--blue)]'
                : 'text-[var(--ink)] hover:bg-white/65'
            }`}
          >
            {isSpeaking ? (
              <span className="flex h-[12px] items-end gap-[2px]" aria-hidden="true">
                <span className="eq-bar-1 block w-[2px] rounded-full bg-[var(--blue)]" />
                <span className="eq-bar-2 block w-[2px] rounded-full bg-[var(--blue)]" />
                <span className="eq-bar-3 block w-[2px] rounded-full bg-[var(--blue)]" />
              </span>
            ) : (
              <Volume2 size={14} />
            )}
          </button>

          {!isMobile && (
            <button
              type="button"
              aria-label="تحريك البطاقة (انقر مرتين لإعادتها)"
              title="اسحب لتحريك البطاقة · انقر مرتين لإعادتها"
              onPointerDown={onMoveHandleDown}
              onPointerMove={onMoveHandleMove}
              onPointerUp={onMoveHandleUp}
              onDoubleClick={() => setDragOffset({ x: 0, y: 0 })}
              className="glass flex h-[30px] w-[30px] cursor-grab items-center justify-center rounded-full border text-[var(--ink)] transition hover:scale-105 hover:bg-white/65 active:cursor-grabbing"
            >
              <Move size={13} />
            </button>
          )}

          <button
            type="button"
            aria-label="عرض الصورة الأصلية كاملة"
            title="عرض الصورة بجودتها الأصلية كاملة"
            onClick={onOpenFullViewer}
            className="glass flex h-[30px] w-[30px] cursor-pointer items-center justify-center rounded-full border text-[var(--ink)] transition hover:scale-105 hover:bg-white/65"
          >
            <Maximize2 size={13} />
          </button>

          <button
            type="button"
            aria-label="مشاركة رابط هذه القطعة"
            title="نسخ رابط مباشر لهذه القطعة"
            onClick={onShare}
            className="glass flex h-[30px] w-[30px] cursor-pointer items-center justify-center rounded-full border text-[var(--ink)] transition hover:scale-105 hover:bg-white/65"
          >
            <Share2 size={13} />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label={cardHidden ? 'إظهار البطاقة' : 'إخفاء البطاقة'}
            aria-pressed={cardHidden}
            onClick={() => setCardHidden((h) => !h)}
            className={`glass flex h-[30px] w-[30px] cursor-pointer items-center justify-center rounded-full border transition hover:scale-105 ${
              cardHidden
                ? 'bg-white/85 text-[var(--blue)]'
                : 'text-[var(--ink)] hover:bg-white/65'
            }`}
          >
            <X size={14} className={cardHidden ? 'rotate-45 transition-transform' : 'transition-transform'} />
          </button>
          <button
            type="button"
            aria-label="دليل التجول واختصارات لوحة المفاتيح"
            onClick={onOpenHelp}
            className="glass flex h-[30px] w-[30px] cursor-pointer items-center justify-center rounded-full border text-[var(--ink)] transition hover:scale-105 hover:bg-white/65"
          >
            <HelpCircle size={14} />
          </button>
        </div>
      </div>

      {/* Main Frosted Glass Detail Card Body */}
      <div
        className="glass rounded-[20px] transition-all duration-300"
        style={{
          padding: isMobile ? '9px' : '7px 7px 14px',
          opacity: cardHidden ? 0 : 1,
          transform: cardHidden ? 'translateY(8px) scale(0.96)' : 'translateY(0) scale(1)',
          pointerEvents: cardHidden ? 'none' : 'auto',
          transformOrigin: 'top center',
        }}
      >
        {isMobile ? (
          /* Mobile compact horizontal bottom sheet */
          <div className="flex items-start gap-3">
            <div className="relative h-[96px] w-[96px] shrink-0 overflow-hidden rounded-[13px]">
              <CroppedThumb
                src={artifact.image}
                alt={artifact.title}
                crop={activeCrop}
                className="h-full w-full"
              />
              {activeHotspot && (
                <button
                  type="button"
                  onClick={onClearHotspot}
                  className="glass absolute bottom-1 right-1 cursor-pointer rounded-full border px-2 py-0.5 font-ruqaa text-[11px] text-[var(--ink)]"
                >
                  لقطة مقربة
                </button>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="font-ruqaa m-0 text-[20px] font-bold leading-tight text-[var(--ink)]">
                {artifact.title}
              </h1>
              <p className="mt-0.5 truncate font-body text-[11px] text-[var(--soft)]">
                {artifact.currentMuseum} · {artifact.currentCity}
              </p>
              <p className="ruqaa-prose mt-1.5 line-clamp-2 font-body text-[11.5px] leading-relaxed text-[rgba(29,27,23,0.84)]">
                {bodyCopy}
              </p>
              <div className="mt-2 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onToggleSave}
                  className={`flex h-[28px] cursor-pointer items-center gap-1 rounded-full border px-3 font-ruqaa text-[13px] transition ${
                    isSaved
                      ? 'border-[var(--blue)] bg-white/80 text-[var(--blue)]'
                      : 'border-[rgba(29,27,23,0.18)] bg-transparent text-[var(--ink)] hover:bg-white/55'
                  }`}
                >
                  <Heart size={12} fill={isSaved ? 'currentColor' : 'none'} />
                  {isSaved ? 'محفوظة' : 'حفظ'}
                </button>
                <button
                  type="button"
                  onClick={onNext}
                  className="flex h-[28px] cursor-pointer items-center gap-1 rounded-full border border-[rgba(29,27,23,0.18)] bg-transparent px-3 font-ruqaa text-[13px] text-[var(--ink)] transition hover:bg-white/55"
                >
                  {isLast ? 'العودة للبداية' : 'القطعة التالية'}
                  <ArrowLeft size={12} />
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Desktop spatial-glass museum card */
          <>
            {/* Cropped photo with smooth close-up & interactive hover loupe */}
            <div
              onMouseMove={handleLoupeMove}
              onMouseLeave={() => setLoupe({ active: false, ox: 0, oy: 0 })}
              onClick={onOpenFullViewer}
              title="اضغط لعرض الصورة كاملة بجودتها الأصلية"
              className="relative w-full overflow-hidden rounded-[14px]"
              style={{ aspectRatio: '1 / 0.84', cursor: 'zoom-in' }}
            >
              <div key={artifact.id} className="card-img-enter h-full w-full">
                <CroppedThumb
                  src={artifact.image}
                  alt={artifact.title}
                  crop={activeCrop}
                  extraZoom={loupe.active ? 1.48 : 1}
                  offsetX={loupe.active ? loupe.ox : 0}
                  offsetY={loupe.active ? loupe.oy : 0}
                  className="h-full w-full"
                />
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (activeHotspot) {
                    onClearHotspot();
                  } else {
                    onOpenFullViewer();
                  }
                }}
                aria-label={activeHotspot ? 'العودة إلى المنظر العام' : 'عرض الواجهة الأصلية'}
                className="glass absolute bottom-2 right-2 cursor-pointer rounded-full border px-2.5 py-0.5 font-ruqaa text-[12px] text-[var(--ink)] transition hover:bg-white/75"
              >
                {activeHotspot ? 'لقطة مقربة · رجوع' : 'الواجهة · تكبير'}
              </button>
            </div>

            {/* Text & metadata with staggered luxury entrance */}
            <div key={`${artifact.id}-${activeHotspot?.id ?? 'main'}`} className="px-2.5 pt-3">
              <h1 className="reveal-1 font-ruqaa m-0 text-[25px] font-bold leading-[1.28] text-[var(--ink)]">
                {artifact.title}
              </h1>

              {/* Clean unboxed metadata line separated by middle dots */}
              <div className="reveal-2 mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-body text-[11.5px] text-[var(--soft)]">
                <span>{artifact.era}</span>
                <span aria-hidden="true">·</span>
                <span>{artifact.material}</span>
                <span aria-hidden="true">·</span>
                <span>{artifact.dimensions}</span>
              </div>

              {/* Current Museum Location Link */}
              <button
                type="button"
                onClick={onOpenMap}
                className="reveal-2 mt-2 flex w-full cursor-pointer items-center gap-1.5 border-0 border-t border-[var(--hair)] bg-transparent px-0 pt-2 text-right font-body text-[11.5px] text-[var(--ink)] transition hover:text-[var(--blue)]"
              >
                <MapPin size={13} className="shrink-0 text-[var(--blue)]" aria-hidden="true" />
                <span className="truncate font-medium">
                  {artifact.currentMuseum} — {artifact.currentCity}، {artifact.country}
                </span>
              </button>

              {/* Segmented functional toggle tabs */}
              {!activeHotspot && (
                <div className="reveal-3 mt-2.5 flex items-center gap-1 rounded-[10px] bg-[rgba(29,27,23,0.05)] p-0.5">
                  <button
                    type="button"
                    onClick={() => setTab('overview')}
                    className={`flex-1 cursor-pointer rounded-[8px] border-0 py-1 font-ruqaa text-[13.5px] transition-all duration-200 ${
                      tab === 'overview'
                        ? 'bg-white/85 font-bold text-[var(--ink)] shadow-sm'
                        : 'bg-transparent text-[var(--soft)] hover:text-[var(--ink)]'
                    }`}
                  >
                    النبذة
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('history')}
                    className={`flex-1 cursor-pointer rounded-[8px] border-0 py-1 font-ruqaa text-[13.5px] transition-all duration-200 ${
                      tab === 'history'
                        ? 'bg-white/85 font-bold text-[var(--ink)] shadow-sm'
                        : 'bg-transparent text-[var(--soft)] hover:text-[var(--ink)]'
                    }`}
                  >
                    الموقع والتاريخ
                  </button>
                </div>
              )}

              {/* Content body with stable min height */}
              <div className="reveal-4 mt-2.5 min-h-[118px]">
                <div className="mb-1 flex items-center justify-between">
                  <span className="font-ruqaa text-[13px] font-bold text-[var(--soft)]">
                    {headingLabel}
                  </span>
                  {activeHotspot && (
                    <button
                      type="button"
                      onClick={onClearHotspot}
                      className="cursor-pointer border-0 bg-transparent font-body text-[10.5px] text-[var(--blue)] hover:underline"
                    >
                      عرض الكل
                    </button>
                  )}
                </div>

                {activeHotspot || tab === 'overview' ? (
                  <p className="ruqaa-prose m-0 font-body text-[12px] leading-[1.68] text-[rgba(29,27,23,0.86)]">
                    {bodyCopy}
                  </p>
                ) : (
                  <div className="space-y-1.5 font-body text-[11.2px] leading-[1.58] text-[rgba(29,27,23,0.86)]">
                    <div className="flex items-start gap-1.5">
                      <Compass size={12} className="mt-1 shrink-0 text-[var(--soft)]" />
                      <span>
                        <strong className="font-medium text-[var(--ink)]">الأصل:</strong>{' '}
                        {artifact.originPlace}
                      </span>
                    </div>
                    <p className="m-0 border-t border-[var(--hair)] pt-1">
                      <strong className="font-medium text-[var(--ink)]">الجناح:</strong>{' '}
                      {artifact.hallWing}
                    </p>
                    <p className="m-0">
                      <strong className="font-medium text-[var(--ink)]">الاكتشاف:</strong>{' '}
                      {artifact.discoveryYear}
                    </p>
                    <p className="ruqaa-prose m-0 border-t border-[var(--hair)] pt-1 text-[var(--ink)]">
                      {artifact.significance}
                    </p>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleSave}
                  className={`flex h-[32px] cursor-pointer items-center justify-center gap-1.5 rounded-full border px-4 font-ruqaa text-[14px] transition duration-200 active:scale-95 ${
                    isSaved
                      ? 'border-[var(--blue)] bg-white/85 text-[var(--blue)]'
                      : 'border-[rgba(29,27,23,0.2)] bg-transparent text-[var(--ink)] hover:bg-white/60'
                  }`}
                >
                  <Heart size={13} fill={isSaved ? 'currentColor' : 'none'} className={isSaved ? 'badge-pop' : ''} />
                  <span>{isSaved ? 'محفوظة' : 'حفظ'}</span>
                </button>

                <button
                  type="button"
                  onClick={onNext}
                  className="flex h-[32px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[rgba(29,27,23,0.2)] bg-transparent px-4 font-ruqaa text-[14px] text-[var(--ink)] transition duration-200 hover:bg-white/60 active:scale-95"
                >
                  <span>{isLast ? 'العودة للبداية' : 'القطعة التالية'}</span>
                  <ArrowLeft size={13} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
