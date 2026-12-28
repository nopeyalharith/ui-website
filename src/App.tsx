import React, { useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { BookOpen, ExternalLink } from 'lucide-react';
import { Navbar, type ActiveTab } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { LiveScanner, INITIAL_DEMO_PRESET } from './components/LiveScanner';
import { DatasetExplorer } from './components/DatasetExplorer';
import { ExperimentsLab } from './components/ExperimentsLab';
import { GeneralizationLab } from './components/GeneralizationLab';
import { useGlobalFlashlight } from './components/FlashlightFrame';
import { analyzeEmail, type ModelPrediction } from './engine/inference';

gsap.registerPlugin(useGSAP);

export const App: React.FC = () => {
  useGlobalFlashlight();

  const [activeTab, setActiveTab] = useState<ActiveTab>('scanner');
  const [scannerPreset, setScannerPreset] = useState<{
    subject: string;
    body: string;
    note?: string;
    source?: string;
    label?: number;
  } | null>(null);

  const [livePrediction, setLivePrediction] = useState<ModelPrediction>(() => {
    return analyzeEmail(INITIAL_DEMO_PRESET.subject ?? '', INITIAL_DEMO_PRESET.text, 0.5).baseline;
  });

  const panelWrapRef = useRef<HTMLDivElement | null>(null);

  useGSAP(
    () => {
      const el = panelWrapRef.current;
      if (!el) return;
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduce) {
        gsap.fromTo(el, { autoAlpha: 0.65 }, { autoAlpha: 1, duration: 0.14, ease: 'none' });
      } else {
        gsap.fromTo(
          el,
          { autoAlpha: 0, y: 8 },
          { autoAlpha: 1, y: 0, duration: 0.24, ease: 'power3.out', clearProps: 'transform' }
        );
      }
    },
    { dependencies: [activeTab] }
  );

  const handleSendToScanner = (preset: {
    subject: string;
    body: string;
    note: string;
    source: string;
    label: number;
  }) => {
    setScannerPreset({ ...preset });
    setLivePrediction(analyzeEmail(preset.subject, preset.body, 0.5).baseline);
    setActiveTab('scanner');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col observatory-canvas text-[var(--ink-primary)]">
      <Navbar activeTab={activeTab} onSelectTab={setActiveTab} />
      <HeroSection
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        livePrediction={livePrediction}
      />

      <main
        id="workspace-main"
        className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8"
      >
        <div ref={panelWrapRef} role="tabpanel" aria-labelledby={`tab-${activeTab}`}>
          {activeTab === 'scanner' && (
            <LiveScanner
              externalPreset={scannerPreset}
              onPredictionChange={setLivePrediction}
            />
          )}
          {activeTab === 'dataset' && (
            <DatasetExplorer onSendToScanner={handleSendToScanner} />
          )}
          {activeTab === 'experiments' && <ExperimentsLab />}
          {activeTab === 'generalization' && <GeneralizationLab />}
        </div>
      </main>

      <footer className="border-t border-[var(--line-subtle)] bg-[#05070B] mt-12 safe-bottom">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 text-xs text-[var(--ink-secondary)]">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2 text-[var(--ink-primary)] font-semibold">
              <BookOpen className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
              <span>SAIA2153 Deep Learning Group Project — PhishLens DL Observatory</span>
            </div>
            <p className="text-xs text-[var(--ink-tertiary)] leading-relaxed">
              Corpus Benchmark: A. Al-Subaiey et al., &ldquo;Novel interpretable and robust
              web-based AI platform for phishing email detection,&rdquo; arXiv:2405.11619, 2024
              (CEAS_08, Enron, Ling, Nazario, Nigerian_Fraud, SpamAssasin).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <a
              href="https://github.com/luqmanks/deep-learning-group-project"
              target="_blank"
              rel="noreferrer"
              className="tactile-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--line-subtle)] bg-[#0B1018] hover:border-sky-400/40 text-[var(--ink-primary)]"
            >
              <span>ML Pipeline Repo</span>
              <ExternalLink className="w-3 h-3 text-[var(--ink-tertiary)]" aria-hidden="true" />
            </a>
            <a
              href="https://github.com/nopeyalharith/ui-website"
              target="_blank"
              rel="noreferrer"
              className="tactile-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--line-subtle)] bg-[#0B1018] hover:border-sky-400/40 text-[var(--ink-primary)]"
            >
              <span>UI Observatory Repo</span>
              <ExternalLink className="w-3 h-3 text-[var(--ink-tertiary)]" aria-hidden="true" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
