import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Send,
  ExternalLink,
} from 'lucide-react';
import datasetStats from '../data/datasetStats.json';
import { FlashlightFrame } from './FlashlightFrame';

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
    stage: 1,
    title: 'Raw 6-Source Ingestion',
    count: 82486,
    delta: '6 separate CSVs',
    detail:
      'Loaded CEAS_08, Enron, Ling, Nazario, Nigerian_Fraud & SpamAssasin individually to retain corpus provenance.',
  },
  {
    stage: 2,
    title: 'Minimum 3-Word Filter',
    count: 81876,
    delta: '-610 stub rows',
    detail:
      'Dropped messages with fewer than 3 alphabetic tokens after clean_text() sanitization.',
  },
  {
    stage: 3,
    title: 'Conflicting Label Removal',
    count: 81874,
    delta: '-2 contradictions',
    detail:
      'Removed rows sharing identical 200-word windows while carrying opposite 0/1 ground-truth labels.',
  },
  {
    stage: 4,
    title: 'Exact 200-Word Deduplication',
    count: 72877,
    delta: '-8,997 repeats',
    detail:
      'Deduplicated on the exact 200-word input key so repeated payloads never inflate test metrics.',
  },
  {
    stage: 5,
    title: 'TF-IDF (cos ≥ 0.90) Template Grouping',
    count: 72203,
    delta: '61,119 clusters (-674 ext)',
    detail:
      'Grouped near-copy phishing templates (max cluster: 129 emails) and purged 674 external near-copies.',
  },
  {
    stage: 6,
    title: 'Post-Encoding <unk> Collision Purge',
    count: 72144,
    delta: '-12 val / -47 test',
    detail:
      'Removed Val/Test vectors matching an earlier split after out-of-vocabulary words mapped to <unk>.',
  },
];

