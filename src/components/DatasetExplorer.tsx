import React, { useState } from 'react';
import {
  Database,
  Filter,
  ArrowRight,
  BarChart3,
  Layers,
  CheckCircle2,
  AlertCircle,
  Send,
} from 'lucide-react';
import datasetStats from '../data/datasetStats.json';

interface DatasetExplorerProps {
  onSendToScanner: (preset: {
    subject: string;
    body: string;
    note: string;
    source: string;
    label: number;
  }) => void;
}

const HYGIENE_STEPS = [
  {
    stage: '01',
    title: 'Raw 6-Source Ingestion',
    count: 82486,
    delta: '6 separate CSVs',
    detail: 'Loaded CEAS_08, Enron, Ling, Nazario, Nigerian_Fraud & SpamAssasin individually to preserve source provenance.',
  },
  {
    stage: '02',
    title: 'Minimum 3-Word Filter',
    count: 81876,
    delta: '-610 empty/stub rows',
    detail: 'Dropped rows with fewer than 3 alphabetic tokens after clean_text() sanitization.',
  },
  {
    stage: '03',
    title: 'Conflicting Label Removal',
    count: 81874,
    delta: '-2 contradictions',
    detail: 'Removed rows sharing identical first 200 plain words but carrying opposite 0/1 labels.',
  },
  {
    stage: '04',
    title: 'Exact 200-Word Deduplication',
    count: 72877,
    delta: '-8,997 exact repeats',
    detail: 'Deduplicated on the exact 200-word model input key so identical inputs never inflate accuracy.',
  },
  {
    stage: '05',
    title: 'TF-IDF (cos ≥ 0.90) Template Grouping',
    count: 72203,
    delta: '61,119 groups (-674 ext)',
    detail: 'Clustered near-copy templates (largest cluster: 129 emails); dropped 674 SpamAssasin near-copies of seen sources.',
  },
  {
    stage: '06',
    title: 'Post-Encoding <unk> Collision Purge',
    count: 72144,
    delta: '-12 val / -47 test',
    detail: 'Removed Val/Test emails whose 200-ID integer vector matched an earlier split after rare-word <unk> mapping.',
  },
];

