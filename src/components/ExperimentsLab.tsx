import React, { useState } from 'react';
import { Layers, CheckCircle2, ArrowRight } from 'lucide-react';
import datasetStats from '../data/datasetStats.json';
import { FlashlightFrame } from './FlashlightFrame';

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
  const [focusedEpoch, setFocusedEpoch] = useState<number>(1); // 0-indexed => Epoch 2

  const curve = LEARNING_CURVES[selectedCurve];

  return (
    <div className="space-y-7">
      {/* 1. Single-Variable Controlled Ablation Ledger */}
      <FlashlightFrame className="overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-[var(--line-subtle)]">
          <h2 className="font-display text-xl font-bold text-[var(--ink-primary)]">
            Controlled Single-Variable Deep Learning Ablations
          </h2>
          <p className="text-xs sm:text-sm text-[var(--ink-secondary)] mt-1 max-w-[72ch]">
            Each run in <code className="font-mono text-sky-300">spam_detector.py</code> alters{' '}
            <strong className="text-[var(--ink-primary)]">one variable at a time</strong> across three
            fixed random seeds (<code className="font-mono">[0, 1, 2]</code>) while holding splits,
            20k vocabulary, BCE loss, Adam (<code className="font-mono">lr=1e-3</code>), batch size
            (128), Dropout (0.5), and EarlyStopping (<code className="font-mono">patience=2</code>)
            constant.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-[var(--line-subtle)]">
          {datasetStats.kerasExperiments.map((exp) => {
            const minScale = 0.985;
            const maxScale = 0.991;
            const barWidth = ((exp.valF1Mean - minScale) / (maxScale - minScale)) * 100;

            return (
              <div
                key={exp.id}
                className={`p-5 sm:p-6 flex flex-col justify-between ${
                  exp.selected ? 'bg-sky-950/20' : ''
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <h3 className="font-display text-base font-bold text-[var(--ink-primary)]">
                      {exp.name}
                    </h3>
                    {exp.selected ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-mono font-semibold bg-emerald-500/18 text-emerald-300 border border-emerald-400/35">
                        <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                        Selected Winner
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-white/[0.05] text-[var(--ink-tertiary)]">
                        Controlled Ablation
                      </span>
                    )}
                  </div>

                  <div className="text-xs font-mono text-sky-300 mb-4">{exp.change}</div>

                  {/* Zoomed 3-Seed Validation F1 Scale */}
                  <div className="rounded-xl bg-[var(--bg-recessed)] border border-[var(--line-subtle)] p-3.5 mb-3.5">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs text-[var(--ink-tertiary)]">Validation F1 (3 Seeds)</span>
                      <span className="font-mono text-xl font-bold text-[var(--ink-primary)] tabular-nums">
                        {exp.valF1Mean.toFixed(4)}{' '}
                        <span className="text-xs font-normal text-[var(--ink-tertiary)]">
                          ± {exp.valF1Std.toFixed(4)}
                        </span>
                      </span>
                    </div>

                    <div className="relative h-2.5 rounded-full bg-[#06090F] border border-[var(--line-subtle)] mt-2.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          exp.selected ? 'bg-sky-400' : 'bg-[#4E607D]'
                        }`}
                        style={{ width: `${Math.min(100, Math.max(10, barWidth))}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[10px] font-mono text-[var(--ink-tertiary)] mt-2 tabular-nums">
                      <span>Seeds: {exp.seeds.map((s) => s.toFixed(4)).join(' · ')}</span>
                    </div>
                  </div>

                  <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">{exp.insight}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-[var(--line-subtle)] flex items-center justify-between text-[11px] font-mono text-[var(--ink-tertiary)] tabular-nums">
                  <span>Params: {exp.params.toLocaleString()}</span>
                  <span>Restored: Epoch {exp.bestEpoch}</span>
                </div>
              </div>
            );
          })}
        </div>
      </FlashlightFrame>

      {/* 2. Interactive Architecture Topology & Loss Dynamics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <FlashlightFrame className="lg:col-span-7 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h3 className="font-display text-lg font-bold text-[var(--ink-primary)]">
                Neural Topology &amp; Tensor Shape Flow
              </h3>
              <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
                Keras 3.16 capacity-matched comparison (~2.08M parameters).
              </p>
            </div>

            <div className="flex bg-[var(--bg-recessed)] p-1 rounded-xl border border-[var(--line-subtle)]">
              <button
                type="button"
                onClick={() => setSelectedArch('cnn')}
                className={`tactile-btn px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  selectedArch === 'cnn'
                    ? 'bg-sky-400 text-[#05080F]'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                TextCNN (2,077,185)
              </button>
              <button
                type="button"
                onClick={() => setSelectedArch('lstm')}
                className={`tactile-btn px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  selectedArch === 'lstm'
                    ? 'bg-sky-400 text-[#05080F]'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                BiLSTM (2,084,609)
              </button>
            </div>
          </div>

          {selectedArch === 'cnn' ? (
            <div className="space-y-3">
              <div className="rounded-xl bg-[var(--bg-recessed)] border border-[var(--line-subtle)] p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-[var(--ink-primary)]">
                    1. Input Token Sequence
                  </div>
                  <div className="text-xs text-[var(--ink-tertiary)]">
                    First 200 integer IDs padded with <code className="font-mono">0 (&lt;pad&gt;)</code>
                  </div>
                </div>
                <code className="text-xs font-mono px-2.5 py-1 rounded bg-[#0E1624] text-sky-300 border border-[var(--line-subtle)] shrink-0">
                  (batch, 200)
                </code>
              </div>

              <div className="rounded-xl bg-[var(--bg-recessed)] border border-sky-400/25 p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-sky-200">
                    2. Learned Word Embedding
                  </div>
                  <div className="text-xs text-[var(--ink-secondary)]">
                    20,000 words × 100 dims ={' '}
                    <span className="font-mono text-[var(--ink-primary)]">2,000,000</span> params
                    (96.3% of network capacity)
                  </div>
                </div>
                <code className="text-xs font-mono px-2.5 py-1 rounded bg-[#0E1624] text-sky-300 border border-[var(--line-subtle)] shrink-0">
                  (batch, 200, 100)
                </code>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {[
                  { k: 3, params: '19,264', example: '"verify your account"' },
                  { k: 4, params: '25,664', example: '"click here to confirm"' },
                  { k: 5, params: '32,064', example: '"million dollars in your bank"' },
                ].map((b) => (
                  <div
                    key={b.k}
                    className="rounded-xl bg-sky-500/[0.08] border border-sky-400/30 p-3.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-sky-300">
                        Conv1D(64, k={b.k})
                      </span>
                      <span className="font-mono text-[10px] text-[var(--ink-tertiary)]">ReLU</span>
                    </div>
                    <div className="font-mono text-[11px] text-[var(--ink-primary)] mt-1">
                      → GlobalMaxPool1D (64)
                    </div>
                    <div className="text-[11px] text-[var(--ink-secondary)] mt-1">{b.example}</div>
                    <div className="text-[10px] font-mono text-sky-200/80 mt-1.5 tabular-nums">
                      {b.params} params
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-xl bg-[var(--bg-recessed)] border border-[var(--line-subtle)] p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-[var(--ink-primary)]">
                    4. Concatenate + Dropout(0.5)
                  </div>
                  <div className="text-xs text-[var(--ink-secondary)]">
                    Pools peak response across all 192 phrase filters; 50% dropout prevents
                    co-adaptation
                  </div>
                </div>
                <code className="text-xs font-mono px-2.5 py-1 rounded bg-[#0E1624] text-emerald-300 border border-[var(--line-subtle)] shrink-0">
                  (batch, 192)
                </code>
              </div>

              <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/30 p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-emerald-200">
                    5. Dense(1, activation=&quot;sigmoid&quot;)
                  </div>
                  <div className="text-xs text-[var(--ink-secondary)]">
                    193 params · Calibrated probability P(y=1 | x) ∈ (0, 1)
                  </div>
                </div>
                <code className="text-xs font-mono px-2.5 py-1 rounded bg-[#0E1624] text-emerald-300 border border-emerald-400/30 shrink-0">
                  (batch, 1)
                </code>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-xl bg-[var(--bg-recessed)] border border-[var(--line-subtle)] p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-[var(--ink-primary)]">
                    1. Input Token Sequence
                  </div>
                  <div className="text-xs text-[var(--ink-tertiary)]">200-token integer vector</div>
                </div>
                <code className="text-xs font-mono px-2.5 py-1 rounded bg-[#0E1624] text-sky-300 border border-[var(--line-subtle)] shrink-0">
                  (batch, 200)
                </code>
              </div>

              <div className="rounded-xl bg-[var(--bg-recessed)] border border-sky-400/25 p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-sky-200">
                    2. Masked Word Embedding (<code className="font-mono">mask_zero=True</code>)
                  </div>
                  <div className="text-xs text-[var(--ink-secondary)]">
                    2,000,000 params · Propagates boolean mask so recurrent steps skip{' '}
                    <code className="font-mono">&lt;pad&gt;</code> zeros
                  </div>
                </div>
                <code className="text-xs font-mono px-2.5 py-1 rounded bg-[#0E1624] text-sky-300 border border-[var(--line-subtle)] shrink-0">
                  (batch, 200, 100)
                </code>
              </div>

              <div className="rounded-xl bg-amber-500/[0.08] border border-amber-400/30 p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-amber-200">
                    3. Bidirectional(LSTM(64))
                  </div>
                  <div className="text-xs text-[var(--ink-secondary)] mt-1 leading-relaxed">
                    Unrolls 200 timesteps forward (64) and backward (64) ={' '}
                    <span className="font-mono text-[var(--ink-primary)]">84,480</span> params.
                    Slower sequential compute yet ties TextCNN (0.9890 vs 0.9895) because global
                    clause order adds little beyond local 3–5 word phishing triggers.
                  </div>
                </div>
                <code className="text-xs font-mono px-2.5 py-1 rounded bg-[#0E1624] text-amber-300 border border-[var(--line-subtle)] shrink-0">
                  (batch, 128)
                </code>
              </div>

              <div className="rounded-xl bg-[var(--bg-recessed)] border border-[var(--line-subtle)] p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-[var(--ink-primary)]">
                    4. Dropout(0.5) → Dense(1, Sigmoid)
                  </div>
                  <div className="text-xs text-[var(--ink-secondary)]">
                    129 output params · Total capacity: 2,084,609 params
                  </div>
                </div>
                <code className="text-xs font-mono px-2.5 py-1 rounded bg-[#0E1624] text-emerald-300 border border-[var(--line-subtle)] shrink-0">
                  (batch, 1)
                </code>
              </div>
            </div>
          )}
        </FlashlightFrame>

        {/* Learning Curves & EarlyStopping Dynamics */}
        <FlashlightFrame className="lg:col-span-5 p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h3 className="font-display text-lg font-bold text-[var(--ink-primary)]">
              Training vs Validation Loss Dynamics
            </h3>
            <p className="text-xs text-[var(--ink-secondary)] mt-1 leading-relaxed">
              With 2.0M embedding parameters on 47k emails, loss converges by Epoch 2 before
              memorizing rare tokens. <code className="font-mono text-sky-300">EarlyStopping(patience=2)</code>{' '}
              restores Epoch 2 weights.
            </p>

            <div className="flex gap-1.5 mt-3.5">
              {(['baseline', 'exp1', 'exp2'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setSelectedCurve(k)}
                  className={`tactile-btn px-2.5 py-1.5 rounded-lg text-xs font-mono cursor-pointer ${
                    selectedCurve === k
                      ? 'bg-sky-400 text-[#05080F] font-semibold'
                      : 'bg-[var(--bg-recessed)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] border border-[var(--line-subtle)]'
                  }`}
                >
                  {k === 'baseline' ? 'Baseline CNN' : k === 'exp1' ? 'Exp 1 BiLSTM' : 'Exp 2 +Cues'}
                </button>
              ))}
            </div>

            <div className="mt-4 rounded-xl bg-[var(--bg-recessed)] border border-[var(--line-subtle)] p-4">
              <div className="flex items-center justify-between text-[11px] font-mono mb-2">
                <span className="text-[var(--ink-primary)]">{curve.title}</span>
                <div className="flex items-center gap-3">
                  <span className="text-[#38bdf8]">● Train</span>
                  <span className="text-[#fb923c]">● Val</span>
                </div>
              </div>

              <svg
                viewBox="0 0 320 155"
                className="w-full h-40 overflow-visible"
                role="img"
                aria-label={`Training and validation binary cross-entropy loss across 4 epochs for ${curve.title}`}
              >
                {[0, 0.05, 0.1, 0.15].map((val) => {
                  const y = 130 - (val / 0.17) * 115;
                  return (
                    <g key={val}>
                      <line
                        x1={36}
                        y1={y}
                        x2={305}
                        y2={y}
                        stroke="rgba(180,198,226,0.1)"
                        strokeWidth={1}
                      />
                      <text
                        x={30}
                        y={y + 3}
                        textAnchor="end"
                        className="fill-[#8494ac] text-[9px] font-mono"
                      >
                        {val.toFixed(2)}
                      </text>
                    </g>
                  );
                })}

                {(() => {
                  const bestX = 55 + ((curve.bestEpoch - 1) / 3) * 230;
                  return (
                    <g>
                      <line
                        x1={bestX}
                        y1={12}
                        x2={bestX}
                        y2={130}
                        stroke="#34d399"
                        strokeDasharray="3 3"
                        strokeWidth={1.5}
                      />
                      <text
                        x={bestX + 5}
                        y={22}
                        className="fill-emerald-300 text-[9px] font-mono"
                      >
                        Epoch {curve.bestEpoch} restored
                      </text>
                    </g>
                  );
                })()}

                <polyline
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth={2.4}
                  points={curve.trainLoss
                    .map((v, i) => `${55 + (i / 3) * 230},${130 - (v / 0.17) * 115}`)
                    .join(' ')}
                />
                <polyline
                  fill="none"
                  stroke="#fb923c"
                  strokeWidth={2.4}
                  points={curve.valLoss
                    .map((v, i) => `${55 + (i / 3) * 230},${130 - (v / 0.17) * 115}`)
                    .join(' ')}
                />

                {curve.trainLoss.map((v, i) => {
                  const cx = 55 + (i / 3) * 230;
                  const cy = 130 - (v / 0.17) * 115;
                  const vy = 130 - (curve.valLoss[i] / 0.17) * 115;
                  const activeEp = focusedEpoch === i;
                  return (
                    <g
                      key={i}
                      onMouseEnter={() => setFocusedEpoch(i)}
                      onClick={() => setFocusedEpoch(i)}
                      className="cursor-pointer"
                    >
                      <rect x={cx - 18} y={10} width={36} height={135} fill="transparent" />
                      <circle cx={cx} cy={cy} r={activeEp ? 5 : 3.5} fill="#38bdf8" />
                      <circle cx={cx} cy={vy} r={activeEp ? 5 : 3.5} fill="#fb923c" />
                      <text
                        x={cx}
                        y={146}
                        textAnchor="middle"
                        className={`text-[9px] font-mono ${
                          activeEp ? 'fill-white font-bold' : 'fill-[#8494ac]'
                        }`}
                      >
                        Ep {i + 1}
                      </text>
                    </g>
                  );
                })}
              </svg>

              <div className="mt-2 pt-2 border-t border-[var(--line-subtle)] flex items-center justify-between text-[11px] font-mono text-[var(--ink-secondary)] tabular-nums">
                <span>Epoch {focusedEpoch + 1} Readout</span>
                <span>
                  Train {curve.trainLoss[focusedEpoch].toFixed(3)} · Val{' '}
                  {curve.valLoss[focusedEpoch].toFixed(3)}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-[var(--line-subtle)] text-xs text-[var(--ink-secondary)] flex items-start gap-2">
            <Layers className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <strong className="text-[var(--ink-primary)]">Adam (1e-3) + Binary Cross-Entropy: </strong>
              Adaptive per-parameter moments suit sparse word embeddings where rare tokens receive
              infrequent updates; balanced 50/50 training splits require no class-weight skew.
            </div>
          </div>
        </FlashlightFrame>
      </div>

      {/* Scientific Selection Summary */}
      <FlashlightFrame className="p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h4 className="font-display text-base sm:text-lg font-bold text-[var(--ink-primary)]">
            Selection Decision: Baseline TextCNN (Plain Vocabulary)
          </h4>
          <p className="text-xs sm:text-sm text-[var(--ink-secondary)] mt-1 max-w-[70ch]">
            Locked strictly on 3-seed Validation F1 (0.9895) prior to unsealing the Test and
            external SpamAssassin holdouts once. Parallel 1D phrase filters match recurrent BiLSTM
            accuracy with faster parallel execution.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 font-mono text-xs px-3.5 py-2 rounded-xl bg-emerald-500/12 border border-emerald-400/30 text-emerald-300 shrink-0 tabular-nums">
          <span>Test F1 0.986</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          <span>ROC-AUC 0.999</span>
        </div>
      </FlashlightFrame>
    </div>
  );
};
