import React from 'react';
import { ArrowRight, CheckCircle2, Layers, ShieldCheck, Activity, GitBranch } from 'lucide-react';
import type { ActiveTab } from './Navbar';

interface HeroSectionProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ activeTab, onSelectTab }) => {
  return (
    <section className="relative overflow-hidden border-b border-white/[0.07] bg-gradient-to-b from-[#0B111E] via-[#080B11] to-[#080B11]">
      {/* Architectural glows */}
      <div className="pointer-events-none absolute -top-36 left-1/4 w-[34rem] h-[20rem] rounded-full bg-sky-500/10 blur-[110px]" />
      <div className="pointer-events-none absolute -top-24 right-1/5 w-[26rem] h-[18rem] rounded-full bg-rose-500/10 blur-[110px]" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-8">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div className="max-w-3xl">
            <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1 rounded-full bg-slate-900/90 border border-white/[0.09] text-xs text-slate-300 mb-4">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-mono text-sky-300">SAIA2153 Deep Learning Group Project</span>
              <span className="text-slate-600">•</span>
              <span>6 Source Corpora · Keras TextCNN vs BiLSTM</span>
            </div>

            <h1 className="font-display text-2xl sm:text-4xl lg:text-[2.6rem] font-bold text-white leading-[1.12]">
              Detecting Phishing Emails via{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 via-cyan-300 to-emerald-300">
                3–5 Word Convolutional Filters
              </span>
            </h1>

            <p className="mt-3 text-sm sm:text-base text-slate-400 leading-relaxed max-w-2xl">
              An interactive research & live inference studio built on{' '}
              <span className="text-slate-200 font-medium">82,486 emails</span> across six public corpora.
              Test live emails through the exact{' '}
              <code className="text-xs px-1.5 py-0.5 rounded bg-slate-800/90 text-sky-300 border border-white/10">
                preprocessing.py
              </code>{' '}
              pipeline, inspect <code className="text-xs text-slate-300">k = 3, 4, 5</code> phrase activations,
              and explore controlled architecture, cue-token, and unseen-source domain-shift experiments.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {activeTab !== 'scanner' && (
              <button
                type="button"
                onClick={() => onSelectTab('scanner')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-sky-500 hover:bg-sky-400 text-white shadow-lg shadow-sky-500/20 transition-all cursor-pointer"
              >
                <span>Open Live Email Scanner</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onSelectTab(activeTab === 'experiments' ? 'generalization' : 'experiments')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium bg-white/[0.05] hover:bg-white/[0.09] text-slate-200 border border-white/[0.1] transition-all cursor-pointer"
            >
              <span>
                {activeTab === 'experiments'
                  ? 'Inspect SpamAssassin Domain Shift'
                  : 'View 3-Seed Controlled Ablations'}
              </span>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </button>
          </div>
        </div>

        {/* 4 Key Benchmark KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mt-7">
          <div className="rounded-2xl bg-slate-900/65 border border-white/[0.07] p-4 hover:border-sky-500/30 transition-colors">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
              <span>Winning Model (Val F1)</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="font-mono text-xl sm:text-2xl font-bold text-white tabular-nums">
              0.9895 <span className="text-xs font-normal text-slate-400">± 0.0004</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Baseline TextCNN (Plain) · 3 random seeds
            </p>
          </div>

          <div className="rounded-2xl bg-slate-900/65 border border-white/[0.07] p-4 hover:border-sky-500/30 transition-colors">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
              <span>Leakage-Free Corpus</span>
              <GitBranch className="w-4 h-4 text-sky-400" />
            </div>
            <div className="font-mono text-xl sm:text-2xl font-bold text-white tabular-nums">
              72,144 <span className="text-xs font-normal text-slate-400">/ 82,486</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              TF-IDF cos ≥ 0.90 grouped (61,119 clusters)
            </p>
          </div>

          <div className="rounded-2xl bg-slate-900/65 border border-white/[0.07] p-4 hover:border-sky-500/30 transition-colors">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
              <span>Test vs Unseen ROC-AUC</span>
              <Activity className="w-4 h-4 text-amber-400" />
            </div>
            <div className="font-mono text-xl sm:text-2xl font-bold text-white tabular-nums">
              0.999 <span className="text-slate-500">/</span>{' '}
              <span className="text-amber-300">0.965</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Test F1 0.986 · Unseen SpamAssassin F1 0.773
            </p>
          </div>

          <div className="rounded-2xl bg-slate-900/65 border border-white/[0.07] p-4 hover:border-sky-500/30 transition-colors">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
              <span>Input & Vocabulary Spec</span>
              <Layers className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="font-mono text-xl sm:text-2xl font-bold text-white tabular-nums">
              200 <span className="text-xs font-normal text-slate-400">tok</span> × 20k{' '}
              <span className="text-xs font-normal text-slate-400">vocab</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Exact Python pipeline running in-browser</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
