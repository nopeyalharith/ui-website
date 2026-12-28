import React, { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ArrowRight, CheckCircle2, Layers, ShieldCheck, Activity, GitBranch } from 'lucide-react';
import type { ActiveTab } from './Navbar';
import type { ModelPrediction } from '../engine/inference';
import { NeuralConvCanvas } from './NeuralConvCanvas';
import { FlashlightFrame } from './FlashlightFrame';

gsap.registerPlugin(useGSAP);

interface HeroSectionProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  livePrediction: ModelPrediction;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  activeTab,
  onSelectTab,
  livePrediction,
}) => {
  const heroRef = useRef<HTMLElement | null>(null);

  // Single orchestrated page-load moment (`frontend-design` + `gsap-react` + `choreograph`)
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('[data-hero-reveal]', {
          autoAlpha: 0,
          y: 14,
          duration: 0.46,
          stagger: 0.065,
          ease: 'power3.out',
          clearProps: 'transform',
        });
      });
      return () => mm.revert();
    },
    { scope: heroRef }
  );

  return (
    <section
      ref={heroRef}
      className="relative border-b border-[var(--line-subtle)] bg-gradient-to-b from-[#090E17] to-[#06080D]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-7 pb-7 space-y-6">
        {/* Asymmetric 12-Column Observatory Header: Editorial Brief (7) + Live 3D Lattice (5) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-4">
            <h1
              data-hero-reveal
              className="font-display text-2xl sm:text-4xl lg:text-[2.65rem] font-bold text-[var(--ink-primary)] leading-[1.09]"
            >
              Detecting Phishing Emails with 3–5 Word Convolutional Filters
            </h1>

            <p
              data-hero-reveal
              className="text-sm sm:text-[15px] text-[var(--ink-secondary)] leading-relaxed max-w-[65ch]"
            >
              Run raw emails through our browser replica of{' '}
              <code className="text-xs px-1.5 py-0.5 rounded bg-[#0E1624] text-sky-300 border border-[var(--line-subtle)]">
                preprocessing.py
              </code>
              , inspect live <code className="text-xs text-[var(--ink-primary)]">k = 3, 4, 5</code>{' '}
              phrase activations across <strong className="text-[var(--ink-primary)]">82,486 emails</strong>{' '}
              from six public corpora, and compare controlled TextCNN, BiLSTM, cue-token, and
              unseen SpamAssassin domain-shift benchmarks.
            </p>

            <div data-hero-reveal className="flex flex-wrap items-center gap-2.5 pt-1">
              {activeTab !== 'scanner' && (
                <button
                  type="button"
                  onClick={() => onSelectTab('scanner')}
                  className="tactile-btn inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl text-sm font-semibold bg-sky-400 hover:bg-sky-300 text-[#05080F] cursor-pointer"
                >
                  <span>Open Live Email Scanner</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  onSelectTab(activeTab === 'experiments' ? 'generalization' : 'experiments')
                }
                className="tactile-btn inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl text-sm font-medium bg-[#0E1522] hover:bg-[#141E30] text-[var(--ink-primary)] border border-[var(--line-subtle)] hover:border-sky-400/35 cursor-pointer"
              >
                <span>
                  {activeTab === 'experiments'
                    ? 'Inspect SpamAssassin Domain Shift'
                    : 'Compare 3-Seed Model Ablations'}
                </span>
                <ArrowRight className="w-4 h-4 text-[var(--ink-tertiary)]" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onSelectTab('dataset')}
                className={`tactile-btn inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[42px] rounded-xl text-sm font-medium border cursor-pointer ${
                  activeTab === 'dataset'
                    ? 'bg-sky-500/15 border-sky-400/40 text-sky-200'
                    : 'bg-transparent hover:bg-white/[0.03] text-[var(--ink-secondary)] border-[var(--line-subtle)]'
                }`}
              >
                <span>Explore 6-Stage Data Hygiene</span>
              </button>
            </div>
          </div>

          {/* Live 3D Three.js r188 Convolutional Receptive-Field Lattice */}
          <div data-hero-reveal className="lg:col-span-5">
            <NeuralConvCanvas prediction={livePrediction} />
          </div>
        </div>

        {/* Architectural Hairline Benchmark Ledger (Replaces 4 separate SaaS cards) */}
        <div data-hero-reveal>
          <FlashlightFrame className="overflow-hidden">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--line-subtle)]">
              <div className="p-4 sm:p-5">
                <div className="flex items-center justify-between text-xs text-[var(--ink-tertiary)] mb-1.5">
                  <span>Selected Model (Val F1)</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                </div>
                <div className="font-mono text-xl sm:text-2xl font-bold text-[var(--ink-primary)] tabular-nums">
                  0.9895{' '}
                  <span className="text-xs font-normal text-[var(--ink-tertiary)]">± 0.0004</span>
                </div>
                <p className="text-xs text-[var(--ink-secondary)] mt-1">
                  Baseline TextCNN (Plain) · 3 seeds
                </p>
              </div>

              <div className="p-4 sm:p-5 sm:border-b lg:border-b-0 border-[var(--line-subtle)]">
                <div className="flex items-center justify-between text-xs text-[var(--ink-tertiary)] mb-1.5">
                  <span>Leakage-Free Corpus</span>
                  <GitBranch className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                </div>
                <div className="font-mono text-xl sm:text-2xl font-bold text-[var(--ink-primary)] tabular-nums">
                  72,144{' '}
                  <span className="text-xs font-normal text-[var(--ink-tertiary)]">/ 82,486</span>
                </div>
                <p className="text-xs text-[var(--ink-secondary)] mt-1">
                  TF-IDF cos ≥ 0.90 grouped (61,119 clusters)
                </p>
              </div>

              <div className="p-4 sm:p-5">
                <div className="flex items-center justify-between text-xs text-[var(--ink-tertiary)] mb-1.5">
                  <span>Test vs Unseen ROC-AUC</span>
                  <Activity className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                </div>
                <div className="font-mono text-xl sm:text-2xl font-bold text-[var(--ink-primary)] tabular-nums">
                  0.999 <span className="text-[var(--ink-tertiary)]">/</span>{' '}
                  <span className="text-amber-300">0.965</span>
                </div>
                <p className="text-xs text-[var(--ink-secondary)] mt-1">
                  Test F1 0.986 · Unseen SpamAssassin F1 0.773
                </p>
              </div>

              <div className="p-4 sm:p-5">
                <div className="flex items-center justify-between text-xs text-[var(--ink-tertiary)] mb-1.5">
                  <span>Receptive Window Spec</span>
                  <Layers className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                </div>
                <div className="font-mono text-xl sm:text-2xl font-bold text-[var(--ink-primary)] tabular-nums">
                  200 <span className="text-xs font-normal text-[var(--ink-tertiary)]">tok</span> ×
                  20k <span className="text-xs font-normal text-[var(--ink-tertiary)]">vocab</span>
                </div>
                <p className="text-xs text-[var(--ink-secondary)] mt-1 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span>Client-side deterministic pipeline</span>
                </p>
              </div>
            </div>
          </FlashlightFrame>
        </div>
      </div>
    </section>
  );
};
