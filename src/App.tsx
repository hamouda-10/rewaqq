import { useCallback, useEffect, useRef, useState } from 'react';
import { CarouselPanel } from './components/CarouselPanel';
import { DetailCard } from './components/DetailCard';
import { Dock } from './components/Dock';
import { FullResViewer } from './components/FullResViewer';
import { Popovers } from './components/Popovers';
import { SceneStage } from './components/SceneStage';
import { SearchPill } from './components/SearchPill';
import { ARTIFACTS } from './data/artifacts';
import type { AppSettings, Hotspot, PopoverKind } from './types';

const STORAGE_SAVED_KEY = 'riwaq_saved_artifacts_v1';
const STORAGE_SETTINGS_KEY = 'riwaq_settings_v2';

const DEFAULT_SETTINGS: AppSettings = {
  hotspots: true,
  autoTour: true,
  depthParallax: true,
  fullRuqaa: false,
  glassOpacity: 12,
};

function getInitialIndex(): number {
  try {
    const params = new URLSearchParams(window.location.search);
    const pieceId = params.get('piece');
    if (pieceId) {
      const found = ARTIFACTS.findIndex((a) => a.id === pieceId);
      if (found >= 0) return found;
    }
  } catch {
    // ignore URL errors
  }
  return 0;
}

function loadSavedIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_SAVED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export default function App() {
  const [currentIndex, setCurrentIndex] = useState(getInitialIndex);
  const [activeHotspot, setActiveHotspot] = useState<Hotspot | null>(null);
  const [activePopover, setActivePopover] = useState<PopoverKind>(null);
  const [savedIds, setSavedIds] = useState<string[]>(loadSavedIds);
  const [settings, setSettings] = useState<AppSettings>(loadSettings);
  const [toast, setToast] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [fullViewerOpen, setFullViewerOpen] = useState(false);
  const [autoTourKey, setAutoTourKey] = useState(0);
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' ? window.innerWidth <= 820 : false
  );
  const [pointerOffset, setPointerOffset] = useState({ mx: 0, my: 0 });

  const searchInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const targetPointerRef = useRef({ mx: 0, my: 0 });
  const currentPointerRef = useRef({ mx: 0, my: 0 });
  const wheelLockRef = useRef(0);
  const wheelAccumRef = useRef(0);
  const wheelResetTimerRef = useRef<number | null>(null);

  const currentArtifact = ARTIFACTS[currentIndex];

  // Preload all 6 museum photographs immediately for instant transitions
  useEffect(() => {
    ARTIFACTS.forEach((art) => {
      const img = new Image();
      img.src = art.image;
    });
  }, []);

  // Responsive mobile detection (820px breakpoint matching spec)
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 820);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Persist glass opacity CSS custom property & full Ruq'ah mode
  useEffect(() => {
    document.documentElement.style.setProperty(
      '--g',
      (settings.glassOpacity / 100).toFixed(2)
    );
    document.body.classList.toggle('ruqaa-full', settings.fullRuqaa);
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage errors
    }
  }, [settings]);

  // Persist saved list
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SAVED_KEY, JSON.stringify(savedIds));
    } catch {
      // ignore storage errors
    }
  }, [savedIds]);

  const showToast = useCallback((message: string) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast(message);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2200);
  }, []);

  const stopSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const handleSelectArtifact = useCallback(
    (index: number) => {
      stopSpeech();
      setActiveHotspot(null);
      setCurrentIndex((index + ARTIFACTS.length) % ARTIFACTS.length);
    },
    [stopSpeech]
  );

  const handleToggleSave = useCallback(
    (id: string) => {
      setSavedIds((prev) => {
        const exists = prev.includes(id);
        if (exists) {
          showToast('أُزيلت القطعة من قائمتك');
          return prev.filter((item) => item !== id);
        }
        showToast('حُفظت القطعة في قائمتك');
        return [...prev, id];
      });
    },
    [showToast]
  );

  const handleToggleSpeak = useCallback(
    (text: string) => {
      if (isSpeaking) {
        stopSpeech();
        return;
      }
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        showToast('الدليل الصوتي غير متوفر في هذا المتصفح');
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'ar-SA';
        utterance.rate = 0.94;
        const voices = window.speechSynthesis.getVoices();
        const arVoice = voices.find((v) => v.lang.toLowerCase().startsWith('ar'));
        if (arVoice) utterance.voice = arVoice;
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);
        setIsSpeaking(true);
        window.speechSynthesis.speak(utterance);
      } catch {
        setIsSpeaking(false);
        showToast('الدليل الصوتي غير متوفر حالياً');
      }
    },
    [isSpeaking, stopSpeech, showToast]
  );

  const handleUpdateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleResetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    showToast('تمت استعادة الإعدادات الافتراضية');
  }, [showToast]);

  const handleShare = useCallback(async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?piece=${currentArtifact.id}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        showToast('نُسخ رابط القطعة للمشاركة');
        return;
      }
    } catch {
      // fall through
    }
    showToast(`رابط القطعة: ?piece=${currentArtifact.id}`);
  }, [currentArtifact.id, showToast]);

  const handleToggleAutoTour = useCallback(() => {
    setSettings((prev) => {
      const next = !prev.autoTour;
      showToast(next ? 'تم تشغيل الجولة التلقائية' : 'تم إيقاف الجولة التلقائية');
      return { ...prev, autoTour: next };
    });
  }, [showToast]);

  const handleTogglePopover = useCallback((p: Exclude<PopoverKind, null>) => {
    setActivePopover((prev) => (prev === p ? null : p));
  }, []);

  const handleResetTour = useCallback(() => {
    stopSpeech();
    setSavedIds([]);
    setActiveHotspot(null);
    setActivePopover(null);
    setCurrentIndex(0);
    setAutoTourKey((k) => k + 1);
    showToast('تمت إعادة الجولة. الرواق مفتوح دائماً.');
  }, [stopSpeech, showToast]);

  const autoTourRunning =
    settings.autoTour && !activePopover && !activeHotspot && !fullViewerOpen;

  // Smooth auto-tour when turned on in Settings (pauses smoothly during popovers, hotspots, or fullscreen)
  useEffect(() => {
    if (!autoTourRunning) return;
    setAutoTourKey((k) => k + 1);
    const timer = window.setTimeout(() => {
      setCurrentIndex((prev) => (prev + 1) % ARTIFACTS.length);
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [autoTourRunning, currentIndex]);

  // Smooth pointer depth easing (~6 per second) for non-touch pointers
  useEffect(() => {
    if (!settings.depthParallax || isMobile) {
      setPointerOffset({ mx: 0, my: 0 });
      targetPointerRef.current = { mx: 0, my: 0 };
      currentPointerRef.current = { mx: 0, my: 0 };
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const mx = (e.clientX / window.innerWidth) * 2 - 1;
      const my = (e.clientY / window.innerHeight) * 2 - 1;
      targetPointerRef.current = { mx, my };
    };
    const onPointerLeave = () => {
      targetPointerRef.current = { mx: 0, my: 0 };
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerleave', onPointerLeave);

    let rafId = 0;
    let lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const ease = 1 - Math.exp(-6 * dt);
      const cur = currentPointerRef.current;
      const tgt = targetPointerRef.current;
      const nx = cur.mx + (tgt.mx - cur.mx) * ease;
      const ny = cur.my + (tgt.my - cur.my) * ease;
      currentPointerRef.current = { mx: nx, my: ny };
      if (Math.abs(nx - cur.mx) > 0.0005 || Math.abs(ny - cur.my) > 0.0005) {
        setPointerOffset({ mx: nx, my: ny });
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [settings.depthParallax, isMobile]);

  // Global keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        if (e.key === 'Escape') {
          (e.target as HTMLElement).blur();
        }
        return;
      }

      if (e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape') {
        setActivePopover(null);
        setActiveHotspot(null);
        stopSpeech();
      } else if (e.key === 'ArrowLeft') {
        // In RTL, left arrow walks forward to next piece
        e.preventDefault();
        handleSelectArtifact(currentIndex + 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleSelectArtifact(currentIndex - 1);
      } else if (e.key === 'g' || e.key === 'G' || e.key === 'ل') {
        handleTogglePopover('gallery');
      } else if (e.key === 'm' || e.key === 'M' || e.key === 'ة') {
        handleTogglePopover('map');
      } else if (e.key === 't' || e.key === 'T' || e.key === 'ف') {
        handleTogglePopover('timeline');
      } else if (e.key === 'q' || e.key === 'Q' || e.key === 'ض') {
        handleTogglePopover('quiz');
      } else if (e.key === 'f' || e.key === 'F' || e.key === 'ب') {
        setFullViewerOpen((prev) => !prev);
      } else if (e.code === 'Space') {
        e.preventDefault();
        handleToggleAutoTour();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentIndex, handleSelectArtifact, handleToggleAutoTour, handleTogglePopover, stopSpeech]);

  // Global smooth scroll-to-flip: scrolling down/up moves one artifact at a time
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (fullViewerOpen || e.ctrlKey || e.metaKey) return;
      const target = e.target as HTMLElement | null;
      // Let open scrollable popovers and search dropdown scroll normally
      if (
        target?.closest('[role="dialog"]') ||
        target?.closest('.quiet-scroll')
      ) {
        return;
      }

      const absY = Math.abs(e.deltaY);
      const absX = Math.abs(e.deltaX);
      const primary = absY >= absX ? e.deltaY : e.deltaX;
      if (Math.abs(primary) < 2) return;

      e.preventDefault();

      const now = performance.now();
      if (now < wheelLockRef.current) return;

      wheelAccumRef.current += primary;
      if (wheelResetTimerRef.current) {
        window.clearTimeout(wheelResetTimerRef.current);
      }
      wheelResetTimerRef.current = window.setTimeout(() => {
        wheelAccumRef.current = 0;
      }, 180);

      if (Math.abs(wheelAccumRef.current) >= 40) {
        const direction = wheelAccumRef.current > 0 ? 1 : -1;
        wheelAccumRef.current = 0;
        wheelLockRef.current = now + 680;
        handleSelectArtifact(currentIndex + direction);
      }
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      window.removeEventListener('wheel', onWheel);
      if (wheelResetTimerRef.current) {
        window.clearTimeout(wheelResetTimerRef.current);
      }
    };
  }, [currentIndex, fullViewerOpen, handleSelectArtifact]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#e9e3d8]">
      {/* Full-viewport quiet museum scene + vertical scroll stack + glued hotspots */}
      <SceneStage
        artifacts={ARTIFACTS}
        currentIndex={currentIndex}
        onSelectIndex={handleSelectArtifact}
        activeHotspotId={activeHotspot?.id ?? null}
        onSelectHotspot={setActiveHotspot}
        pointerOffset={pointerOffset}
        settings={settings}
        isMobile={isMobile}
        onSceneClick={() => {
          if (activeHotspot) setActiveHotspot(null);
          if (activePopover) setActivePopover(null);
        }}
        onOpenFullViewer={() => setFullViewerOpen(true)}
      />

      {/* Top-center frosted glass search pill */}
      <SearchPill
        ref={searchInputRef}
        artifacts={ARTIFACTS}
        currentArtifact={currentArtifact}
        onSelect={handleSelectArtifact}
        pointerOffset={pointerOffset}
        depthEnabled={settings.depthParallax}
        isMobile={isMobile}
      />

      {/* Quiet Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="glass-strong toast-enter pointer-events-none fixed left-1/2 z-50 whitespace-nowrap rounded-full px-4 py-1.5 font-ruqaa text-[14.5px] text-[var(--ink)]"
          style={{ top: isMobile ? '64px' : '74px' }}
        >
          {toast}
        </div>
      )}

      {/* Right-side compact frosted carousel panel (hidden on mobile) */}
      <CarouselPanel
        artifacts={ARTIFACTS}
        currentIndex={currentIndex}
        onSelect={handleSelectArtifact}
        pointerOffset={pointerOffset}
        depthEnabled={settings.depthParallax}
      />

      {/* Left-side detail card (bottom sheet on mobile) */}
      <DetailCard
        artifact={currentArtifact}
        activeHotspot={activeHotspot}
        onClearHotspot={() => setActiveHotspot(null)}
        isSaved={savedIds.includes(currentArtifact.id)}
        onToggleSave={() => handleToggleSave(currentArtifact.id)}
        onNext={() => handleSelectArtifact(currentIndex + 1)}
        isLast={currentIndex === ARTIFACTS.length - 1}
        onOpenHelp={() => handleTogglePopover('help')}
        onOpenMap={() => handleTogglePopover('map')}
        onOpenFullViewer={() => setFullViewerOpen(true)}
        onShare={handleShare}
        isSpeaking={isSpeaking}
        onToggleSpeak={handleToggleSpeak}
        pointerOffset={pointerOffset}
        depthEnabled={settings.depthParallax}
        isMobile={isMobile}
      />

      {/* Active Popover above Dock */}
      <Popovers
        activePopover={activePopover}
        onClose={() => setActivePopover(null)}
        artifacts={ARTIFACTS}
        currentIndex={currentIndex}
        onSelectArtifact={handleSelectArtifact}
        savedIds={savedIds}
        onToggleSave={handleToggleSave}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onResetSettings={handleResetSettings}
        isMobile={isMobile}
      />

      {/* Bottom-center frosted glass dock */}
      <Dock
        currentIndex={currentIndex}
        activePopover={activePopover}
        savedCount={savedIds.length}
        autoTourActive={settings.autoTour}
        autoTourRunning={autoTourRunning}
        autoTourKey={autoTourKey}
        onToggleAutoTour={handleToggleAutoTour}
        onHome={() => {
          setActivePopover(null);
          handleSelectArtifact(0);
        }}
        onTogglePopover={handleTogglePopover}
        onFocusSearch={() => searchInputRef.current?.focus()}
        onResetTour={handleResetTour}
        pointerOffset={pointerOffset}
        depthEnabled={settings.depthParallax}
        isMobile={isMobile}
      />

      {/* Unobstructed full-resolution original-quality image viewer */}
      <FullResViewer
        open={fullViewerOpen}
        artifacts={ARTIFACTS}
        currentIndex={currentIndex}
        onSelectIndex={handleSelectArtifact}
        onClose={() => setFullViewerOpen(false)}
      />
    </main>
  );
}