export const DatasetExplorer: React.FC<DatasetExplorerProps> = ({ onSendToScanner }) => {
  const [selectedSource, setSelectedSource] = useState<string>('All');
  const maxHistVal = Math.max(
    ...datasetStats.lengthStats.histogram.map((b) => Math.max(b.legit, b.spam))
  );
  const maxLegitWord = datasetStats.topWords.legit[0]?.count ?? 1;
  const maxSpamWord = datasetStats.topWords.spam[0]?.count ?? 1;

  const filteredSamples =
    selectedSource === 'All'
      ? datasetStats.samples
      : datasetStats.samples.filter((s) => s.source === selectedSource);

  return (
    <div className="space-y-8">
      {/* 1. 6-Stage Leakage-Free Hygiene Pipeline */}
      <div className="rounded-2xl bg-slate-900/75 border border-white/[0.08] p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-5">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-sky-400 mb-1">
              <Filter className="w-3.5 h-3.5" />
              <span>01_data_preparation.ipynb · Anti-Leakage Protocol</span>
            </div>
            <h2 className="font-display text-xl font-bold text-white">
              Leakage-Proof Data Hygiene & Template Clustering Funnel
            </h2>
          </div>
          <a
            href="https://www.kaggle.com/datasets/naserabdullahalam/phishing-email-dataset"
            target="_blank"
            rel="noreferrer"
            className="text-xs font-mono text-sky-300 hover:text-sky-200 underline underline-offset-4"
          >
            Kaggle Dataset (Al-Subaiey et al., 2024) ↗
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {HYGIENE_STEPS.map((s) => (
            <div
              key={s.stage}
              className="rounded-xl bg-slate-950/80 border border-white/[0.07] p-4 flex flex-col justify-between hover:border-sky-500/30 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-xs px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/25">
                    Stage {s.stage}
                  </span>
                  <span className="font-mono text-xs text-amber-300">{s.delta}</span>
                </div>
                <h3 className="font-display text-sm font-semibold text-white">{s.title}</h3>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{s.detail}</p>
              </div>
              <div className="mt-3 pt-2.5 border-t border-white/[0.06] flex items-baseline justify-between">
                <span className="text-[11px] text-slate-500">Rows Remaining</span>
                <span className="font-mono text-base font-bold text-white tabular-nums">
                  {s.count.toLocaleString()}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Final 4 Splits Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-5 pt-5 border-t border-white/[0.07]">
          {datasetStats.splits.map((sp) => (
            <div
              key={sp.name}
              className="rounded-xl bg-slate-950/60 border border-white/[0.07] p-3.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white">{sp.name}</span>
                <span className="font-mono text-xs text-sky-300">
                  {(sp.spamShare * 100).toFixed(1)}% spam
                </span>
              </div>
              <div className="font-mono text-2xl font-bold text-white mt-1 tabular-nums">
                {sp.rows.toLocaleString()}
              </div>
              <div className="h-1.5 rounded-full bg-emerald-500/30 overflow-hidden mt-2 flex">
                <div
                  className="bg-rose-500 h-full"
                  style={{ width: `${sp.spamShare * 100}%` }}
                  title={`Spam: ${sp.spam.toLocaleString()}`}
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-2 leading-snug">{sp.purpose}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Six Source Corpora Breakdown */}
      <div className="rounded-2xl bg-slate-900/75 border border-white/[0.08] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-400 mb-1">
              <Database className="w-3.5 h-3.5" />
              <span>Why Pre-Merged phishing_email.csv Was Rejected</span>
            </div>
            <h2 className="font-display text-xl font-bold text-white">
              Six Constituent Email Corpora & Class Balance
            </h2>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5 text-emerald-300">
              <span className="w-3 h-3 rounded-sm bg-emerald-500" />
              Legitimate (0)
            </span>
            <span className="inline-flex items-center gap-1.5 text-rose-300">
              <span className="w-3 h-3 rounded-sm bg-rose-500" />
              Phishing / Spam (1)
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {datasetStats.rawSources.map((src) => {
            const spamPct = Math.round((src.rawSpam / src.rawTotal) * 100);
            const legitPct = 100 - spamPct;
            const isExternal = src.source === 'SpamAssasin';
            return (
              <div
                key={src.source}
                className={`rounded-xl p-4 border transition-all ${
                  isExternal
                    ? 'bg-amber-950/20 border-amber-500/35'
                    : 'bg-slate-950/80 border-white/[0.07]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-mono text-base font-bold text-white">{src.source}</h3>
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded-full border whitespace-nowrap shrink-0 ${
                      isExternal
                        ? 'bg-amber-500/20 text-amber-300 border-amber-400/40'
                        : 'bg-white/[0.05] text-slate-300 border-white/[0.1]'
                    }`}
                  >
                    {src.role}
                  </span>
                </div>

                <p className="text-xs text-slate-400 mt-2 min-h-[36px] leading-relaxed">
                  {src.desc}
                </p>

                <div className="mt-3">
                  <div className="flex justify-between text-[11px] font-mono mb-1 tabular-nums">
                    <span className="text-emerald-300">
                      Legit: {src.rawLegit.toLocaleString()} ({legitPct}%)
                    </span>
                    <span className="text-rose-300">
                      Spam: {src.rawSpam.toLocaleString()} ({spamPct}%)
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-900 overflow-hidden flex border border-white/[0.06]">
                    <div
                      className="bg-emerald-500 h-full"
                      style={{ width: `${legitPct}%` }}
                    />
                    <div className="bg-rose-500 h-full" style={{ width: `${spamPct}%` }} />
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-white/[0.06] flex justify-between text-[11px] font-mono text-slate-400 tabular-nums">
                  <span>Raw: {src.rawTotal.toLocaleString()}</span>
                  {isExternal ? (
                    <span className="text-amber-300">
                      Clean Holdout: {((src.extLegit ?? 0) + (src.extSpam ?? 0)).toLocaleString()}
                    </span>
                  ) : (
                    <span>
                      Train: {(src.trainLegit + src.trainSpam).toLocaleString()} · Test:{' '}
                      {(src.testLegit + src.testSpam).toLocaleString()}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Token Length Distribution & Top Words */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Length Histogram */}
        <div className="lg:col-span-6 rounded-2xl bg-slate-900/75 border border-white/[0.08] p-6 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-sky-400 mb-1">
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Training Set EDA (n = 47,197)</span>
            </div>
            <h3 className="font-display text-lg font-bold text-white">
              Token Length Distribution & 200-Word Cutoff
            </h3>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Phishing & spam emails are significantly shorter (
              <span className="text-rose-300 font-mono">median 64</span>, 75th pct{' '}
              <span className="text-rose-300 font-mono">164</span>) than legitimate emails (
              <span className="text-emerald-300 font-mono">median 163</span>, mean{' '}
              <span className="text-emerald-300 font-mono">277.8</span>), so over 75% of spam fits
              completely inside <code className="font-mono text-sky-300">MAX_LEN = 200</code>.
            </p>

            {/* Bar Histogram */}
            <div className="mt-5 pt-4 px-2 pb-2 rounded-xl bg-slate-950/85 border border-white/[0.06]">
              <div className="relative h-48 flex items-end gap-1.5">
                {datasetStats.lengthStats.histogram.map((bin, idx) => {
                  const legitH = Math.max(2, (bin.legit / maxHistVal) * 100);
                  const spamH = Math.max(2, (bin.spam / maxHistVal) * 100);
                  const isCutoff = bin.binStart === 200;
                  return (
                    <div
                      key={bin.range}
                      className="flex-1 h-full flex flex-col justify-end items-center relative group"
                    >
                      {isCutoff && (
                        <div className="absolute -top-3 bottom-0 -left-1 border-l-2 border-dashed border-sky-400 z-10 pointer-events-none">
                          <span className="px-1.5 py-0.5 rounded bg-sky-500 text-[9px] font-mono font-bold text-white whitespace-nowrap ml-1">
                            MAX_LEN=200
                          </span>
                        </div>
                      )}
                      <div
                        title={`${bin.range} tokens — Legit: ${bin.legit.toLocaleString()} | Spam: ${bin.spam.toLocaleString()}`}
                        className="w-full flex items-end justify-center gap-[1px] h-full"
                      >
                        <div
                          className="w-1/2 bg-emerald-400/80 hover:bg-emerald-300 rounded-t-xs transition-all"
                          style={{ height: `${legitH}%` }}
                        />
                        <div
                          className="w-1/2 bg-rose-400/85 hover:bg-rose-300 rounded-t-xs transition-all"
                          style={{ height: `${spamH}%` }}
                        />
                      </div>
                      {idx % 4 === 0 && (
                        <span className="text-[9px] font-mono text-slate-500 mt-1">
                          {bin.binStart}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="text-center text-[10px] font-mono text-slate-500 mt-1">
                Tokens per email (clipped at 1,000) · Hover any bar for exact counts
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 mt-4">
            <div className="rounded-xl bg-emerald-500/[0.07] border border-emerald-500/20 p-3">
              <div className="text-xs font-semibold text-emerald-300">Legitimate (0)</div>
              <div className="font-mono text-xs text-slate-300 mt-1">
                Median: <strong>163</strong> · IQR: 82–316 · Mean: 277.8
              </div>
            </div>
            <div className="rounded-xl bg-rose-500/[0.07] border border-rose-500/20 p-3">
              <div className="text-xs font-semibold text-rose-300">Phishing / Spam (1)</div>
              <div className="font-mono text-xs text-slate-300 mt-1">
                Median: <strong>64</strong> · IQR: 35–164 · Mean: 158.1
              </div>
            </div>
          </div>
        </div>

        {/* Top Words Per Class */}
        <div className="lg:col-span-6 rounded-2xl bg-slate-900/75 border border-white/[0.08] p-6">
          <div className="inline-flex items-center gap-1.5 text-xs font-mono text-sky-400 mb-1">
            <Layers className="w-3.5 h-3.5" />
            <span>Stopword-Filtered Corpus Signal</span>
          </div>
          <h3 className="font-display text-lg font-bold text-white">
            Most Frequent Content Words in Training Split
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Notice corpus-specific artifacts (<code className="font-mono text-emerald-300">enron</code>,{' '}
            <code className="font-mono text-emerald-300">ect</code>,{' '}
            <code className="font-mono text-emerald-300">hou</code>) in legitimate mail — one reason
            unseen external sources like SpamAssassin experience domain shift.
          </p>

          <div className="grid grid-cols-2 gap-4 mt-4">
            <div>
              <div className="text-xs font-semibold text-emerald-300 mb-2">
                Top Legitimate Words
              </div>
              <div className="space-y-1.5">
                {datasetStats.topWords.legit.slice(0, 12).map((item) => (
                  <div key={item.word} className="text-xs">
                    <div className="flex justify-between font-mono text-[11px] mb-0.5">
                      <span className="text-slate-200">{item.word}</span>
                      <span className="text-slate-400 tabular-nums">
                        {item.count.toLocaleString()}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-950 overflow-hidden">
                      <div
                        className="h-full bg-emerald-500/75 rounded-full"
                        style={{ width: `${(item.count / maxLegitWord) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-rose-300 mb-2">
                Top Phishing / Spam Words
              </div>
              <div className="space-y-1.5">
                {datasetStats.topWords.spam.slice(0, 12).map((item) => (
                  <div key={item.word} className="text-xs">
                    <div className="flex justify-between font-mono text-[11px] mb-0.5">
                      <span className="text-slate-200">{item.word}</span>
                      <span className="text-slate-400 tabular-nums">
                        {item.count.toLocaleString()}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-950 overflow-hidden">
                      <div
                        className="h-full bg-rose-500/75 rounded-full"
                        style={{ width: `${(item.count / maxSpamWord) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Interactive Sample Explorer -> Send directly to Live Scanner */}
      <div className="rounded-2xl bg-slate-900/75 border border-white/[0.08] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="font-display text-lg font-bold text-white">
              Inspect Real Held-Out Emails by Source
            </h3>
            <p className="text-xs text-slate-400">
              Filter examples from Test & Unseen SpamAssassin splits and send any email directly into
              the Neural X-Ray Scanner.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {['All', 'Nazario', 'Nigerian_Fraud', 'CEAS_08', 'Enron', 'Ling', 'SpamAssasin'].map(
              (src) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setSelectedSource(src)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-colors cursor-pointer ${
                    selectedSource === src
                      ? 'bg-sky-500 text-white'
                      : 'bg-slate-950 text-slate-400 hover:text-white border border-white/[0.07]'
                  }`}
                >
                  {src}
                </button>
              )
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredSamples.map((s) => (
            <div
              key={s.id}
              className="rounded-xl bg-slate-950/85 border border-white/[0.07] p-4 flex flex-col justify-between gap-3 hover:border-sky-400/40 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    {s.label === 1 ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-rose-500/20 text-rose-300">
                        <AlertCircle className="w-3 h-3" />
                        Phishing/Spam (1)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-emerald-500/20 text-emerald-300">
                        <CheckCircle2 className="w-3 h-3" />
                        Legitimate (0)
                      </span>
                    )}
                    <span className="text-xs font-mono text-sky-300">{s.source}</span>
                  </div>
                </div>
                <h4 className="font-display text-sm font-semibold text-white">{s.title}</h4>
                <p className="text-xs font-mono text-slate-400 mt-1.5 line-clamp-3 leading-relaxed">
                  {s.text}
                </p>
              </div>

              <div className="flex items-center justify-between pt-2.5 border-t border-white/[0.06]">
                <span className="text-[11px] text-slate-500 truncate max-w-[65%]">{s.note}</span>
                <button
                  type="button"
                  onClick={() =>
                    onSendToScanner({
                      subject: '',
                      body: s.text,
                      note: s.note,
                      source: s.source,
                      label: s.label,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-500/15 hover:bg-sky-500 text-sky-300 hover:text-white border border-sky-400/30 transition-all cursor-pointer shrink-0"
                >
                  <Send className="w-3 h-3" />
                  <span>Scan in X-Ray</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
