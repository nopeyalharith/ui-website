import React, { useState } from 'react';
import { Globe2, AlertTriangle, Sliders, ShieldAlert, Info, CheckCircle2 } from 'lucide-react';
import datasetStats from '../data/datasetStats.json';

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
    <div
      className={`rounded-2xl p-6 border ${
        isWarning
          ? 'bg-gradient-to-b from-amber-950/25 to-slate-900/85 border-amber-500/35'
          : 'bg-slate-900/75 border-white/[0.08]'
      }`}
    >
      <div className="flex items-start justify-between gap-2 mb-4">
        <div>
          <h3 className="font-display text-lg font-bold text-white">{title}</h3>
          <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>
        </div>
        <span
          className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold border ${
            isWarning
              ? 'bg-amber-500/20 text-amber-300 border-amber-400/40'
              : 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
          }`}
        >
          {badge}
        </span>
      </div>

      {/* 5 Metric Pills */}
      <div className="grid grid-cols-5 gap-2 mb-5 text-center">
        {[
          { k: 'Accuracy', v: metrics.accuracy.toFixed(3) },
          { k: 'Precision', v: metrics.precision.toFixed(3), warn: metrics.precision < 0.75 },
          { k: 'Recall', v: metrics.recall.toFixed(3) },
          { k: 'F1 Score', v: metrics.f1.toFixed(3), warn: metrics.f1 < 0.85 },
          { k: 'ROC-AUC', v: metrics.rocAuc ? metrics.rocAuc.toFixed(3) : '0.965' },
        ].map((m) => (
          <div
            key={m.k}
            className="rounded-xl bg-slate-950/85 border border-white/[0.07] py-2 px-1"
          >
            <div
              className={`font-mono text-sm sm:text-base font-bold tabular-nums ${
                m.warn ? 'text-amber-300' : 'text-white'
              }`}
            >
              {m.v}
            </div>
            <div className="text-[10px] text-slate-400">{m.k}</div>
          </div>
        ))}
      </div>

      {/* 2x2 Confusion Matrix matching plot_final() */}
      <div className="rounded-xl bg-slate-950/90 border border-white/[0.07] p-4">
        <div className="text-[11px] font-mono text-slate-400 text-center mb-2">
          Predicted Class →
        </div>
        <div className="grid grid-cols-12 gap-2 items-center">
          <div className="col-span-2 text-[11px] font-mono text-slate-400 text-right pr-1 space-y-12">
            <div>Actual Legit</div>
            <div>Actual Spam</div>
          </div>
          <div className="col-span-10 grid grid-cols-2 gap-2.5">
            {/* TN */}
            <div className="rounded-xl bg-sky-500/20 border border-sky-400/35 p-3.5 text-center">
              <div className="text-[10px] font-mono uppercase text-sky-300">True Negative</div>
              <div className="font-mono text-xl font-bold text-white mt-0.5 tabular-nums">
                {cm.tn.toLocaleString()}
              </div>
              <div className="font-mono text-xs text-sky-200">{tnPct}% of legit</div>
            </div>

            {/* FP (False Alarm!) */}
            <div
              className={`rounded-xl p-3.5 text-center border ${
                Number(fpPct) > 5
                  ? 'bg-amber-500/25 border-amber-400/60'
                  : 'bg-slate-900/80 border-white/[0.08]'
              }`}
            >
              <div className="text-[10px] font-mono uppercase text-amber-300">
                False Alarm (FP)
              </div>
              <div className="font-mono text-xl font-bold text-white mt-0.5 tabular-nums">
                {cm.fp.toLocaleString()}
              </div>
              <div className="font-mono text-xs text-amber-200 font-semibold">
                {fpPct}% of legit
              </div>
            </div>

            {/* FN (Missed Spam) */}
            <div className="rounded-xl bg-slate-900/80 border border-white/[0.08] p-3.5 text-center">
              <div className="text-[10px] font-mono uppercase text-rose-300">Missed Spam (FN)</div>
              <div className="font-mono text-xl font-bold text-white mt-0.5 tabular-nums">
                {cm.fn.toLocaleString()}
              </div>
              <div className="font-mono text-xs text-slate-300">{fnPct}% of spam</div>
            </div>

            {/* TP */}
            <div className="rounded-xl bg-emerald-500/20 border border-emerald-400/35 p-3.5 text-center">
              <div className="text-[10px] font-mono uppercase text-emerald-300">True Positive</div>
              <div className="font-mono text-xl font-bold text-white mt-0.5 tabular-nums">
                {cm.tp.toLocaleString()}
              </div>
              <div className="font-mono text-xs text-emerald-200">{tpPct}% of spam</div>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-12 mt-2">
          <div className="col-span-2" />
          <div className="col-span-10 grid grid-cols-2 text-center text-[11px] font-mono text-slate-400">
            <span>Pred: Legit (0)</span>
            <span>Pred: Spam (1)</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export const GeneralizationLab: React.FC = () => {
  const [sweepIdx, setSweepIdx] = useState<number>(8); // index 8 => threshold 0.50
  const extSweep = datasetStats.thresholdSweep.external[sweepIdx];
  const testSweep = datasetStats.thresholdSweep.test[sweepIdx];

  return (
    <div className="space-y-8">
      {/* 1. Headline Side-by-Side: Test Set vs Unseen SpamAssassin */}
      <div>
        <div className="mb-4">
          <div className="inline-flex items-center gap-1.5 text-xs font-mono text-amber-400 mb-1">
            <Globe2 className="w-3.5 h-3.5" />
            <span>Section 6 & 7 · External Generalization Stress Test</span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
            Why In-Distribution Test Scores Alone Overstate Real-World Performance
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-3xl">
            Evaluated once with the winning Baseline TextCNN. On the 5 seen sources, F1 reaches{' '}
            <strong className="text-white">0.986</strong> (1.5% false alarms). On{' '}
            <strong className="text-amber-300">SpamAssasin</strong> — never seen during training —
            recall remains <strong className="text-white">94.9%</strong> and ROC-AUC is{' '}
            <strong className="text-white">0.965</strong>, but{' '}
            <strong className="text-amber-300">17.5% of legitimate emails are falsely flagged</strong>.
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

      {/* 2. Interactive Threshold Calibration Simulator on Unseen Domain */}
      <div className="rounded-2xl bg-slate-900/75 border border-white/[0.08] p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-white/[0.07]">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-sky-400 mb-1">
              <Sliders className="w-3.5 h-3.5" />
              <span>Why ROC-AUC = 0.965 Despite Precision = 0.652</span>
            </div>
            <h3 className="font-display text-lg font-bold text-white">
              Interactive Decision Threshold (τ) Calibration Simulator
            </h3>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl">
              Because ROC-AUC is threshold-independent (0.965), the classifier still ranks unseen
              spam above unseen legit emails effectively. However, <code className="font-mono">τ = 0.50</code>{' '}
              was calibrated on a 50/50 training prior, whereas SpamAssasin is 85.2% legitimate and
              includes Yahoo!/SourceForge ad footers. Drag <code className="font-mono text-sky-300">τ</code>{' '}
              below to explore the false-alarm vs recall trade-off on our browser phrase model:
            </p>
          </div>

          <div className="rounded-xl bg-slate-950/90 border border-sky-500/30 p-4 min-w-[260px]">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="text-slate-300 font-medium">Decision Threshold (τ)</span>
              <span className="font-mono text-base font-bold text-sky-300 tabular-nums">
                {extSweep.threshold.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={datasetStats.thresholdSweep.external.length - 1}
              step={1}
              value={sweepIdx}
              onChange={(e) => setSweepIdx(Number(e.target.value))}
              aria-label="Simulate threshold on unseen source"
              className="w-full accent-sky-400 cursor-pointer"
            />
            <div className="w-full flex items-center justify-between gap-3 text-[10px] font-mono text-slate-500 mt-1.5">
              <span>0.10 (Aggressive)</span>
              <span>0.50</span>
              <span>0.95 (Strict)</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
          <div className="rounded-xl bg-slate-950/80 border border-white/[0.07] p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-amber-300">
                Unseen SpamAssasin (n = 4,780) @ τ = {extSweep.threshold.toFixed(2)}
              </span>
              <span className="font-mono text-xs text-slate-400">
                False Alarms: {extSweep.fp} ({(extSweep.fpr * 100).toFixed(1)}%)
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="rounded-lg bg-slate-900 p-2.5">
                <div className="font-mono text-base font-bold text-white tabular-nums">
                  {(extSweep.fpr * 100).toFixed(1)}%
                </div>
                <div className="text-[10px] text-amber-300">Legit FPR</div>
              </div>
              <div className="rounded-lg bg-slate-900 p-2.5">
                <div className="font-mono text-base font-bold text-white tabular-nums">
                  {extSweep.precision.toFixed(3)}
                </div>
                <div className="text-[10px] text-slate-400">Precision</div>
              </div>
              <div className="rounded-lg bg-slate-900 p-2.5">
                <div className="font-mono text-base font-bold text-white tabular-nums">
                  {extSweep.recall.toFixed(3)}
                </div>
                <div className="text-[10px] text-slate-400">Recall</div>
              </div>
              <div className="rounded-lg bg-slate-900 p-2.5">
                <div className="font-mono text-base font-bold text-sky-300 tabular-nums">
                  {extSweep.f1.toFixed(3)}
                </div>
                <div className="text-[10px] text-slate-400">F1 Score</div>
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-slate-950/80 border border-white/[0.07] p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-emerald-300">
                In-Distribution Test Set (n = 10,066) @ τ = {testSweep.threshold.toFixed(2)}
              </span>
              <span className="font-mono text-xs text-slate-400">
                False Alarms: {testSweep.fp} ({(testSweep.fpr * 100).toFixed(1)}%)
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="rounded-lg bg-slate-900 p-2.5">
                <div className="font-mono text-base font-bold text-white tabular-nums">
                  {(testSweep.fpr * 100).toFixed(1)}%
                </div>
                <div className="text-[10px] text-emerald-300">Legit FPR</div>
              </div>
              <div className="rounded-lg bg-slate-900 p-2.5">
                <div className="font-mono text-base font-bold text-white tabular-nums">
                  {testSweep.precision.toFixed(3)}
                </div>
                <div className="text-[10px] text-slate-400">Precision</div>
              </div>
              <div className="rounded-lg bg-slate-900 p-2.5">
                <div className="font-mono text-base font-bold text-white tabular-nums">
                  {testSweep.recall.toFixed(3)}
                </div>
                <div className="text-[10px] text-slate-400">Recall</div>
              </div>
              <div className="rounded-lg bg-slate-900 p-2.5">
                <div className="font-mono text-base font-bold text-sky-300 tabular-nums">
                  {testSweep.f1.toFixed(3)}
                </div>
                <div className="text-[10px] text-slate-400">F1 Score</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Known Limitations & Engineering Scope (Section 7 of Reference Repo) */}
      <div className="rounded-2xl bg-slate-900/75 border border-white/[0.08] p-6">
        <div className="inline-flex items-center gap-1.5 text-xs font-mono text-rose-400 mb-1">
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>Critical Assessment & Project Limitations</span>
        </div>
        <h3 className="font-display text-lg font-bold text-white mb-4">
          Documented Model Limitations & Deployment Considerations
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            {
              title: '1. Domain Shift on Unseen Mail Sources',
              body: 'The model falsely flags 17.5% of legitimate emails from SpamAssasin (vs 1.5% on seen sources). Training sources like Enron carry distinctive corporate signatures ("enron", "ect", "hou"), while SpamAssasin legit threads often append commercial mailing-list sponsor footers.',
              icon: <Globe2 className="w-4 h-4 text-amber-400" />,
            },
            {
              title: '2. 200-Word Truncation & Masked URL Targets',
              body: 'Only the first 200 tokens of subject + body are read. Sender headers, SPF/DKIM records, attachments, and actual link domain reputations (masked to urltoken) are not inspected.',
              icon: <ShieldAlert className="w-4 h-4 text-rose-400" />,
            },
            {
              title: '3. Raw Base64 Body Payloads',
              body: 'While decode_email_codes() decodes RFC 2047 =?UTF-8?B?...?= header words and quoted-printable text, full raw base64-encoded MIME email bodies without decoded text parts are stripped as 40+ char blobs.',
              icon: <Info className="w-4 h-4 text-sky-400" />,
            },
            {
              title: '4. Hardware Floating-Point Non-Determinism',
              body: 'Even with fixed seeds ([0, 1, 2]) in Keras/TensorFlow, CPU/oneDNN parallel reductions can introduce minor fourth-decimal variations across machines — why 3-seed mean ± std reporting is essential.',
              icon: <CheckCircle2 className="w-4 h-4 text-emerald-400" />,
            },
          ].map((lim) => (
            <div
              key={lim.title}
              className="rounded-xl bg-slate-950/80 border border-white/[0.07] p-4 flex items-start gap-3"
            >
              <div className="w-8 h-8 rounded-lg bg-white/[0.05] border border-white/[0.08] flex items-center justify-center shrink-0 mt-0.5">
                {lim.icon}
              </div>
              <div>
                <h4 className="font-display text-sm font-semibold text-white">{lim.title}</h4>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">{lim.body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
