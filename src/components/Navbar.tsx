import React, { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ShieldAlert, Database, Cpu, Globe2, ExternalLink } from 'lucide-react';

export type ActiveTab = 'scanner' | 'dataset' | 'experiments' | 'generalization';

interface NavbarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
}

const NAV_ITEMS: { id: ActiveTab; label: string; shortLabel: string; icon: React.ReactNode }[] = [
  {
    id: 'scanner',
    label: 'Live Neural Scanner',
    shortLabel: 'Scanner',
    icon: <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
  },
  {
    id: 'dataset',
    label: 'Dataset & Hygiene',
    shortLabel: 'Dataset',
    icon: <Database className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
  },
  {
    id: 'experiments',
    label: 'Controlled Ablations',
    shortLabel: 'Ablations',
    icon: <Cpu className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
  },
  {
    id: 'generalization',
    label: 'Domain Shift & Errors',
    shortLabel: 'Shift',
    icon: <Globe2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
  },
];

export const Navbar: React.FC<NavbarProps> = ({ activeTab, onSelectTab }) => {
  const navTrackRef = useRef<HTMLDivElement | null>(null);
  const pillRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Record<ActiveTab, HTMLButtonElement | null>>({
    scanner: null,
    dataset: null,
    experiments: null,
    generalization: null,
  });
  const firstMeasure = useRef(true);

  useLayoutEffect(() => {
    const syncPill = (instant: boolean) => {
      const btn = tabRefs.current[activeTab];
      const pill = pillRef.current;
      const track = navTrackRef.current;
      if (!btn || !pill || !track) return;

      const x = btn.offsetLeft;
      const w = btn.offsetWidth;
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (instant || reduce || firstMeasure.current) {
        firstMeasure.current = false;
        gsap.set(pill, { x, width: w, autoAlpha: 1 });
      } else {
        gsap.to(pill, {
          x,
          width: w,
          autoAlpha: 1,
          duration: 0.22,
          ease: 'power3.out',
        });
      }
    };

    syncPill(false);
    const onResize = () => syncPill(true);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, [activeTab]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const idx = NAV_ITEMS.findIndex((i) => i.id === activeTab);
    if (idx === -1) return;
    let nextIdx = idx;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % NAV_ITEMS.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + NAV_ITEMS.length) % NAV_ITEMS.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = NAV_ITEMS.length - 1;
    else return;

    e.preventDefault();
    const nextTab = NAV_ITEMS[nextIdx].id;
    onSelectTab(nextTab);
    tabRefs.current[nextTab]?.focus();
  };

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--line-subtle)] bg-[#06080D]/90 backdrop-blur-xl safe-top">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 md:py-0 md:h-16 flex flex-col md:flex-row md:items-center md:justify-between gap-2.5 md:gap-3">
        <div className="flex items-center justify-between gap-3">
          {/* Precision Geometric Brand Mark */}
          <button
            type="button"
            onClick={() => onSelectTab('scanner')}
            className="tactile-btn flex items-center gap-2.5 text-left cursor-pointer shrink-0"
          >
            <div
              className="w-8 h-8 md:w-9 md:h-9 rounded-lg bg-[#0C1320] border border-[var(--line-strong)] flex items-center justify-center"
              aria-hidden="true"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 md:w-4.5 md:h-4.5" fill="none">
                <rect x="3" y="11" width="3.5" height="9" rx="1" fill="#38BDF8" />
                <rect x="8.5" y="5" width="3.5" height="15" rx="1" fill="#34D399" />
                <rect x="14" y="8.5" width="3.5" height="11.5" rx="1" fill="#FB7185" />
                <path d="M19.5 4v16" stroke="#8494AC" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display font-bold text-base tracking-tight text-[var(--ink-primary)]">
                  PhishLens<span className="text-sky-400">.DL</span>
                </span>
                <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-mono text-[var(--ink-secondary)] bg-white/[0.04] border border-[var(--line-subtle)]">
                  SAIA2153
                </span>
              </div>
              <p className="text-[11px] text-[var(--ink-tertiary)] hidden lg:block">
                TextCNN &amp; BiLSTM Forensic Detection Studio
              </p>
            </div>
          </button>

          {/* Compact Mobile External Repo Link */}
          <a
            href="https://github.com/luqmanks/deep-learning-group-project"
            target="_blank"
            rel="noreferrer"
            className="tactile-btn md:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-[var(--ink-secondary)] bg-[#0B1018] border border-[var(--line-subtle)]"
          >
            <span>Notebooks</span>
            <ExternalLink className="w-3 h-3 text-[var(--ink-tertiary)]" aria-hidden="true" />
          </a>
        </div>

        {/* Accessible Switchboard Tablist with GSAP Sliding Indicator (all 4 tabs visible on mobile) */}
        <div
          ref={navTrackRef}
          role="tablist"
          aria-label="Observatory workspace views"
          onKeyDown={handleKeyDown}
          className="relative grid grid-cols-4 md:flex md:items-center gap-0.5 bg-[#0A0F18] p-1 rounded-xl border border-[var(--line-subtle)] w-full md:w-auto no-scrollbar"
        >
          <div
            ref={pillRef}
            aria-hidden="true"
            className="pointer-events-none absolute top-1 bottom-1 left-0 rounded-lg bg-[#162235] border border-sky-400/35 shadow-[0_1px_2px_rgba(0,0,0,0.45)] opacity-0"
          />
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                ref={(el) => {
                  tabRefs.current[item.id] = el;
                }}
                id={`tab-${item.id}`}
                role="tab"
                type="button"
                aria-selected={active}
                aria-controls="workspace-main"
                tabIndex={active ? 0 : -1}
                onClick={() => onSelectTab(item.id)}
                className={`tactile-btn relative z-10 flex items-center justify-center gap-1.5 px-2 sm:px-3 py-2 min-h-[36px] rounded-lg text-[11px] sm:text-[13px] font-medium whitespace-nowrap cursor-pointer ${
                  active
                    ? 'text-[var(--ink-primary)]'
                    : 'text-[var(--ink-tertiary)] hover:text-[var(--ink-secondary)]'
                }`}
              >
                <span className={`hidden sm:inline ${active ? 'text-sky-400' : 'text-[var(--ink-tertiary)]'}`}>
                  {item.icon}
                </span>
                <span className="hidden xl:inline">{item.label}</span>
                <span className="xl:hidden">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* External Reference Repo (Desktop) */}
        <div className="hidden xl:flex items-center shrink-0">
          <a
            href="https://github.com/luqmanks/deep-learning-group-project"
            target="_blank"
            rel="noreferrer"
            className="tactile-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] bg-[#0B1018] hover:border-sky-400/35 border border-[var(--line-subtle)]"
          >
            <span>Training Notebooks</span>
            <ExternalLink className="w-3.5 h-3.5 text-[var(--ink-tertiary)]" aria-hidden="true" />
          </a>
        </div>
      </div>
    </header>
  );
};
