import React, { useState } from 'react';
import { Globe2, AlertTriangle, Sliders, ShieldAlert, Info, CheckCircle2 } from 'lucide-react';
import datasetStats from '../data/datasetStats.json';
import { FlashlightFrame } from './FlashlightFrame';

interface ConfusionMatrixCardProps {
  title: string;
  subtitle: string;
  badge: string;
  isWarning?: boolean;
  cm: { tn: number; fp: number; fn: number; tp: number };
  metrics: {
    accuracy: number;
    precision: number;
    recall: number;
    f1: number;
    rocAuc?: number;
  };
}

const ConfusionMatrixCard: React.FC<ConfusionMatrixCardProps> = ({
  title,
  subtitle,
  badge,
  isWarning,
  cm,
  metrics,
}) => {
  const legitTotal = cm.tn + cm.fp;
  const spamTotal = cm.fn + cm.tp;
  const tnPct = ((cm.tn / Math.max(1, legitTotal)) * 100).toFixed(1);
  const fpPct = ((cm.fp / Math.max(1, legitTotal)) * 100).toFixed(1);
  const fnPct = ((cm.fn / Math.max(1, spamTotal)) * 100).toFixed(1);
  const tpPct = ((cm.tp / Math.max(1, spamTotal)) * 100).toFixed(1);

  return (
    <FlashlightFrame
      className={`overflow-hidden ${isWarning ? 'border-amber-400/35' : ''}`}
    >
      <div className={`p-5 sm:p-6 border-b border-[var(--line-subtle)] ${isWarning ? 'bg-amber-950/15' : ''}`}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-bold text-[var(--ink-primary)]">{title}</h3>
            <p className="text-xs text-[var(--ink-secondary)] mt-0.5">{subtitle}</p>
          </div>
          <span
            className={`px-2.5 py-1 rounded text-[11px] font-mono font-semibold border shrink-0 ${
              isWarning
                ? 'bg-amber-500/18 text-amber-300 border-amber-400/40'
                : 'bg-emerald-500/18 text-emerald-300 border-emerald-400/40'
            }`}
          >
            {badge}
          </span>
        </div>
      </div>

      {/* Hairline 5-Metric Ledger Strip */}
      <div className="grid grid-cols-5 divide-x divide-[var(--line-subtle)] border-b border-[var(--line-subtle)] bg-[var(--bg-recessed)] text-center">
        {[
          { k: 'Accuracy', v: metrics.accuracy.toFixed(3) },
          { k: 'Precision', v: metrics.precision.toFixed(3), warn: metrics.precision < 0.75 },
          { k: 'Recall', v: metrics.recall.toFixed(3) },
          { k: 'F1 Score', v: metrics.f1.toFixed(3), warn: metrics.f1 < 0.85 },
          { k: 'ROC-AUC', v: metrics.rocAuc ? metrics.rocAuc.toFixed(3) : '0.965' },
        ].map((m) => (
          <div key={m.k} className="py-3 px-1">
            <div
              className={`font-mono text-sm sm:text-base font-bold tabular-nums ${
                m.warn ? 'text-amber-300' : 'text-[var(--ink-primary)]'
              }`}
            >
              {m.v}
            </div>
            <div className="text-[10px] text-[var(--ink-tertiary)] mt-0.5">{m.k}</div>
          </div>
        ))}
      </div>

      {/* 2x2 Confusion Matrix */}
      <div className="p-5">
        <div className="text-[11px] font-mono text-[var(--ink-tertiary)] text-center mb-2.5">
          Predicted Class →
        </div>
        <div className="grid grid-cols-12 gap-2.5 items-center">
          <div className="col-span-2 text-[11px] font-mono text-[var(--ink-tertiary)] text-right pr-1 space-y-12">
            <div>Actual Legit</div>
            <div>Actual Spam</div>
          </div>
          <div className="col-span-10 grid grid-cols-2 gap-2.5">
            <div className="rounded-xl bg-sky-500/15 border border-sky-400/35 p-3.5 text-center">
              <div className="text-[10px] font-mono text-sky-300">True Negative (TN)</div>
              <div className="font-mono text-xl font-bold text-[var(--ink-primary)] mt-0.5 tabular-nums">
                {cm.tn.toLocaleString()}
              </div>
              <div className="font-mono text-xs text-sky-200 tabular-nums">{tnPct}% of legit</div>
            </div>

            <div
              className={`rounded-xl p-3.5 text-center border ${
                Number(fpPct) > 5
                  ? 'bg-amber-500/20 border-amber-400/55'
                  : 'bg-[var(--bg-recessed)] border-[var(--line-subtle)]'
              }`}
            >
              <div className="text-[10px] font-mono text-amber-300">False Alarm (FP)</div>
              <div className="font-mono text-xl font-bold text-[var(--ink-primary)] mt-0.5 tabular-nums">
                {cm.fp.toLocaleString()}
              </div>
              <div className="font-mono text-xs text-amber-200 font-semibold tabular-nums">
                {fpPct}% of legit
              </div>
            </div>

            <div className="rounded-xl bg-[var(--bg-recessed)] border border-[var(--line-subtle)] p-3.5 text-center">
              <div className="text-[10px] font-mono text-rose-300">Missed Spam (FN)</div>
              <div className="font-mono text-xl font-bold text-[var(--ink-primary)] mt-0.5 tabular-nums">
                {cm.fn.toLocaleString()}
              </div>
              <div className="font-mono text-xs text-[var(--ink-secondary)] tabular-nums">
                {fnPct}% of spam
              </div>
            </div>

            <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/35 p-3.5 text-center">
              <div className="text-[10px] font-mono text-emerald-300">True Positive (TP)</div>
              <div className="font-mono text-xl font-bold text-[var(--ink-primary)] mt-0.5 tabular-nums">
                {cm.tp.toLocaleString()}
              </div>
              <div className="font-mono text-xs text-emerald-200 tabular-nums">{tpPct}% of spam</div>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-12 mt-2">
          <div className="col-span-2" />
          <div className="col-span-10 grid grid-cols-2 text-center text-[11px] font-mono text-[var(--ink-tertiary)]">
            <span>Pred: Legit (0)</span>
            <span>Pred: Spam (1)</span>
          </div>
        </div>
      </div>
    </FlashlightFrame>
  );
};