export const DatasetExplorer: React.FC<DatasetExplorerProps> = ({ onSendToScanner }) => {
  const [selectedSource, setSelectedSource] = useState<string>('All');
  const [activeBinIdx, setActiveBinIdx] = useState<number | null>(null);

  const maxHistVal = Math.max(
    ...datasetStats.lengthStats.histogram.map((b) => Math.max(b.legit, b.spam))
  );
  const maxLegitWord = datasetStats.topWords.legit[0]?.count ?? 1;
  const maxSpamWord = datasetStats.topWords.spam[0]?.count ?? 1;

  const filteredSamples =
    selectedSource === 'All'
      ? datasetStats.samples
      : datasetStats.samples.filter((s) => s.source === selectedSource);

  const activeBin =
    activeBinIdx !== null ? datasetStats.lengthStats.histogram[activeBinIdx] : null;

  return (
    <div className="space-y-7">
      {/* 1. 6-Stage Anti-Leakage Hygiene Funnel */}
      <FlashlightFrame className="overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-[var(--line-subtle)] flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[var(--ink-primary)]">
              Six-Stage Anti-Leakage Data Hygiene Funnel
            </h2>
            <p className="text-xs sm:text-sm text-[var(--ink-secondary)] mt-1 max-w-[70ch]">
              Reconstructed from <code className="font-mono text-sky-300">01_data_preparation.ipynb</code>:
              strict deduplication, template clustering, and post-vocabulary collision purging reduce
              82,486 raw emails to 72,144 leakage-free records.
            </p>
          </div>
          <a
            href="https://www.kaggle.com/datasets/naserabdullahalam/phishing-email-dataset"
            target="_blank"
            rel="noreferrer"
            className="tactile-btn inline-flex items-center gap-1.5 text-xs font-mono text-sky-300 hover:text-sky-200 shrink-0"
          >
            <span>Kaggle Source Corpus (Al-Subaiey et al., 2024)</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>

        {/* Hairline 6-Stage Pipeline Grid (ordered process warrants step numbers 1..6) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[var(--line-subtle)]">
          {HYGIENE_STEPS.map((s, idx) => {
            const retentionPct = (s.count / 82486) * 100;
            return (
              <div
                key={s.stage}
                className={`p-5 flex flex-col justify-between ${
                  idx >= 3 ? 'lg:border-t border-[var(--line-subtle)]' : ''
                } ${idx >= 2 ? 'md:max-lg:border-t border-[var(--line-subtle)]' : ''}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-mono text-xs font-semibold text-sky-300">
                      Step {s.stage} of 6
                    </span>
                    <span className="font-mono text-xs text-amber-300 tabular-nums">{s.delta}</span>
                  </div>
                  <h3 className="font-display text-sm font-semibold text-[var(--ink-primary)]">
                    {s.title}
                  </h3>
                  <p className="text-xs text-[var(--ink-secondary)] mt-1.5 leading-relaxed">
                    {s.detail}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[var(--line-subtle)] space-y-1.5">
                  <div className="flex items-baseline justify-between">
                    <span className="text-[11px] text-[var(--ink-tertiary)]">Retained Corpus</span>
                    <span className="font-mono text-base font-bold text-[var(--ink-primary)] tabular-nums">
                      {s.count.toLocaleString()}
                    </span>
                  </div>
                  <div className="h-1 rounded-full bg-[var(--bg-recessed)] overflow-hidden">
                    <div
                      className="h-full bg-sky-400/80 rounded-full"
                      style={{ width: `${retentionPct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Final 4 Splits Ledger Strip */}
        <div className="border-t border-[var(--line-subtle)] bg-[var(--bg-recessed)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--line-subtle)]">
          {datasetStats.splits.map((sp) => (
            <div key={sp.name} className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--ink-primary)]">{sp.name}</span>
                <span className="font-mono text-xs text-sky-300 tabular-nums">
                  {(sp.spamShare * 100).toFixed(1)}% spam
                </span>
              </div>
              <div className="font-mono text-2xl font-bold text-[var(--ink-primary)] mt-1 tabular-nums">
                {sp.rows.toLocaleString()}
              </div>
              <div className="h-1.5 rounded-full bg-emerald-500/30 overflow-hidden mt-2 flex">
                <div
                  className="bg-rose-400 h-full"
                  style={{ width: `${sp.spamShare * 100}%` }}
                />
              </div>
              <p className="text-xs text-[var(--ink-tertiary)] mt-2 leading-snug">{sp.purpose}</p>
            </div>
          ))}
        </div>
      </FlashlightFrame>

      {/* 2. Six Constituent Email Corpora & Class Balance */}
      <FlashlightFrame className="overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-[var(--line-subtle)] flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[var(--ink-primary)]">
              Six Constituent Email Corpora &amp; Class Distribution
            </h2>
            <p className="text-xs sm:text-sm text-[var(--ink-secondary)] mt-1 max-w-[68ch]">
              The pre-merged <code className="font-mono text-[var(--ink-primary)]">phishing_email.csv</code>{' '}
              discards source provenance. Ingesting the six raw corpora separately enables holding out{' '}
              <strong className="text-amber-300">SpamAssasin</strong> as a true unseen-domain test.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs shrink-0">
            <span className="inline-flex items-center gap-1.5 text-emerald-300">
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-400" />
              Legitimate (0)
            </span>
            <span className="inline-flex items-center gap-1.5 text-rose-300">
              <span className="w-2.5 h-2.5 rounded-xs bg-rose-400" />
              Phishing / Spam (1)
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[var(--line-subtle)]">
          {datasetStats.rawSources.map((src, idx) => {
            const spamPct = Math.round((src.rawSpam / src.rawTotal) * 100);
            const legitPct = 100 - spamPct;
            const isExternal = src.source === 'SpamAssasin';
            return (
              <div
                key={src.source}
                className={`p-5 flex flex-col justify-between ${
                  idx >= 3 ? 'lg:border-t border-[var(--line-subtle)]' : ''
                } ${idx >= 2 ? 'md:max-lg:border-t border-[var(--line-subtle)]' : ''} ${
                  isExternal ? 'bg-amber-950/15' : ''
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-mono text-base font-bold text-[var(--ink-primary)]">
                      {src.source}
                    </h3>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded border whitespace-nowrap shrink-0 ${
                        isExternal
                          ? 'bg-amber-500/18 text-amber-300 border-amber-400/40'
                          : 'bg-white/[0.04] text-[var(--ink-secondary)] border-[var(--line-subtle)]'
                      }`}
                    >
                      {src.role}
                    </span>
                  </div>

                  <p className="text-xs text-[var(--ink-secondary)] mt-2 leading-relaxed">
                    {src.desc}
                  </p>
                </div>

                <div className="mt-4 space-y-2.5">
                  <div>
                    <div className="flex justify-between text-[11px] font-mono mb-1 tabular-nums">
                      <span className="text-emerald-300">
                        Legit: {src.rawLegit.toLocaleString()} ({legitPct}%)
                      </span>
                      <span className="text-rose-300">
                        Spam: {src.rawSpam.toLocaleString()} ({spamPct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--bg-recessed)] overflow-hidden flex border border-[var(--line-subtle)]">
                      <div className="bg-emerald-400 h-full" style={{ width: `${legitPct}%` }} />
                      <div className="bg-rose-400 h-full" style={{ width: `${spamPct}%` }} />
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-[var(--line-subtle)] flex justify-between text-[11px] font-mono text-[var(--ink-tertiary)] tabular-nums">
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
              </div>
            );
          })}
        </div>
      </FlashlightFrame>

      {/* 3. Token Length Distribution & Top Content Words */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Length Histogram */}
        <FlashlightFrame className="lg:col-span-6 overflow-hidden flex flex-col justify-between">
          <div className="p-5 sm:p-6">
            <h3 className="font-display text-lg font-bold text-[var(--ink-primary)]">
              Token Length Distribution &amp; 200-Word Cutoff
            </h3>
            <p className="text-xs text-[var(--ink-secondary)] mt-1 leading-relaxed">
              Training split (<span className="font-mono">n = 47,197</span>): phishing messages are
              compact (<span className="text-rose-300 font-mono">median 64</span>, 75th pct{' '}
              <span className="text-rose-300 font-mono">164</span>) compared to legitimate mail (
              <span className="text-emerald-300 font-mono">median 163</span>), placing &gt;75% of spam
              completely inside <code className="font-mono text-sky-300">MAX_LEN = 200</code>.
            </p>

            {/* Interactive Touch & Keyboard Bin Readout */}
            <div className="mt-4 px-3 py-2 rounded-lg bg-[var(--bg-recessed)] border border-[var(--line-subtle)] flex items-center justify-between text-xs font-mono min-h-[36px]">
              {activeBin ? (
                <>
                  <span className="text-[var(--ink-primary)]">{activeBin.range} tokens</span>
                  <span className="tabular-nums">
                    <span className="text-emerald-300">Legit {activeBin.legit.toLocaleString()}</span>
                    {' · '}
                    <span className="text-rose-300">Spam {activeBin.spam.toLocaleString()}</span>
                  </span>
                </>
              ) : (
                <span className="text-[var(--ink-tertiary)]">
                  Hover, focus, or tap any histogram bin to read exact training counts.
                </span>
              )}
            </div>

            <div className="mt-3 pt-5 px-2.5 pb-2 rounded-xl bg-[var(--bg-recessed)] border border-[var(--line-subtle)]">
              <div className="relative h-48 flex items-end gap-1">
                {datasetStats.lengthStats.histogram.map((bin, idx) => {
                  const legitH = Math.max(2, (bin.legit / maxHistVal) * 100);
                  const spamH = Math.max(2, (bin.spam / maxHistVal) * 100);
                  const isCutoff = bin.binStart === 200;
                  const selected = activeBinIdx === idx;
                  return (
                    <button
                      key={bin.range}
                      type="button"
                      aria-label={`${bin.range} tokens: ${bin.legit} legitimate, ${bin.spam} spam`}
                      onMouseEnter={() => setActiveBinIdx(idx)}
                      onFocus={() => setActiveBinIdx(idx)}
                      onClick={() => setActiveBinIdx(idx)}
                      className={`flex-1 h-full flex flex-col justify-end items-center relative cursor-pointer rounded-xs ${
                        selected ? 'bg-white/[0.06]' : ''
                      }`}
                    >
                      {isCutoff && (
                        <div className="absolute -top-3.5 bottom-0 -left-0.5 border-l-2 border-dashed border-sky-400 z-10 pointer-events-none">
                          <span className="px-1.5 py-0.5 rounded bg-sky-500 text-[9px] font-mono font-bold text-[#05080F] whitespace-nowrap ml-1">
                            MAX_LEN=200
                          </span>
                        </div>
                      )}
                      <div className="w-full flex items-end justify-center gap-[1px] h-full">
                        <div
                          className="w-1/2 bg-emerald-400/85 rounded-t-xs"
                          style={{ height: `${legitH}%` }}
                        />
                        <div
                          className="w-1/2 bg-rose-400/85 rounded-t-xs"
                          style={{ height: `${spamH}%` }}
                        />
                      </div>
                      {idx % 4 === 0 && (
                        <span className="text-[9px] font-mono text-[var(--ink-tertiary)] mt-1">
                          {bin.binStart}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="text-center text-[10px] font-mono text-[var(--ink-tertiary)] mt-1">
                Tokens per email (clipped at 1,000)
              </div>
            </div>
          </div>

          <div className="border-t border-[var(--line-subtle)] bg-[var(--bg-recessed)] grid grid-cols-2 divide-x divide-[var(--line-subtle)]">
            <div className="p-3.5">
              <div className="text-xs font-semibold text-emerald-300">Legitimate (0)</div>
              <div className="font-mono text-xs text-[var(--ink-secondary)] mt-1 tabular-nums">
                Median <strong>163</strong> · IQR 82–316 · Mean 277.8
              </div>
            </div>
            <div className="p-3.5">
              <div className="text-xs font-semibold text-rose-300">Phishing / Spam (1)</div>
              <div className="font-mono text-xs text-[var(--ink-secondary)] mt-1 tabular-nums">
                Median <strong>64</strong> · IQR 35–164 · Mean 158.1
              </div>
            </div>
          </div>
        </FlashlightFrame>

        {/* Top Words Per Class */}
        <FlashlightFrame className="lg:col-span-6 p-5 sm:p-6">
          <h3 className="font-display text-lg font-bold text-[var(--ink-primary)]">
            Most Frequent Content Words in Training Split
          </h3>
          <p className="text-xs text-[var(--ink-secondary)] mt-1 leading-relaxed">
            Stopword-filtered counts expose corpus signatures (
            <code className="font-mono text-emerald-300">enron</code>,{' '}
            <code className="font-mono text-emerald-300">ect</code>,{' '}
            <code className="font-mono text-emerald-300">hou</code>) in legitimate training mail —
            explaining why external corpora without Enron headers experience calibration shift.
          </p>

          <div className="grid grid-cols-2 gap-5 mt-5">
            <div>
              <div className="text-xs font-semibold text-emerald-300 mb-2.5">
                Legitimate Signals
              </div>
              <div className="space-y-2">
                {datasetStats.topWords.legit.slice(0, 12).map((item) => (
                  <div key={item.word} className="text-xs">
                    <div className="flex justify-between font-mono text-[11px] mb-0.5">
                      <span className="text-[var(--ink-primary)]">{item.word}</span>
                      <span className="text-[var(--ink-tertiary)] tabular-nums">
                        {item.count.toLocaleString()}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--bg-recessed)] overflow-hidden">
                      <div
                        className="h-full bg-emerald-400/80 rounded-full"
                        style={{ width: `${(item.count / maxLegitWord) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-rose-300 mb-2.5">
                Phishing / Spam Signals
              </div>
              <div className="space-y-2">
                {datasetStats.topWords.spam.slice(0, 12).map((item) => (
                  <div key={item.word} className="text-xs">
                    <div className="flex justify-between font-mono text-[11px] mb-0.5">
                      <span className="text-[var(--ink-primary)]">{item.word}</span>
                      <span className="text-[var(--ink-tertiary)] tabular-nums">
                        {item.count.toLocaleString()}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--bg-recessed)] overflow-hidden">
                      <div
                        className="h-full bg-rose-400/80 rounded-full"
                        style={{ width: `${(item.count / maxSpamWord) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </FlashlightFrame>
      </div>

      {/* 4. Held-Out Sample Explorer -> Send to Live Scanner */}
      <FlashlightFrame className="overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-[var(--line-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-[var(--ink-primary)]">
              Held-Out Email Records by Corpus
            </h3>
            <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
              Filter Test and Unseen SpamAssassin messages and load any sample directly into the Live
              Neural Scanner.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {['All', 'Nazario', 'Nigerian_Fraud', 'CEAS_08', 'Enron', 'Ling', 'SpamAssasin'].map(
              (src) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setSelectedSource(src)}
                  className={`tactile-btn px-2.5 py-1.5 rounded-lg text-xs font-mono cursor-pointer ${
                    selectedSource === src
                      ? 'bg-sky-400 text-[#05080F] font-semibold'
                      : 'bg-[var(--bg-recessed)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] border border-[var(--line-subtle)]'
                  }`}
                >
                  {src}
                </button>
              )
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--line-subtle)]">
          {filteredSamples.map((s, idx) => (
            <div
              key={s.id}
              className={`p-5 flex flex-col justify-between gap-3 ${
                idx >= 2 ? 'md:border-t border-[var(--line-subtle)]' : ''
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    {s.label === 1 ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-rose-500/18 text-rose-300">
                        <AlertCircle className="w-3 h-3" aria-hidden="true" />
                        Phish (1)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-emerald-500/18 text-emerald-300">
                        <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                        Legit (0)
                      </span>
                    )}
                    <span className="text-xs font-mono text-sky-300">{s.source}</span>
                  </div>
                </div>
                <h4 className="font-display text-sm font-semibold text-[var(--ink-primary)]">
                  {s.title}
                </h4>
                <p className="text-xs font-mono text-[var(--ink-secondary)] mt-1.5 line-clamp-3 leading-relaxed">
                  {s.text}
                </p>
              </div>

              <div className="flex items-center justify-between gap-3 pt-3 border-t border-[var(--line-subtle)]">
                <span className="text-xs text-[var(--ink-tertiary)] truncate">{s.note}</span>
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
                  className="tactile-btn inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold bg-sky-500/15 hover:bg-sky-400 text-sky-200 hover:text-[#05080F] border border-sky-400/35 cursor-pointer shrink-0"
                >
                  <Send className="w-3 h-3" aria-hidden="true" />
                  <span>Load in Scanner</span>
                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </FlashlightFrame>
    </div>
  );
};
