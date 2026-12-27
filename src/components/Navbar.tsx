import React from 'react';
import { ShieldAlert, Database, Cpu, Globe2, ExternalLink, Sparkles } from 'lucide-react';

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
    icon: <ShieldAlert className="w-4 h-4" />,
  },
  {
    id: 'dataset',
    label: 'Dataset & Hygiene Pipeline',
    shortLabel: 'Dataset',
    icon: <Database className="w-4 h-4" />,
  },
  {
    id: 'experiments',
    label: 'Controlled Ablations',
    shortLabel: 'Ablations',
    icon: <Cpu className="w-4 h-4" />,
  },
  {
    id: 'generalization',
    label: 'Domain Shift & Errors',
    shortLabel: 'Domain Shift',
    icon: <Globe2 className="w-4 h-4" />,
  },
];

export const Navbar: React.FC<NavbarProps> = ({ activeTab, onSelectTab }) => {
  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-[#080B11]/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Identity */}
        <button
          type="button"
          onClick={() => onSelectTab('scanner')}
          className="flex items-center gap-3 text-left group cursor-pointer"
        >
          <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500/20 via-sky-500/10 to-rose-500/20 border border-sky-400/30 flex items-center justify-center shadow-lg shadow-sky-950/40 group-hover:border-sky-400/60 transition-colors">
            <div className="flex items-end gap-[2px]">
              <span className="w-1 h-3 rounded-full bg-sky-400" />
              <span className="w-1 h-4.5 rounded-full bg-emerald-400" />
              <span className="w-1 h-2.5 rounded-full bg-rose-400" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-base tracking-tight text-white">
                PhishLens<span className="text-sky-400">.DL</span>
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold uppercase tracking-wider bg-sky-500/10 text-sky-300 border border-sky-500/25">
                <Sparkles className="w-2.5 h-2.5" />
                SAIA2153
              </span>
            </div>
            <p className="text-[11px] text-slate-400 hidden md:block">
              TextCNN & BiLSTM Phishing Email Detection Studio
            </p>
          </div>
        </button>

        {/* Primary Tab Switcher */}
        <nav className="flex items-center gap-1 bg-slate-900/80 p-1 rounded-xl border border-white/[0.07] overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-sky-500 text-white shadow-md shadow-sky-500/25'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
                }`}
              >
                {item.icon}
                <span className="hidden xl:inline">{item.label}</span>
                <span className="xl:hidden">{item.shortLabel}</span>
              </button>
            );
          })}
        </nav>

        {/* Reference Repo Link */}
        <div className="hidden xl:flex items-center gap-2">
          <a
            href="https://github.com/luqmanks/deep-learning-group-project"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] transition-colors"
          >
            <span>ML Reference Repo</span>
            <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
          </a>
        </div>
      </div>
    </header>
  );
};
