import { useEffect, useRef, useState } from 'react';
import { Award, CheckCircle2, MapPin, RotateCcw, Trash2, XCircle } from 'lucide-react';
import { REGION_FILTERS, TIMELINE_ARTIFACTS } from '../data/artifacts';
import { QUIZ_QUESTIONS } from '../data/quiz';
import type {
  AppSettings,
  Artifact,
  PopoverKind,
  RegionKey,
} from '../types';
import { CroppedThumb } from './CroppedThumb';

interface PopoversProps {
  activePopover: PopoverKind;
  onClose: () => void;
  artifacts: Artifact[];
  currentIndex: number;
  onSelectArtifact: (index: number) => void;
  savedIds: string[];
  onToggleSave: (id: string) => void;
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onResetSettings: () => void;
  isMobile: boolean;
}

function SwitchRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <div>
        <div className="font-ruqaa text-[16px] leading-tight text-[var(--ink)]">
          {label}
        </div>
        {description && (
          <div className="mt-0.5 font-body text-[11px] text-[var(--soft)]">
            {description}
          </div>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className="relative h-[22px] w-[38px] shrink-0 cursor-pointer rounded-full border-0 p-0 transition-colors duration-200"
        style={{
          backgroundColor: checked ? 'var(--blue)' : 'rgba(29, 27, 23, 0.2)',
        }}
      >
        <span
          className="block h-[16px] w-[16px] rounded-full bg-white shadow-sm transition-transform duration-200"
          style={{
            transform: checked ? 'translateX(-19px)' : 'translateX(-3px)',
            transitionTimingFunction: 'cubic-bezier(0.3, 1.5, 0.5, 1)',
          }}
        />
      </button>
    </div>
  );
}

