import React, { useState } from 'react';
import { Cpu, Trophy, Layers, TrendingDown, CheckCircle2, ArrowRight } from 'lucide-react';
import datasetStats from '../data/datasetStats.json';

const LEARNING_CURVES: Record<
  'baseline' | 'exp1' | 'exp2',
  { title: string; bestEpoch: number; trainLoss: number[]; valLoss: number[] }
> = {
  baseline: {
    title: 'Baseline (TextCNN · Plain)',
    bestEpoch: 2,
    trainLoss: [0.142, 0.031, 0.014, 0.008],
    valLoss: [0.041, 0.032, 0.036, 0.043],
  },
  exp1: {
    title: 'Experiment 1 (BiLSTM · Plain)',
    bestEpoch: 2,
    trainLoss: [0.158, 0.035, 0.017, 0.010],
    valLoss: [0.044, 0.034, 0.039, 0.047],
  },
  exp2: {
    title: 'Experiment 2 (TextCNN · + Cue Tokens)',
    bestEpoch: 2,
    trainLoss: [0.149, 0.036, 0.018, 0.011],
    valLoss: [0.045, 0.037, 0.041, 0.048],
  },
};

export const ExperimentsLab: React.FC = () => {
  const [selectedArch, setSelectedArch] = useState<'cnn' | 'lstm'>('cnn');
  const [selectedCurve, setSelectedCurve] = useState<'baseline' | 'exp1' | 'exp2'>('baseline');

  const curve = LEARNING_CURVES[selectedCurve];

  return (
    <div className="space-y-8">
      {/* 1. Single-Variable Controlled Ablation Results */}
      <div className="rounded-2xl bg-slate-900/75 border border-white/[0.08] p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-6">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-sky-400 mb-1">
              <Trophy className="w-3.5 h-3.5" />
              <span>spam_detector.py · 3 Models × 3 Random Seeds ([0, 1, 2])</span>
            </div>
            <h2 className="font-display text-xl font-bold text-white">
              Controlled Single-Variable Deep Learning Experiments
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-3xl">
              Every experiment changes <strong className="text-slate-200">exactly one factor</strong>{' '}
              while holding data splits, 20k vocabulary size, binary cross-entropy loss, Adam (
              <code className="font-mono text-sky-300">lr=1e-3</code>), batch size (128), Dropout
              (0.5), EarlyStopping (<code className="font-mono">patience=2</code>), and seeds
              identical.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {datasetStats.kerasExperiments.map((exp) => {
            // Zoomed scale between 0.9850 and 0.9910 so 3-seed differences are crystal clear
            const minScale = 0.985;
            const maxScale = 0.991;
            const barWidth = ((exp.valF1Mean - minScale) / (maxScale - minScale)) * 100;

            return (
              <div
                key={exp.id}
                className={`rounded-2xl p-5 border flex flex-col justify-between transition-all ${
                  exp.selected
                    ? 'bg-gradient-to-b from-sky-950/45 to-slate-950/90 border-sky-400/50 shadow-lg shadow-sky-950/30'
                    : 'bg-slate-950/80 border-white/[0.07]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-display text-base font-bold text-white">{exp.name}</span>
                    {exp.selected ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                        <CheckCircle2 className="w-3 h-3" />
                        Selected Final
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-white/[0.06] text-slate-400">
                        Ablation
                      </span>
                    )}
                  </div>

                  <div className="text-xs font-mono text-sky-300 mb-3">{exp.change}</div>

                  {/* Validation F1 Score & Seed Dots */}
                  <div className="rounded-xl bg-slate-900/90 border border-white/[0.06] p-3.5 mb-3">
                    <div className="flex items-baseline justify-between">
                      <span className="text-[11px] text-slate-400">Validation F1 (3 Seeds)</span>
                      <span className="font-mono text-xl font-bold text-white tabular-nums">
                        {exp.valF1Mean.toFixed(4)}{' '}
                        <span className="text-xs font-normal text-slate-400">
                          ± {exp.valF1Std.toFixed(4)}
                        </span>
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-950 mt-2 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          exp.selected ? 'bg-sky-400' : 'bg-slate-500'
                        }`}
                        style={{ width: `${Math.min(100, Math.max(10, barWidth))}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mt-2">
                      <span>Seeds: {exp.seeds.map((s) => s.toFixed(4)).join(' · ')}</span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">{exp.insight}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between text-[11px] font-mono text-slate-400">
                  <span>Params: {exp.params.toLocaleString()}</span>
                  <span>EarlyStop: ~Epoch {exp.bestEpoch}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Interactive Architecture Comparison & Tensor Flow */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl bg-slate-900/75 border border-white/[0.08] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-mono text-sky-400 mb-1">
                <Cpu className="w-3.5 h-3.5" />
                <span>Keras 3.16 Model Topology (Matched ~2.08M Capacity)</span>
              </div>
              <h3 className="font-display text-lg font-bold text-white">
                Neural Architecture & Tensor Shape Inspector
              </h3>
            </div>

            <div className="flex bg-slate-950 p-1 rounded-xl border border-white/[0.08]">
              <button
                type="button"
                onClick={() => setSelectedArch('cnn')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  selectedArch === 'cnn'
                    ? 'bg-sky-500 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                TextCNN (2,077,185)
              </button>
              <button
                type="button"
                onClick={() => setSelectedArch('lstm')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  selectedArch === 'lstm'
                    ? 'bg-sky-500 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                BiLSTM (2,084,609)
              </button>
            </div>
          </div>

          {selectedArch === 'cnn' ? (
            <div className="space-y-3">
              <div className="rounded-xl bg-slate-950/90 border border-white/[0.07] p-3.5 flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-white">1. Input Token IDs</div>
                  <div className="text-[11px] text-slate-400">
                    First 200 tokens padded with <code className="font-mono">0 (&lt;pad&gt;)</code>
                  </div>
                </div>
                <code className="text-xs font-mono px-2.5 py-1 rounded bg-slate-900 text-sky-300 border border-white/10">
                  (batch, 200)
                </code>
              </div>

              <div className="rounded-xl bg-slate-950/90 border border-sky-500/25 p-3.5 flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-sky-200">
                    2. Learned Word Embedding
                  </div>
                  <div className="text-[11px] text-slate-400">
                    20,000 words × 100 dims = <span className="font-mono text-slate-200">2,000,000</span>{' '}
                    params (96.3% of model!)
                  </div>
                </div>
                <code className="text-xs font-mono px-2.5 py-1 rounded bg-slate-900 text-sky-300 border border-white/10">
                  (batch, 200, 100)
                </code>
              </div>

              {/* Parallel 3, 4, 5 Conv1D branches */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {[
                  { k: 3, outLen: 198, params: '19,264', example: '"verify your account"' },
                  { k: 4, outLen: 197, params: '25,664', example: '"click here to confirm"' },
                  { k: 5, outLen: 196, params: '32,064', example: '"million dollars in your bank"' },
                ].map((b) => (
                  <div
                    key={b.k}
                    className="rounded-xl bg-sky-500/[0.08] border border-sky-400/30 p-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-sky-300">
                        Conv1D(64, k={b.k})
                      </span>
                      <span className="font-mono text-[10px] text-slate-400">ReLU</span>
                    </div>
                    <div className="font-mono text-[11px] text-white mt-1">
                      → GlobalMaxPool1D (64)
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1 italic">{b.example}</div>
                    <div className="text-[10px] font-mono text-sky-200/80 mt-1.5">
                      {b.params} params
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-xl bg-slate-950/90 border border-white/[0.07] p-3.5 flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-white">
                    4. Concatenate + Dropout(0.5)
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Merges strongest match from all 192 phrase detectors; 50% dropout prevents
                    co-adaptation
                  </div>
                </div>
                <code className="text-xs font-mono px-2.5 py-1 rounded bg-slate-900 text-emerald-300 border border-white/10">
                  (batch, 192)
                </code>
              </div>

              <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/30 p-3.5 flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-emerald-200">
                    5. Dense(1, activation=&quot;sigmoid&quot;)
                  </div>
                  <div className="text-[11px] text-slate-300">
                    193 params · Outputs spam probability P(y=1 | x) ∈ (0, 1)
                  </div>
                </div>
                <code className="text-xs font-mono px-2.5 py-1 rounded bg-slate-900 text-emerald-300 border border-emerald-400/30">
                  (batch, 1)
                </code>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-xl bg-slate-950/90 border border-white/[0.07] p-3.5 flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-white">1. Input Token IDs</div>
                  <div className="text-[11px] text-slate-400">
                    200-token integer sequence
                  </div>
                </div>
                <code className="text-xs font-mono px-2.5 py-1 rounded bg-slate-900 text-sky-300 border border-white/10">
                  (batch, 200)
                </code>
              </div>

              <div className="rounded-xl bg-slate-950/90 border border-sky-500/25 p-3.5 flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-sky-200">
                    2. Masked Word Embedding (<code className="font-mono">mask_zero=True</code>)
                  </div>
                  <div className="text-[11px] text-slate-400">
                    2,000,000 params · Propagates boolean mask so LSTM timesteps skip{' '}
                    <code className="font-mono">&lt;pad&gt;</code> zeros
                  </div>
                </div>
                <code className="text-xs font-mono px-2.5 py-1 rounded bg-slate-900 text-sky-300 border border-white/10">
                  (batch, 200, 100)
                </code>
              </div>

              <div className="rounded-xl bg-amber-500/[0.08] border border-amber-400/30 p-4 flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-amber-200">
                    3. Bidirectional(LSTM(64))
                  </div>
                  <div className="text-[11px] text-slate-300 mt-1">
                    Reads all 200 tokens sequentially forward (→ 64) and backward (← 64) ={' '}
                    <span className="font-mono">84,480</span> params. Slower recurrent unrolling, yet
                    ties TextCNN (0.9890 vs 0.9895) because long-range sentence order adds almost
                    nothing over local 3–5 word phishing phrases.
                  </div>
                </div>
                <code className="text-xs font-mono px-2.5 py-1 rounded bg-slate-900 text-amber-300 border border-white/10 shrink-0 ml-3">
                  (batch, 128)
                </code>
              </div>

              <div className="rounded-xl bg-slate-950/90 border border-white/[0.07] p-3.5 flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-white">
                    4. Dropout(0.5) → Dense(1, Sigmoid)
                  </div>
                  <div className="text-[11px] text-slate-400">
                    129 output layer params · Total: 2,084,609 params
                  </div>
                </div>
                <code className="text-xs font-mono px-2.5 py-1 rounded bg-slate-900 text-emerald-300 border border-white/10">
                  (batch, 1)
                </code>
              </div>
            </div>
          )}
        </div>

        {/* Learning Curves & Overfitting Dynamics */}
        <div className="lg:col-span-5 rounded-2xl bg-slate-900/75 border border-white/[0.08] p-6 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-amber-400 mb-1">
              <TrendingDown className="w-3.5 h-3.5" />
              <span>Regularization & EarlyStopping(patience=2)</span>
            </div>
            <h3 className="font-display text-lg font-bold text-white">
              Training vs Validation Loss Dynamics
            </h3>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              With 2.0M embedding parameters on 47k emails, models converge rapidly and begin
              overfitting after ~2 epochs. <code className="font-mono text-sky-300">EarlyStopping</code>{' '}
              restores the Epoch 2 weights.
            </p>

            <div className="flex gap-1.5 mt-3">
              {(['baseline', 'exp1', 'exp2'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setSelectedCurve(k)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition-colors cursor-pointer ${
                    selectedCurve === k
                      ? 'bg-sky-500 text-white'
                      : 'bg-slate-950 text-slate-400 hover:text-white border border-white/[0.07]'
                  }`}
                >
                  {k === 'baseline' ? 'Baseline CNN' : k === 'exp1' ? 'Exp 1 BiLSTM' : 'Exp 2 +Cues'}
                </button>
              ))}
            </div>

            {/* Clean SVG Loss Chart */}
            <div className="mt-4 rounded-xl bg-slate-950/90 border border-white/[0.07] p-4">
              <div className="flex items-center justify-between text-[11px] font-mono mb-2">
                <span className="text-slate-300">{curve.title}</span>
                <div className="flex items-center gap-3">
                  <span className="text-[#257de0]">● Train</span>
                  <span className="text-[#f47230]">● Val</span>
                </div>
              </div>

              <svg viewBox="0 0 320 155" className="w-full h-40 overflow-visible">
                {/* Horizontal grid lines */}
                {[0, 0.05, 0.1, 0.15].map((val) => {
                  const y = 130 - (val / 0.17) * 115;
                  return (
                    <g key={val}>
                      <line
                        x1={36}
                        y1={y}
                        x2={305}
                        y2={y}
                        stroke="rgba(255,255,255,0.07)"
                        strokeWidth={1}
                      />
                      <text
                        x={30}
                        y={y + 3}
                        textAnchor="end"
                        className="fill-slate-500 text-[9px] font-mono"
                      >
                        {val.toFixed(2)}
                      </text>
                    </g>
                  );
                })}

                {/* Best Epoch Vertical Dotted Line */}
                {(() => {
                  const bestX = 55 + ((curve.bestEpoch - 1) / 3) * 230;
                  return (
                    <g>
                      <line
                        x1={bestX}
                        y1={12}
                        x2={bestX}
                        y2={130}
                        stroke="#38bdf8"
                        strokeDasharray="3 3"
                        strokeWidth={1.5}
                      />
                      <text
                        x={bestX + 5}
                        y={22}
                        className="fill-sky-300 text-[9px] font-mono"
                      >
                        Epoch {curve.bestEpoch} kept
                      </text>
                    </g>
                  );
                })()}

                {/* Train Polyline (#257de0 from spam_detector.py!) */}
                <polyline
                  fill="none"
                  stroke="#257de0"
                  strokeWidth={2.5}
                  points={curve.trainLoss
                    .map((v, i) => `${55 + (i / 3) * 230},${130 - (v / 0.17) * 115}`)
                    .join(' ')}
                />
                {/* Val Polyline (#f47230 from spam_detector.py!) */}
                <polyline
                  fill="none"
                  stroke="#f47230"
                  strokeWidth={2.5}
                  points={curve.valLoss
                    .map((v, i) => `${55 + (i / 3) * 230},${130 - (v / 0.17) * 115}`)
                    .join(' ')}
                />

                {curve.trainLoss.map((v, i) => {
                  const cx = 55 + (i / 3) * 230;
                  const cy = 130 - (v / 0.17) * 115;
                  const vy = 130 - (curve.valLoss[i] / 0.17) * 115;
                  return (
                    <g key={i}>
                      <circle cx={cx} cy={cy} r={3.5} fill="#257de0" />
                      <circle cx={cx} cy={vy} r={3.5} fill="#f47230" />
                      <text
                        x={cx}
                        y={146}
                        textAnchor="middle"
                        className="fill-slate-400 text-[9px] font-mono"
                      >
                        Ep {i + 1}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          <div className="mt-4 rounded-xl bg-sky-500/[0.08] border border-sky-400/25 p-3.5 text-xs text-slate-300 flex items-start gap-2">
            <Layers className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
            <div>
              <strong className="text-white">Why Adam (1e-3) + BCE: </strong>
              Per-parameter adaptive learning rates suit sparse word embeddings where rare words
              receive infrequent gradient updates; 50/50 split balance makes class weights
              unnecessary.
            </div>
          </div>
        </div>
      </div>

      {/* Scientific Conclusion Callout */}
      <div className="rounded-2xl bg-gradient-to-r from-sky-950/50 via-slate-900/80 to-emerald-950/40 border border-sky-400/30 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-sky-300">
            Model Selection Verdict
          </div>
          <h4 className="font-display text-base sm:text-lg font-bold text-white mt-0.5">
            Occam&apos;s Razor + Validation F1 Winner: Baseline TextCNN (Plain)
          </h4>
          <p className="text-xs text-slate-300 mt-1 max-w-3xl">
            Chosen strictly on Validation F1 before opening the Test and Unseen SpamAssassin sets
            once. Parallel 1D convolutions capture local phishing triggers faster and more simply
            than recurrent BiLSTMs.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 font-mono text-xs text-emerald-300 shrink-0">
          <span>Test F1: 0.986</span>
          <ArrowRight className="w-3.5 h-3.5" />
          <span>ROC-AUC: 0.999</span>
        </div>
      </div>
    </div>
  );
};
