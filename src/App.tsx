import React, { useState } from 'react';
import { Navbar, type ActiveTab } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { LiveScanner } from './components/LiveScanner';
import { DatasetExplorer } from './components/DatasetExplorer';
import { ExperimentsLab } from './components/ExperimentsLab';
import { GeneralizationLab } from './components/GeneralizationLab';
import { BookOpen, ExternalLink } from 'lucide-react';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('scanner');
  const [scannerPreset, setScannerPreset] = useState<{
    subject: string;
    body: string;
    note?: string;
    source?: string;
    label?: number;
  } | null>(null);

  const handleSendToScanner = (preset: {
    subject: string;
    body: string;
    note: string;
    source: string;
    label: number;
  }) => {
    setScannerPreset({ ...preset });
    setActiveTab('scanner');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#080B11] bg-grid-pattern text-slate-100">
      <Navbar activeTab={activeTab} onSelectTab={setActiveTab} />
      <HeroSection activeTab={activeTab} onSelectTab={setActiveTab} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'scanner' && <LiveScanner externalPreset={scannerPreset} />}
        {activeTab === 'dataset' && <DatasetExplorer onSendToScanner={handleSendToScanner} />}
        {activeTab === 'experiments' && <ExperimentsLab />}
        {activeTab === 'generalization' && <GeneralizationLab />}
      </main>

      <footer className="border-t border-white/[0.07] bg-[#06080D] mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs text-slate-400">
          <div className="space-y-1 max-w-2xl">
            <div className="flex items-center gap-2 text-slate-200 font-semibold">
              <BookOpen className="w-3.5 h-3.5 text-sky-400" />
              <span>SAIA2153 Deep Learning Group Project — PhishLens DL Studio</span>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Dataset Reference: A. Al-Subaiey et al., &ldquo;Novel interpretable and robust
              web-based AI platform for phishing email detection,&rdquo; arXiv:2405.11619, 2024
              (CEAS_08, Enron, Ling, Nazario, Nigerian_Fraud, SpamAssasin).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <a
              href="https://github.com/luqmanks/deep-learning-group-project"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-slate-300 hover:text-sky-300 transition-colors"
            >
              <span>ML Pipeline Repo</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href="https://github.com/nopeyalharith/ui-website"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-slate-300 hover:text-sky-300 transition-colors"
            >
              <span>UI Website Repo</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