export function Popovers({
  activePopover,
  onClose,
  artifacts,
  currentIndex,
  onSelectArtifact,
  savedIds,
  onToggleSave,
  settings,
  onUpdateSettings,
  onResetSettings,
  isMobile,
}: PopoversProps) {
  const [regionFilter, setRegionFilter] = useState<RegionKey>('all');
  const [hoveredMapId, setHoveredMapId] = useState<string | null>(null);
  const [quizStep, setQuizStep] = useState(0);
  const [quizChoice, setQuizChoice] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);
  const popRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!activePopover) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      // Ignore clicks on the bottom dock navigation so toggle works cleanly
      if (target.closest('nav[aria-label="شريط التنقل الرئيسي"]')) return;
      if (target.closest('button[aria-label="دليل التجول واختصارات لوحة المفاتيح"]')) return;
      if (popRef.current && !popRef.current.contains(target)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [activePopover, onClose]);

  if (!activePopover) return null;

  const filteredGallery =
    regionFilter === 'all'
      ? artifacts
      : artifacts.filter((a) => a.region === regionFilter);

  const savedArtifacts = artifacts.filter((a) => savedIds.includes(a.id));

  const activeMapArtifact =
    artifacts.find((a) => a.id === hoveredMapId) ?? artifacts[currentIndex];

  const popoverMaxWidth =
    activePopover === 'gallery'
      ? '520px'
      : activePopover === 'map'
      ? '500px'
      : activePopover === 'timeline'
      ? '520px'
      : '390px';

  return (
    <div
      ref={popRef}
      role="dialog"
      aria-modal="false"
      className="glass-strong popover-enter quiet-scroll fixed left-1/2 z-40 rounded-[22px] p-4"
      style={{
        bottom: isMobile ? '70px' : '82px',
        width: `min(${popoverMaxWidth}, calc(100vw - 24px))`,
        maxHeight: isMobile ? '62vh' : '66vh',
      }}
    >
      {/* GALLERY */}
      {activePopover === 'gallery' && (
        <div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-ruqaa m-0 text-[18px] font-bold text-[var(--ink)]">
              روائع العالم · {artifacts.length} قطع أثرية
            </h2>
            <div className="flex flex-wrap items-center gap-1 rounded-[10px] bg-[rgba(29,27,23,0.05)] p-0.5">
              {REGION_FILTERS.map((f) => {
                const active = regionFilter === f.key;
                return (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setRegionFilter(f.key)}
                    className={`cursor-pointer whitespace-nowrap rounded-[8px] border-0 px-2 py-1 font-ruqaa text-[12.5px] transition ${
                      active
                        ? 'bg-white/85 font-bold text-[var(--ink)]'
                        : 'bg-transparent text-[var(--soft)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {filteredGallery.map((art) => {
              const isCurrent = art.index === currentIndex;
              return (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => {
                    onSelectArtifact(art.index);
                    onClose();
                  }}
                  className="group cursor-pointer rounded-[14px] border-0 bg-transparent p-1 text-right transition hover:bg-white/45"
                  style={{
                    outline: isCurrent ? '1.5px solid var(--blue)' : '1px solid transparent',
                  }}
                >
                  <CroppedThumb
                    src={art.image}
                    alt={art.title}
                    crop={art.thumbCrop}
                    className="aspect-square w-full rounded-[11px] transition-transform duration-300 group-hover:scale-[1.02]"
                    smooth={false}
                  />
                  <div className="mt-1.5 font-ruqaa text-[15px] font-bold leading-snug text-[var(--ink)]">
                    {art.title}
                  </div>
                  <div className="truncate font-body text-[10.5px] text-[var(--soft)]">
                    {art.currentCity} · {art.era}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* WORLD MUSEUM MAP */}
      {activePopover === 'map' && (() => {
        const cityCoords: Record<string, { x: number; y: number; lx: number; ly: number }> = {
          'مكسيكو سيتي': { x: 64, y: 88, lx: 8, ly: 16 },
          'غرناطة': { x: 168, y: 74, lx: -18, ly: 15 },
          'لندن': { x: 183, y: 39, lx: -22, ly: -10 },
          'باريس': { x: 193, y: 56, lx: -2, ly: 18 },
          'برلين': { x: 208, y: 42, lx: 22, ly: -9 },
          'أثينا': { x: 215, y: 69, lx: 26, ly: 3 },
          'الجيزة': { x: 224, y: 87, lx: 22, ly: 14 },
          'شيآن': { x: 312, y: 78, lx: 0, ly: 16 },
        };

        const cityGroups = Object.entries(
          artifacts.reduce<Record<string, Artifact[]>>((acc, art) => {
            if (!acc[art.currentCity]) acc[art.currentCity] = [];
            acc[art.currentCity].push(art);
            return acc;
          }, {})
        );

        const activeCityArtifacts =
          artifacts.filter((a) => a.currentCity === activeMapArtifact.currentCity);

        return (
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-ruqaa m-0 text-[18px] font-bold text-[var(--ink)]">
                خريطة تواجد الآثار ({artifacts.length} قطع)
              </h2>
              <span className="font-body text-[11px] text-[var(--soft)]">
                ٨ مدن عالمية
              </span>
            </div>

            <div className="overflow-hidden rounded-[15px] border border-[rgba(29,27,23,0.08)] bg-[rgba(255,255,255,0.45)] p-2">
              <svg
                viewBox="0 0 400 185"
                className="block h-auto w-full"
                role="img"
                aria-label="خريطة مبسطة للعالم تعرض مواقع المتاحف الحالية"
              >
                {/* Soft architectural graticule */}
                <g stroke="rgba(29,27,23,0.06)" strokeWidth="0.7">
                  <line x1="0" y1="45" x2="400" y2="45" />
                  <line x1="0" y1="92" x2="400" y2="92" />
                  <line x1="0" y1="140" x2="400" y2="140" />
                  <line x1="80" y1="0" x2="80" y2="185" />
                  <line x1="160" y1="0" x2="160" y2="185" />
                  <line x1="240" y1="0" x2="240" y2="185" />
                  <line x1="320" y1="0" x2="320" y2="185" />
                </g>

                {/* Stylized minimalist continents (warm limestone fill with ink outline) */}
                <g fill="rgba(218,209,192,0.58)" stroke="rgba(29,27,23,0.18)" strokeWidth="0.8">
                  <path d="M22 24 L94 20 L114 40 L98 68 L74 88 L56 80 L40 66 L26 45 Z" />
                  <path d="M84 96 L114 102 L126 128 L108 168 L94 170 L84 140 L76 114 Z" />
                  <path d="M164 24 L228 18 L242 36 L232 54 L214 68 L170 76 L162 56 Z" />
                  <path d="M168 78 L218 76 L236 86 L256 92 L246 116 L228 150 L210 158 L192 138 L184 110 L166 96 Z" />
                  <path d="M234 22 L338 26 L362 56 L342 86 L312 104 L288 100 L264 90 L238 72 L228 48 Z" />
                  <path d="M318 126 L358 124 L370 144 L350 160 L322 152 Z" />
                  <ellipse cx="183" cy="39" rx="5" ry="6" />
                </g>

                {/* Subtle dotted global heritage route */}
                <path
                  d="M 64 88 Q 116 58 168 74 Q 178 52 183 39 Q 190 46 193 56 Q 202 44 208 42 Q 214 58 215 69 Q 220 78 224 87 Q 268 78 312 78"
                  fill="none"
                  stroke="rgba(42,75,216,0.32)"
                  strokeWidth="1.15"
                  strokeDasharray="3 3"
                />

                {/* City museum pins (grouped cleanly, zero label overlap) */}
                {cityGroups.map(([city, list]) => {
                  const pos = cityCoords[city] ?? { x: 200, y: 60, lx: 0, ly: 14 };
                  const isCurrent = list.some((a) => a.index === currentIndex);
                  const isHovered = list.some((a) => a.id === hoveredMapId);
                  return (
                    <g
                      key={city}
                      style={{ cursor: 'pointer' }}
                      onMouseEnter={() => setHoveredMapId(list[0].id)}
                      onClick={() => {
                        const target =
                          list.find((a) => a.index !== currentIndex) ?? list[0];
                        setHoveredMapId(target.id);
                        if (list.length === 1) {
                          onSelectArtifact(list[0].index);
                          onClose();
                        }
                      }}
                    >
                      {(isCurrent || isHovered) && (
                        <circle
                          cx={pos.x}
                          cy={pos.y}
                          r={list.length > 1 ? '12' : '10'}
                          fill="rgba(42,75,216,0.16)"
                        />
                      )}
                      <circle
                        cx={pos.x}
                        cy={pos.y}
                        r={list.length > 1 ? 6 : isCurrent ? 5.2 : 4.2}
                        fill={isCurrent ? '#2a4bd8' : '#ffffff'}
                        stroke={isCurrent ? '#ffffff' : '#1d1b17'}
                        strokeWidth={isCurrent ? 1.8 : 1.2}
                      />
                      {list.length > 1 && (
                        <text
                          x={pos.x}
                          y={pos.y + 3}
                          textAnchor="middle"
                          fontSize="7"
                          fontWeight="700"
                          fill={isCurrent ? '#ffffff' : '#1d1b17'}
                          fontFamily="Readex Pro, sans-serif"
                        >
                          {list.length}
                        </text>
                      )}
                      <text
                        x={pos.x + pos.lx}
                        y={pos.y + pos.ly}
                        textAnchor="middle"
                        fontSize="8.8"
                        fontWeight={isCurrent ? '700' : '500'}
                        fill={isCurrent ? '#2a4bd8' : '#1d1b17'}
                        fontFamily="Readex Pro, sans-serif"
                      >
                        {city}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Active / Hovered city museum piece(s) */}
            <div className="mt-2.5 space-y-1.5">
              {activeCityArtifacts.map((art) => (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => {
                    onSelectArtifact(art.index);
                    onClose();
                  }}
                  className="flex w-full cursor-pointer items-center gap-3 rounded-[14px] border border-[var(--hair)] bg-white/55 p-2 text-right transition hover:bg-white/80"
                >
                  <CroppedThumb
                    src={art.image}
                    alt={art.title}
                    crop={art.thumbCrop}
                    className="h-[42px] w-[42px] shrink-0 rounded-[9px]"
                    smooth={false}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <MapPin size={12.5} className="shrink-0 text-[var(--blue)]" />
                      <span className="font-ruqaa truncate text-[15.5px] font-bold text-[var(--ink)]">
                        {art.title}
                      </span>
                    </div>
                    <div className="mt-0.5 truncate font-body text-[10.5px] text-[var(--ink)]">
                      {art.currentMuseum} — {art.currentCity}، {art.country}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        );
      })()}

      {/* CHRONOLOGICAL TIMELINE */}
      {activePopover === 'timeline' && (
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-ruqaa m-0 text-[18px] font-bold text-[var(--ink)]">
              الخط الزمني عبر العصور
            </h2>
            <span className="font-body text-[11px] text-[var(--soft)]">
              من ١٧٥٠ ق.م حتى ١٥٠٠ م
            </span>
          </div>

          <div className="space-y-1.5">
            {TIMELINE_ARTIFACTS.map((art) => {
              const isCurrent = art.index === currentIndex;
              return (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => {
                    onSelectArtifact(art.index);
                    onClose();
                  }}
                  className={`flex w-full cursor-pointer items-center gap-3 rounded-[14px] border p-2 text-right transition ${
                    isCurrent
                      ? 'border-[var(--blue)] bg-white/80'
                      : 'border-[var(--hair)] bg-white/35 hover:bg-white/65'
                  }`}
                >
                  <div className="w-[74px] shrink-0 text-center font-body text-[11px] font-semibold text-[var(--blue)] tabular-nums">
                    {art.era}
                  </div>
                  <CroppedThumb
                    src={art.image}
                    alt={art.title}
                    crop={art.thumbCrop}
                    className="h-[42px] w-[42px] shrink-0 rounded-[9px]"
                    smooth={false}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-ruqaa truncate text-[16px] font-bold text-[var(--ink)]">
                      {art.title}
                    </div>
                    <div className="truncate font-body text-[10.5px] text-[var(--soft)]">
                      {art.civilization} · {art.currentCity}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ARCHAEOLOGY QUIZ */}
      {activePopover === 'quiz' && (() => {
        const q = QUIZ_QUESTIONS[quizStep];
        const linkedArt = artifacts.find((a) => a.id === q.artifactId);
        const restartQuiz = () => {
          setQuizStep(0);
          setQuizChoice(null);
          setQuizScore(0);
          setQuizDone(false);
        };

        return (
          <div>
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award size={17} className="text-[var(--blue)]" />
                <h2 className="font-ruqaa m-0 text-[18px] font-bold text-[var(--ink)]">
                  اختبر معلوماتك الأثرية
                </h2>
              </div>
              {!quizDone && (
                <span className="font-body text-[11px] font-medium tabular-nums text-[var(--soft)]">
                  {quizStep + 1} / {QUIZ_QUESTIONS.length} · النقاط {quizScore}
                </span>
              )}
            </div>

            {quizDone ? (
              <div className="py-4 text-center">
                <div className="font-ruqaa text-[30px] font-bold text-[var(--blue)] tabular-nums">
                  {quizScore} / {QUIZ_QUESTIONS.length}
                </div>
                <p className="mt-1.5 font-ruqaa text-[18px] text-[var(--ink)]">
                  {quizScore >= 5
                    ? 'رائع! معرفتك بروائع العالم مدهشة.'
                    : quizScore >= 3
                    ? 'أداء جميل! جولة قصيرة أخرى وستتقنها جميعاً.'
                    : 'بداية ممتعة! اكتشف المزيد من القصص داخل الرواق.'}
                </p>
                <button
                  type="button"
                  onClick={restartQuiz}
                  className="mt-4 inline-flex h-[34px] cursor-pointer items-center gap-1.5 rounded-full border border-[rgba(29,27,23,0.2)] bg-white/75 px-5 font-ruqaa text-[15px] text-[var(--ink)] transition hover:bg-white"
                >
                  <RotateCcw size={14} />
                  إعادة الاختبار
                </button>
              </div>
            ) : (
              <div>
                <p className="font-ruqaa m-0 mb-3 text-[18px] leading-relaxed text-[var(--ink)]">
                  {q.question}
                </p>

                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {q.options.map((opt, idx) => {
                    const answered = quizChoice !== null;
                    const isPicked = quizChoice === idx;
                    const isCorrect = idx === q.correctIndex;
                    let cls =
                      'border-[var(--hair)] bg-white/45 text-[var(--ink)] hover:bg-white/75';
                    if (answered && isCorrect) {
                      cls = 'border-emerald-600/50 bg-emerald-50/90 text-emerald-950 font-medium';
                    } else if (answered && isPicked && !isCorrect) {
                      cls = 'border-rose-600/45 bg-rose-50/90 text-rose-950';
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={answered}
                        onClick={() => {
                          setQuizChoice(idx);
                          if (idx === q.correctIndex) {
                            setQuizScore((s) => s + 1);
                          }
                        }}
                        className={`flex cursor-pointer items-center justify-between gap-2 rounded-[12px] border px-3 py-2 text-right font-body text-[12px] transition disabled:cursor-default ${cls}`}
                      >
                        <span>{opt}</span>
                        {answered && isCorrect && <CheckCircle2 size={14} className="shrink-0 text-emerald-700" />}
                        {answered && isPicked && !isCorrect && <XCircle size={14} className="shrink-0 text-rose-700" />}
                      </button>
                    );
                  })}
                </div>

                {quizChoice !== null && (
                  <div className="reveal-1 mt-3 rounded-[13px] border border-[var(--hair)] bg-white/60 p-2.5">
                    <p className="m-0 font-body text-[11.5px] leading-relaxed text-[var(--ink)]">
                      {q.fact}
                    </p>
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      {linkedArt && (
                        <button
                          type="button"
                          onClick={() => {
                            onSelectArtifact(linkedArt.index);
                            onClose();
                          }}
                          className="cursor-pointer border-0 bg-transparent p-0 font-ruqaa text-[14px] text-[var(--blue)] hover:underline"
                        >
                          شاهد {linkedArt.title}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          if (quizStep + 1 >= QUIZ_QUESTIONS.length) {
                            setQuizDone(true);
                          } else {
                            setQuizStep((s) => s + 1);
                            setQuizChoice(null);
                          }
                        }}
                        className="cursor-pointer rounded-full border border-[rgba(29,27,23,0.18)] bg-white/85 px-4 py-1 font-ruqaa text-[14px] text-[var(--ink)] transition hover:bg-white"
                      >
                        {quizStep + 1 >= QUIZ_QUESTIONS.length ? 'النتيجة' : 'السؤال التالي'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })()}

      {/* SAVED PIECES */}
      {activePopover === 'saved' && (
        <div>
          <h2 className="font-ruqaa mb-2.5 m-0 text-[18px] font-bold text-[var(--ink)]">
            القطع المحفوظة
          </h2>
          {savedArtifacts.length === 0 ? (
            <p className="py-5 text-center font-ruqaa text-[16px] text-[var(--soft)]">
              لم تحفظ أي قطعة بعد. اضغط «حفظ» على التحفة التي أعجبتك.
            </p>
          ) : (
            <div className="space-y-1.5">
              {savedArtifacts.map((art) => (
                <div
                  key={art.id}
                  className="flex items-center gap-2 rounded-[14px] border border-[var(--hair)] bg-white/45 p-1.5"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectArtifact(art.index);
                      onClose();
                    }}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 border-0 bg-transparent p-0 text-right"
                  >
                    <CroppedThumb
                      src={art.image}
                      alt={art.title}
                      crop={art.thumbCrop}
                      className="h-[40px] w-[40px] shrink-0 rounded-[9px]"
                      smooth={false}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-ruqaa truncate text-[16px] font-bold text-[var(--ink)]">
                        {art.title}
                      </div>
                      <div className="truncate font-body text-[11px] text-[var(--soft)]">
                        {art.currentMuseum} · {art.currentCity}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    aria-label={`إزالة ${art.title} من المحفوظات`}
                    onClick={() => onToggleSave(art.id)}
                    className="flex h-[30px] w-[30px] shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-[var(--soft)] hover:bg-white/70 hover:text-[var(--ink)]"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SETTINGS */}
      {activePopover === 'settings' && (
        <div>
          <h2 className="font-ruqaa mb-1 m-0 text-[18px] font-bold text-[var(--ink)]">
            الإعدادات
          </h2>
          <div className="divide-y divide-[var(--hair)]">
            <SwitchRow
              label="النقاط التفاعلية"
              description="إظهار العلامات البيضاء على تفاصيل كل قطعة"
              checked={settings.hotspots}
              onChange={(hotspots) => onUpdateSettings({ hotspots })}
            />
            <SwitchRow
              label="الجولة التلقائية"
              description="الانتقال الهادئ للقطعة التالية كل ٨ ثوانٍ"
              checked={settings.autoTour}
              onChange={(autoTour) => onUpdateSettings({ autoTour })}
            />
            <SwitchRow
              label="العمق عند التمرير"
              description="تحريك الألواح الزجاجية بلطف مع حركة المؤشر"
              checked={settings.depthParallax}
              onChange={(depthParallax) => onUpdateSettings({ depthParallax })}
            />
            <SwitchRow
              label="خط الرقعة الكامل"
              description="عرض الوصف والتاريخ بخط الرقعة أيضاً"
              checked={settings.fullRuqaa}
              onChange={(fullRuqaa) => onUpdateSettings({ fullRuqaa })}
            />
            <div className="flex items-center justify-between gap-4 pt-3 pb-2">
              <div>
                <div className="font-ruqaa text-[16px] text-[var(--ink)]">
                  شفافية الزجاج
                </div>
                <div className="font-body text-[11px] text-[var(--soft)] tabular-nums">
                  {settings.glassOpacity}٪
                </div>
              </div>
              <input
                type="range"
                min={12}
                max={70}
                value={settings.glassOpacity}
                aria-label="شفافية الزجاج"
                onChange={(e) =>
                  onUpdateSettings({ glassOpacity: Number(e.target.value) })
                }
                className="glass-slider"
              />
            </div>

            <div className="pt-2.5 text-center">
              <button
                type="button"
                onClick={onResetSettings}
                className="inline-flex h-[30px] cursor-pointer items-center gap-1.5 rounded-full border border-[rgba(29,27,23,0.16)] bg-white/45 px-4 font-ruqaa text-[13.5px] text-[var(--ink)] transition hover:bg-white/75"
              >
                <RotateCcw size={12.5} />
                استعادة الإعدادات الافتراضية
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HELP & SHORTCUTS */}
      {activePopover === 'help' && (
        <div>
          <h2 className="font-ruqaa mb-2.5 m-0 text-[18px] font-bold text-[var(--ink)]">
            كيف تتجول في الرواق
          </h2>
          <div className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2.5 font-body text-[12px]">
            {[
              ['تمرير (اسكرول)', 'التقليب بين جميع القطع الأثرية الـ ١٢'],
              ['Space', 'إيقاف أو تشغيل الجولة التلقائية'],
              ['اسحب', 'حرّك زاوية النظر حول الفاترينة'],
              ['F / تكبير', 'عرض الصورة بجودتها الأصلية كاملة'],
              ['النقاط', 'افتح ملاحظة مقربة على تفاصيل القطعة'],
              ['← / →', 'الانتقال إلى القطعة التالية أو السابقة'],
              ['G / M / T / Q', 'المعرض، الخريطة، التاريخ، والاختبار'],
              ['/', 'فتح شريط البحث في الرواق'],
              ['Esc', 'إغلاق النوافذ أو إيقاف الصوت'],
            ].map(([key, desc]) => (
              <div key={key} className="contents">
                <kbd className="rounded-lg border border-[rgba(29,27,23,0.16)] bg-white/55 px-2 py-0.5 text-center font-body text-[11px] font-medium text-[var(--ink)] whitespace-nowrap">
                  {key}
                </kbd>
                <span className="text-[rgba(29,27,23,0.82)]">{desc}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
