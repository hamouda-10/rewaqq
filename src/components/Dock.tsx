import {
  Award,
  Clock,
  Globe2,
  Heart,
  Home,
  LayoutGrid,
  LogOut,
  Pause,
  Play,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import type { PopoverKind } from '../types';
import { GlassLogo } from './GlassLogo';

interface DockProps {
  currentIndex: number;
  activePopover: PopoverKind;
  savedCount: number;
  autoTourActive: boolean;
  autoTourRunning: boolean;
  autoTourKey: number;
  onToggleAutoTour: () => void;
  onHome: () => void;
  onTogglePopover: (p: Exclude<PopoverKind, null>) => void;
  onFocusSearch: () => void;
  onResetTour: () => void;
  pointerOffset: { mx: number; my: number };
  depthEnabled: boolean;
  isMobile: boolean;
}

export function Dock({
  currentIndex,
  activePopover,
  savedCount,
  autoTourActive,
  autoTourRunning,
  autoTourKey,
  onToggleAutoTour,
  onHome,
  onTogglePopover,
  onFocusSearch,
  onResetTour,
  pointerOffset,
  depthEnabled,
  isMobile,
}: DockProps) {
  const isHomeActive = currentIndex === 0 && activePopover === null;

  const depthStyle =
    depthEnabled && !isMobile
      ? {
          transform: `translate3d(calc(-50% + ${pointerOffset.mx * -5}px), ${
            pointerOffset.my * -5
          }px, 0)`,
        }
      : { transform: 'translateX(-50%)' };

  const btnBase =
    'relative flex h-[32px] sm:h-[34px] cursor-pointer items-center justify-center gap-1.5 rounded-full border-0 transition-all duration-150 whitespace-nowrap shrink-0 active:scale-95';

  const getBtnClass = (active: boolean) =>
    active
      ? `${btnBase} bg-white/82 text-[var(--blue)] px-2 sm:px-3 shadow-sm`
      : `${btnBase} bg-transparent text-[var(--ink)] hover:bg-white/55 px-1.5 sm:px-2.5`;

  return (
    <nav
      aria-label="شريط التنقل الرئيسي"
      className="fixed left-1/2 z-30 max-w-[calc(100vw-16px)]"
      style={{
        bottom: isMobile ? '14px' : '22px',
        ...depthStyle,
      }}
    >
      <div className="glass relative flex h-[48px] items-center gap-0.5 overflow-hidden rounded-full px-1.5 sm:gap-1 sm:px-2.5">
        {/* Brand emblem & Arabic Ruq'ah wordmark */}
        <button
          type="button"
          onClick={onHome}
          aria-label="رِوَاق — الرئيسية"
          className="flex cursor-pointer items-center gap-2 rounded-full border-0 bg-transparent px-2 py-1 text-[var(--ink)] transition active:scale-95"
        >
          <GlassLogo size={17} />
          {!isMobile && (
            <span className="font-ruqaa text-[19px] font-bold leading-none">
              رِوَاق
            </span>
          )}
        </button>

        {!isMobile && (
          <span
            className="mx-1 h-[20px] w-[1px] bg-[var(--hair)]"
            aria-hidden="true"
          />
        )}

        {/* Home */}
        <button
          type="button"
          onClick={onHome}
          aria-label="الرئيسية"
          className={getBtnClass(isHomeActive)}
        >
          <Home size={16} />
          {!isMobile && <span className="font-ruqaa text-[14px]">الرئيسية</span>}
        </button>

        {/* Gallery */}
        <button
          type="button"
          onClick={() => onTogglePopover('gallery')}
          aria-label="المعرض"
          aria-expanded={activePopover === 'gallery'}
          className={getBtnClass(activePopover === 'gallery')}
        >
          <LayoutGrid size={16} />
          {!isMobile && <span className="font-ruqaa text-[14px]">المعرض</span>}
        </button>

        {/* Search */}
        <button
          type="button"
          onClick={onFocusSearch}
          aria-label="بحث"
          className={getBtnClass(false)}
        >
          <Search size={16} />
        </button>

        {/* World Museum Map */}
        <button
          type="button"
          onClick={() => onTogglePopover('map')}
          aria-label="خريطة أماكن الآثار في العالم"
          aria-expanded={activePopover === 'map'}
          className={getBtnClass(activePopover === 'map')}
        >
          <Globe2 size={16} />
          {!isMobile && <span className="font-ruqaa text-[14px]">الخريطة</span>}
        </button>

        {/* Historical Timeline */}
        <button
          type="button"
          onClick={() => onTogglePopover('timeline')}
          aria-label="الخط الزمني"
          aria-expanded={activePopover === 'timeline'}
          className={getBtnClass(activePopover === 'timeline')}
        >
          <Clock size={16} />
          {!isMobile && <span className="font-ruqaa text-[14px]">التاريخ</span>}
        </button>

        {/* Interactive Archaeology Quiz */}
        <button
          type="button"
          onClick={() => onTogglePopover('quiz')}
          aria-label="اختبار الآثار"
          aria-expanded={activePopover === 'quiz'}
          className={getBtnClass(activePopover === 'quiz')}
        >
          <Award size={16} />
          {!isMobile && <span className="font-ruqaa text-[14px]">اختبار</span>}
        </button>

        {/* Saved */}
        <button
          type="button"
          onClick={() => onTogglePopover('saved')}
          aria-label="القطع المحفوظة"
          aria-expanded={activePopover === 'saved'}
          className={getBtnClass(activePopover === 'saved')}
        >
          <Heart size={16} />
          {savedCount > 0 && (
            <span
              key={savedCount}
              className="badge-pop absolute -top-0.5 right-0.5 flex h-[15px] min-w-[15px] items-center justify-center rounded-full bg-[var(--blue)] px-1 font-body text-[9.5px] font-semibold text-white tabular-nums"
              aria-hidden="true"
            >
              {savedCount}
            </span>
          )}
        </button>

        {/* Play / Pause Auto-Tour quick button */}
        <button
          type="button"
          onClick={onToggleAutoTour}
          aria-label={autoTourActive ? 'إيقاف الجولة التلقائية' : 'تشغيل الجولة التلقائية'}
          title={autoTourActive ? 'إيقاف الجولة التلقائية (Space)' : 'تشغيل الجولة التلقائية (Space)'}
          className={getBtnClass(autoTourActive)}
        >
          {autoTourActive ? <Pause size={15} /> : <Play size={15} />}
        </button>

        {/* Settings */}
        <button
          type="button"
          onClick={() => onTogglePopover('settings')}
          aria-label="الإعدادات"
          aria-expanded={activePopover === 'settings'}
          className={getBtnClass(activePopover === 'settings')}
        >
          <SlidersHorizontal size={16} />
        </button>

        {!isMobile && (
          <>
            <span
              className="mx-1 h-[20px] w-[1px] bg-[var(--hair)]"
              aria-hidden="true"
            />
            <button
              type="button"
              onClick={onResetTour}
              aria-label="مسح المحفوظات والعودة للبداية"
              title="مسح المحفوظات والعودة للبداية"
              className={`${btnBase} bg-transparent px-2.5 text-[var(--soft)] hover:bg-white/55 hover:text-[var(--ink)]`}
            >
              <LogOut size={15} />
              <span className="font-ruqaa text-[14px]">إعادة</span>
            </button>
          </>
        )}

        {/* Razor-thin cobalt auto-tour progress line along bottom edge */}
        {autoTourRunning && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 bottom-0 h-[2px] overflow-hidden rounded-full bg-[rgba(42,75,216,0.12)]"
          >
            <div
              key={autoTourKey}
              className="autotour-bar h-full w-full rounded-full bg-[var(--blue)]"
            />
          </div>
        )}
      </div>
    </nav>
  );
}