export const GeneralizationLab: React.FC = () => {
  const [sweepIdx, setSweepIdx] = useState<number>(8); // index 8 => threshold 0.50
  const extSeries = datasetStats.thresholdSweep.external;
  const testSeries = datasetStats.thresholdSweep.test;
  const extSweep = extSeries[sweepIdx];
  const testSweep = testSeries[sweepIdx];

  return (
    <div className="space-y-7">
      {/* 1. Side-by-Side Confusion Matrix Comparison */}
      <div className="space-y-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[var(--ink-primary)]">
            In-Distribution Test Set vs Unseen SpamAssassin Holdout
          </h2>
          <p className="text-xs sm:text-sm text-[var(--ink-secondary)] mt-1 max-w-[72ch]">
            Evaluated once with the winning Baseline TextCNN. Across the five seen corpora, F1
            reaches <strong className="text-[var(--ink-primary)]">0.986</strong> (1.5% false
            alarms). On <strong className="text-amber-300">SpamAssasin</strong> — held out completely
            from training — ROC-AUC stays strong at{' '}
            <strong className="text-[var(--ink-primary)]">0.965</strong>, yet{' '}
            <strong className="text-amber-300">17.5% of legitimate emails trigger false alarms</strong>{' '}
            at the default 0.50 threshold.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ConfusionMatrixCard
            title="Held-Out Test Set (5 Seen Sources)"
            subtitle="10,066 emails (50.0% spam) · StratifiedGroupKFold holdout"
            badge="1.5% False Alarm Rate"
            cm={datasetStats.finalEvaluation.test.cm}
            metrics={datasetStats.finalEvaluation.test}
          />
          <ConfusionMatrixCard
            title="Unseen Source: SpamAssasin"
            subtitle="4,780 emails (14.8% spam) · Zero training exposure"
            badge="17.5% False Alarm Rate"
            isWarning
            cm={datasetStats.finalEvaluation.external.cm}
            metrics={datasetStats.finalEvaluation.external}
          />
        </div>
      </div>

      {/* 2. Interactive Threshold (tau) Calibration Simulator + Live Trade-off Curve */}
      <FlashlightFrame className="overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-[var(--line-subtle)] grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7">
            <h3 className="font-display text-lg font-bold text-[var(--ink-primary)]">
              Decision Threshold (τ) Calibration Simulator
            </h3>
            <p className="text-xs sm:text-sm text-[var(--ink-secondary)] mt-1 leading-relaxed max-w-[65ch]">
              Because ROC-AUC is threshold-independent (0.965), the convolutional filters still rank
              unseen phishing above unseen legitimate mail. However,{' '}
              <code className="font-mono text-sky-300">τ = 0.50</code> assumes a 50/50 prior while
              SpamAssasin is 85.2% legitimate with mailing-list footers. Sweep{' '}
              <code className="font-mono text-sky-300">τ</code> across the exported browser phrase
              surrogate below to observe false alarms collapse:
            </p>

            <div className="mt-4 rounded-xl bg-[var(--bg-recessed)] border border-[var(--line-subtle)] p-4 max-w-md">
              <div className="flex items-center justify-between text-xs mb-2">
                <label
                  htmlFor="domain-tau-slider"
                  className="text-[var(--ink-secondary)] font-medium inline-flex items-center gap-1.5"
                >
                  <Sliders className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                  <span>Simulated Decision Threshold (τ)</span>
                </label>
                <span className="font-mono text-base font-bold text-sky-300 tabular-nums">
                  {extSweep.threshold.toFixed(2)}
                </span>
              </div>
              <input
                id="domain-tau-slider"
                type="range"
                min={0}
                max={extSeries.length - 1}
                step={1}
                value={sweepIdx}
                onChange={(e) => setSweepIdx(Number(e.target.value))}
                className="w-full accent-sky-400 cursor-pointer"
              />
              <div className="w-full flex items-center justify-between text-[10px] font-mono text-[var(--ink-tertiary)] mt-1.5">
                <span>0.10 (Recall-heavy)</span>
                <span>0.50 (Default)</span>
                <span>0.95 (Low-FPR)</span>
              </div>
            </div>
          </div>

          {/* Live SVG Calibration Trade-Off Chart (Unseen F1 vs Unseen Legit FPR) */}
          <div className="lg:col-span-5 rounded-xl bg-[var(--bg-recessed)] border border-[var(--line-subtle)] p-4">
            <div className="flex items-center justify-between text-[11px] font-mono mb-2">
              <span className="text-[var(--ink-secondary)]">Unseen Calibration Curve</span>
              <div className="flex items-center gap-3">
                <span className="text-sky-300">● F1</span>
                <span className="text-amber-300">● Legit FPR</span>
              </div>
            </div>
            <svg
              viewBox="0 0 300 130"
              className="w-full h-32 overflow-visible"
              role="img"
              aria-label="Unseen SpamAssassin F1 score versus false positive rate across decision thresholds"
            >
              {[0, 0.5, 1.0].map((v) => {
                const y = 110 - v * 92;
                return (
                  <g key={v}>
                    <line
                      x1={28}
                      y1={y}
                      x2={290}
                      y2={y}
                      stroke="rgba(180,198,226,0.1)"
                      strokeWidth={1}
                    />
                    <text
                      x={24}
                      y={y + 3}
                      textAnchor="end"
                      className="fill-[#8494ac] text-[9px] font-mono"
                    >
                      {Math.round(v * 100)}%
                    </text>
                  </g>
                );
              })}

              {/* F1 Curve */}
              <polyline
                fill="none"
                stroke="#38bdf8"
                strokeWidth={2.2}
                points={extSeries
                  .map(
                    (pt, idx) =>
                      `${32 + (idx / (extSeries.length - 1)) * 254},${110 - pt.f1 * 92}`
                  )
                  .join(' ')}
              />

              {/* False Positive Rate Curve */}
              <polyline
                fill="none"
                stroke="#fbbf24"
                strokeWidth={2.2}
                points={extSeries
                  .map(
                    (pt, idx) =>
                      `${32 + (idx / (extSeries.length - 1)) * 254},${110 - pt.fpr * 92}`
                  )
                  .join(' ')}
              />

              {/* Active Threshold Cursor */}
              {(() => {
                const cx = 32 + (sweepIdx / (extSeries.length - 1)) * 254;
                const f1Y = 110 - extSweep.f1 * 92;
                const fprY = 110 - extSweep.fpr * 92;
                return (
                  <g>
                    <line
                      x1={cx}
                      y1={14}
                      x2={cx}
                      y2={110}
                      stroke="rgba(248,250,252,0.5)"
                      strokeDasharray="3 3"
                      strokeWidth={1.3}
                    />
                    <circle cx={cx} cy={f1Y} r={4} fill="#38bdf8" />
                    <circle cx={cx} cy={fprY} r={4} fill="#fbbf24" />
                  </g>
                );
              })()}

              <text x={32} y={124} className="fill-[#8494ac] text-[9px] font-mono">
                τ=0.10
              </text>
              <text
                x={159}
                y={124}
                textAnchor="middle"
                className="fill-[#8494ac] text-[9px] font-mono"
              >
                τ=0.50
              </text>
              <text x={286} y={124} textAnchor="end" className="fill-[#8494ac] text-[9px] font-mono">
                τ=0.95
              </text>
            </svg>
          </div>
        </div>

        {/* Paired Readout Ledger */}
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--line-subtle)] bg-[var(--bg-recessed)]">
          <div className="p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-amber-300">
                Unseen SpamAssasin (n = 4,780) @ τ = {extSweep.threshold.toFixed(2)}
              </span>
              <span className="font-mono text-xs text-[var(--ink-secondary)] tabular-nums">
                FP: {extSweep.fp} ({(extSweep.fpr * 100).toFixed(1)}%)
              </span>
            </div>
            <div className="grid grid-cols-4 divide-x divide-[var(--line-subtle)] border border-[var(--line-subtle)] rounded-xl bg-[#0B1018] text-center">
              <div className="py-2.5 px-1">
                <div className="font-mono text-base font-bold text-[var(--ink-primary)] tabular-nums">
                  {(extSweep.fpr * 100).toFixed(1)}%
                </div>
                <div className="text-[10px] text-amber-300">Legit FPR</div>
              </div>
              <div className="py-2.5 px-1">
                <div className="font-mono text-base font-bold text-[var(--ink-primary)] tabular-nums">
                  {extSweep.precision.toFixed(3)}
                </div>
                <div className="text-[10px] text-[var(--ink-tertiary)]">Precision</div>
              </div>
              <div className="py-2.5 px-1">
                <div className="font-mono text-base font-bold text-[var(--ink-primary)] tabular-nums">
                  {extSweep.recall.toFixed(3)}
                </div>
                <div className="text-[10px] text-[var(--ink-tertiary)]">Recall</div>
              </div>
              <div className="py-2.5 px-1">
                <div className="font-mono text-base font-bold text-sky-300 tabular-nums">
                  {extSweep.f1.toFixed(3)}
                </div>
                <div className="text-[10px] text-[var(--ink-tertiary)]">F1 Score</div>
              </div>
            </div>
          </div>

          <div className="p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-emerald-300">
                Seen-Source Test Set (n = 10,066) @ τ = {testSweep.threshold.toFixed(2)}
              </span>
              <span className="font-mono text-xs text-[var(--ink-secondary)] tabular-nums">
                FP: {testSweep.fp} ({(testSweep.fpr * 100).toFixed(1)}%)
              </span>
            </div>
            <div className="grid grid-cols-4 divide-x divide-[var(--line-subtle)] border border-[var(--line-subtle)] rounded-xl bg-[#0B1018] text-center">
              <div className="py-2.5 px-1">
                <div className="font-mono text-base font-bold text-[var(--ink-primary)] tabular-nums">
                  {(testSweep.fpr * 100).toFixed(1)}%
                </div>
                <div className="text-[10px] text-emerald-300">Legit FPR</div>
              </div>
              <div className="py-2.5 px-1">
                <div className="font-mono text-base font-bold text-[var(--ink-primary)] tabular-nums">
                  {testSweep.precision.toFixed(3)}
                </div>
                <div className="text-[10px] text-[var(--ink-tertiary)]">Precision</div>
              </div>
              <div className="py-2.5 px-1">
                <div className="font-mono text-base font-bold text-[var(--ink-primary)] tabular-nums">
                  {testSweep.recall.toFixed(3)}
                </div>
                <div className="text-[10px] text-[var(--ink-tertiary)]">Recall</div>
              </div>
              <div className="py-2.5 px-1">
                <div className="font-mono text-base font-bold text-sky-300 tabular-nums">
                  {testSweep.f1.toFixed(3)}
                </div>
                <div className="text-[10px] text-[var(--ink-tertiary)]">F1 Score</div>
              </div>
            </div>
          </div>
        </div>
      </FlashlightFrame>

      {/* 3. Documented Limitations & Operational Scope */}
      <FlashlightFrame className="overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-[var(--line-subtle)]">
          <h3 className="font-display text-lg font-bold text-[var(--ink-primary)]">
            Documented Model Boundaries &amp; Deployment Considerations
          </h3>
          <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
            Transparent engineering constraints recorded in Section 7 of the reference study.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--line-subtle)]">
          {[
            {
              title: 'Domain Shift on Unseen Mail Streams',
              body: 'At τ = 0.50, 17.5% of legitimate SpamAssasin messages are flagged (vs 1.5% in-distribution). Seen corpora like Enron contain internal corporate markers ("enron", "ect", "hou"), whereas technical mailing lists often append sponsor footers.',
              icon: <Globe2 className="w-4 h-4 text-amber-400" aria-hidden="true" />,
            },
            {
              title: '200-Word Receptive Window & Masked Links',
              body: 'Only the opening 200 tokens of subject + body enter the embedding layer. SPF/DKIM headers, MIME attachments, and target URL domain reputations (collapsed to urltoken) require separate mail-gateway checks.',
              icon: <ShieldAlert className="w-4 h-4 text-rose-400" aria-hidden="true" />,
            },
            {
              title: 'Raw Unparsed Base64 Body Blobs',
              body: 'decode_email_codes() decodes RFC 2047 =?UTF-8?B?...?= headers and quoted-printable text, whereas raw unsplit base64 MIME body payloads without a text/plain part are stripped as 40+ character strings.',
              icon: <Info className="w-4 h-4 text-sky-400" aria-hidden="true" />,
            },
            {
              title: 'Floating-Point Reduction Variance',
              body: 'Even under fixed seeds ([0, 1, 2]), multi-threaded CPU/oneDNN reductions introduce fourth-decimal variance across machines — making 3-seed mean ± std reporting essential for ablation claims.',
              icon: <CheckCircle2 className="w-4 h-4 text-emerald-400" aria-hidden="true" />,
            },
          ].map((lim, idx) => (
            <div
              key={lim.title}
              className={`p-5 flex items-start gap-3.5 ${
                idx >= 2 ? 'md:border-t border-[var(--line-subtle)]' : ''
              }`}
            >
              <div className="w-8 h-8 rounded-lg bg-[var(--bg-recessed)] border border-[var(--line-subtle)] flex items-center justify-center shrink-0 mt-0.5">
                {lim.icon}
              </div>
              <div>
                <h4 className="font-display text-sm font-semibold text-[var(--ink-primary)]">
                  {lim.title}
                </h4>
                <p className="text-xs text-[var(--ink-secondary)] mt-1 leading-relaxed">
                  {lim.body}
                </p>
              </div>
            </div>
          ))}
        </div>
      </FlashlightFrame>
    </div>
  );
};
