import { forwardRef, useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { Artifact } from '../types';
import { CroppedThumb } from './CroppedThumb';

interface SearchPillProps {
  artifacts: Artifact[];
  currentArtifact: Artifact;
  onSelect: (index: number) => void;
  pointerOffset: { mx: number; my: number };
  depthEnabled: boolean;
  isMobile: boolean;
}

export const SearchPill = forwardRef<HTMLInputElement, SearchPillProps>(
  function SearchPill(
    { artifacts, currentArtifact, onSelect, pointerOffset, depthEnabled, isMobile },
    forwardedRef
  ) {
    const [query, setQuery] = useState('');
    const [open, setOpen] = useState(false);
    const [highlightIndex, setHighlightIndex] = useState(0);
    const wrapRef = useRef<HTMLDivElement>(null);

    const results = useMemo(() => {
      const q = query.trim().toLowerCase();
      if (!q) return artifacts;
      return artifacts.filter((a) => {
        const hay = [
          a.title,
          a.civilization,
          a.era,
          a.material,
          a.currentMuseum,
          a.currentCity,
          a.country,
          a.originPlace,
          a.regionLabel,
          ...a.hotspots.map((h) => `${h.label} ${h.note}`),
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      });
    }, [artifacts, query]);

    useEffect(() => {
      setHighlightIndex(0);
    }, [query, open]);

    useEffect(() => {
      const handleOutside = (e: MouseEvent) => {
        if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
          setOpen(false);
        }
      };
      document.addEventListener('mousedown', handleOutside);
      return () => document.removeEventListener('mousedown', handleOutside);
    }, []);

    const depthStyle =
      depthEnabled && !isMobile
        ? {
            transform: `translate3d(calc(-50% + ${pointerOffset.mx * -5}px), ${
              pointerOffset.my * -5
            }px, 0)`,
          }
        : { transform: 'translateX(-50%)' };

    return (
      <div
        ref={wrapRef}
        className="fixed left-1/2 z-30"
        style={{
          top: isMobile ? '14px' : '22px',
          width: isMobile ? 'min(320px, calc(100vw - 28px))' : '326px',
          ...depthStyle,
        }}
      >
        <div className="glass flex h-[40px] items-center gap-2.5 rounded-full px-3.5">
          <Search size={15} className="shrink-0 opacity-60" aria-hidden="true" />
          <input
            ref={forwardedRef}
            type="text"
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setHighlightIndex((i) => (results.length ? (i + 1) % results.length : 0));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setHighlightIndex((i) =>
                  results.length ? (i - 1 + results.length) % results.length : 0
                );
              } else if (e.key === 'Enter' && results[highlightIndex]) {
                e.preventDefault();
                onSelect(results[highlightIndex].index);
                setQuery('');
                setOpen(false);
                (e.target as HTMLInputElement).blur();
              } else if (e.key === 'Escape') {
                setOpen(false);
                setQuery('');
                (e.target as HTMLInputElement).blur();
              }
            }}
            placeholder={`ابحث عن «${currentArtifact.title}» أو متحف...`}
            aria-label="ابحث في القاعة"
            className="w-full border-0 bg-transparent font-body text-[12.5px] text-[var(--ink)] placeholder:text-[var(--soft)] focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              aria-label="مسح البحث"
              onClick={() => {
                setQuery('');
                if (typeof forwardedRef === 'object' && forwardedRef?.current) {
                  forwardedRef.current.focus();
                }
              }}
              className="flex h-[20px] w-[20px] shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-white/50 text-[var(--ink)] hover:bg-white/80"
            >
              <X size={11} />
            </button>
          ) : (
            !isMobile && (
              <kbd
                className="shrink-0 rounded-md border border-[rgba(29,27,23,0.12)] px-1.5 py-0.5 font-body text-[10.5px] font-medium text-[var(--faint)]"
                aria-hidden="true"
              >
                /
              </kbd>
            )
          )}
        </div>

        {/* Dropdown results */}
        {open && (
          <div className="glass-strong quiet-scroll mt-1.5 max-h-[340px] rounded-[18px] p-1.5">
            {results.length === 0 ? (
              <div className="px-3 py-4 text-center font-ruqaa text-[15px] text-[var(--soft)]">
                لا توجد قطعة في القاعة بهذا الاسم.
              </div>
            ) : (
              results.map((item, idx) => {
                const isHighlighted = idx === highlightIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setHighlightIndex(idx)}
                    onClick={() => {
                      onSelect(item.index);
                      setQuery('');
                      setOpen(false);
                    }}
                    className={`flex w-full cursor-pointer items-center gap-3 rounded-[13px] border-0 p-1.5 text-right transition-colors ${
                      isHighlighted
                        ? 'bg-white/65'
                        : 'bg-transparent hover:bg-white/45'
                    }`}
                  >
                    <CroppedThumb
                      src={item.image}
                      alt={item.title}
                      crop={item.thumbCrop}
                      className="h-[40px] w-[40px] shrink-0 rounded-[9px]"
                      smooth={false}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-ruqaa truncate text-[16px] leading-snug text-[var(--ink)]">
                        {item.title}
                      </div>
                      <div className="truncate font-body text-[11px] text-[var(--soft)]">
                        {item.currentCity} · {item.currentMuseum}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>
    );
  }
);
