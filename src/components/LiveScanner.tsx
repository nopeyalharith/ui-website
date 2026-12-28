import React, { useEffect, useMemo, useState } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  Code2,
  Sliders,
  AlertTriangle,
  Binary,
  RotateCcw,
  Wand2,
  Trash2,
  Check,
  Info,
  Zap,
  ScanSearch,
} from 'lucide-react';
import { analyzeEmail, type ModelPrediction } from '../engine/inference';
import datasetStats from '../data/datasetStats.json';
import { FlashlightFrame } from './FlashlightFrame';
import { SigmoidArcGauge } from './SigmoidArcGauge';

export interface SamplePreset {
  id: string;
  title: string;
  category: string;
  source: string;
  label: number;
  subject?: string;
  text: string;
  note: string;
}

export const INITIAL_DEMO_PRESET: SamplePreset = {
  id: 'obfuscated_raw_demo',
  title: 'Obfuscated MIME + Spaced-URL Bank Phish',
  category: 'Raw Obfuscation Demo',
  source: 'Live Pipeline Test',
  label: 1,
  subject: '=?UTF-8?B?VVJHRU5UOiBWZXJpZnkgWW91ciBCYW5rIEFjY291bnQgTm93IQ==?=',
  text: `Dear Valued Customer,=20

We detected unauthorized login activity on your online banking profile (Reference #84920174). To prevent immediate suspension and a $49.00 security hold, please confirm your identity within 24 hours!

<a href="https://secure-account-update.com/verify/login">Click here to restore access</a>

Or copy our backup verification portal: http : / / www . banking-alert . net / confirm
Contact security-desk @ bank-support . com immediately if you did not request this change!!!`,
  note: 'Demonstrates every regex rule in preprocessing.py: Base64 MIME subject decoding, quoted-printable (=20), HTML <a href> extraction, spaced-URL & spaced-email masking, 5+ digit numtoken, moneytoken ($), and exclaimtoken (!).',
};

interface LiveScannerProps {
  externalPreset?: {
    subject: string;
    body: string;
    note?: string;
    source?: string;
    label?: number;
  } | null;
  onPredictionChange?: (pred: ModelPrediction) => void;
}

export const LiveScanner: React.FC<LiveScannerProps> = ({
  externalPreset,
  onPredictionChange,
}) => {
  const presets: SamplePreset[] = useMemo(() => {
    return [INITIAL_DEMO_PRESET, ...(datasetStats.samples as SamplePreset[])];
  }, []);

  const [selectedPresetId, setSelectedPresetId] = useState<string>(INITIAL_DEMO_PRESET.id);
  const [subject, setSubject] = useState<string>(INITIAL_DEMO_PRESET.subject ?? '');
  const [body, setBody] = useState<string>(INITIAL_DEMO_PRESET.text);
  const [activeNote, setActiveNote] = useState<string>(INITIAL_DEMO_PRESET.note);
  const [groundTruth, setGroundTruth] = useState<{ source: string; label: number } | null>({
    source: INITIAL_DEMO_PRESET.source,
    label: INITIAL_DEMO_PRESET.label,
  });

  const [threshold, setThreshold] = useState<number>(0.5);
  const [inspectedModel, setInspectedModel] = useState<'baseline' | 'exp1' | 'exp2'>('baseline');
  const [xrayTab, setXrayTab] = useState<'saliency' | 'pipeline' | 'tensor'>('saliency');
  const [hoveredPhraseRange, setHoveredPhraseRange] = useState<[number, number] | null>(null);
  const [selectedTokenIdx, setSelectedTokenIdx] = useState<number | null>(null);

  useEffect(() => {
    if (externalPreset) {
      setSubject(externalPreset.subject);
      setBody(externalPreset.body);
      setActiveNote(externalPreset.note ?? 'Loaded from Dataset Explorer');
      setSelectedPresetId('custom');
      setSelectedTokenIdx(null);
      if (externalPreset.source !== undefined && externalPreset.label !== undefined) {
        setGroundTruth({ source: externalPreset.source, label: externalPreset.label });
      } else {
        setGroundTruth(null);
      }
    }
  }, [externalPreset]);

  const handleSelectPreset = (p: SamplePreset) => {
    setSelectedPresetId(p.id);
    setSubject(p.subject ?? '');
    setBody(p.text);
    setActiveNote(p.note);
    setGroundTruth({ source: p.source, label: p.label });
    setHoveredPhraseRange(null);
    setSelectedTokenIdx(null);
  };

  const injectSnippet = (kind: 'mime' | 'spaced_url' | 'html_link' | 'urgency') => {
    setSelectedPresetId('custom');
    setGroundTruth(null);
    if (kind === 'mime') {
      setSubject('=?UTF-8?B?QUNUSU9OIFJFUVVJUkVEOiBBY2NvdW50IFN1c3BlbmRlZA==?=');
    } else if (kind === 'spaced_url') {
      setBody((prev) => `${prev}\nVerify now at: http : / / www . secure-verify-login . com / auth`);
    } else if (kind === 'html_link') {
      setBody(
        (prev) =>
          `${prev}\n<div class="cta"><a href="https://account-security-check.org/confirm">Confirm Your Account Details</a></div>`
      );
    } else if (kind === 'urgency') {
      setBody(
        (prev) =>
          `URGENT NOTICE! Transfer $2,500,000 USD unclaimed beneficiary funds immediately! Account #99381726.\n${prev}`
      );
    }
  };

  const analysis = useMemo(
    () => analyzeEmail(subject, body, threshold),
    [subject, body, threshold]
  );

  const primary: ModelPrediction = analysis[inspectedModel];
  const pct = (primary.probability * 100).toFixed(1);
  const totalCuesInExp2 = Object.values(analysis.exp2.cueBreakdown).reduce((a, b) => a + b, 0);

  // Sync live prediction up to the 3D Hero Receptive Lattice
  useEffect(() => {
    onPredictionChange?.(primary);
  }, [primary, onPredictionChange]);

  const inspectedToken =
    selectedTokenIdx !== null && selectedTokenIdx < primary.tokens.length
      ? primary.tokens[selectedTokenIdx]
      : null;

  return (
    <div className="space-y-6">
      {/* Sample Email Preset Strip */}
      <FlashlightFrame className="overflow-hidden">
        <div className="p-4 sm:px-5 border-b border-[var(--line-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm sm:text-base font-semibold text-[var(--ink-primary)]">
              Corpus &amp; Obfuscation Test Samples
            </h2>
            <p className="text-xs text-[var(--ink-tertiary)]">
              Load an authentic record from the six datasets or edit raw headers and HTML directly below.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--ink-secondary)] shrink-0">
            <Zap className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
            <span className="tabular-nums">Latency: {analysis.inferenceMs} ms</span>
          </div>
        </div>

        <div className="p-4 sm:px-5">
          <div className="flex gap-2.5 overflow-x-auto pb-2 snap-strip">
            {presets.map((p) => {
              const selected = selectedPresetId === p.id;
              const isSpam = p.label === 1;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPreset(p)}
                  className={`tactile-btn shrink-0 text-left px-3.5 py-2.5 rounded-xl border cursor-pointer w-[224px] ${
                    selected
                      ? isSpam
                        ? 'bg-rose-500/12 border-rose-400/55 text-[var(--ink-primary)]'
                        : 'bg-emerald-500/12 border-emerald-400/55 text-[var(--ink-primary)]'
                      : 'bg-[var(--bg-recessed)] border-[var(--line-subtle)] text-[var(--ink-secondary)] hover:border-white/20 hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-medium">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isSpam ? 'bg-rose-400' : 'bg-emerald-400'
                        }`}
                      />
                      <span className={isSpam ? 'text-rose-300' : 'text-emerald-300'}>
                        {isSpam ? 'Phish (1)' : 'Legit (0)'}
                      </span>
                    </span>
                    <span className="text-[11px] font-mono text-[var(--ink-tertiary)] truncate">
                      {p.source}
                    </span>
                  </div>
                  <div className="text-xs font-medium truncate">{p.title}</div>
                </button>
              );
            })}
          </div>

          {activeNote && (
            <div className="mt-3 pt-3 border-t border-[var(--line-subtle)] flex items-start gap-2 text-xs text-[var(--ink-secondary)]">
              <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="leading-relaxed max-w-[85ch]">
                <strong className="text-[var(--ink-primary)] font-semibold">Sample Context: </strong>
                {activeNote}
              </p>
            </div>
          )}
        </div>
      </FlashlightFrame>

      {/* Main Proof Layout (Taste Skill `proof`: Edits on Left beside Live Neural Effect on Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: Email Input & Sanitizer Injectors (5 cols) */}
        <FlashlightFrame className="lg:col-span-5 overflow-hidden">
          <div className="p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-semibold text-[var(--ink-primary)]">
                Raw Email Input
              </h3>
              <button
                type="button"
                onClick={() => {
                  setSubject('');
                  setBody('');
                  setSelectedPresetId('custom');
                  setActiveNote('');
                  setGroundTruth(null);
                  setSelectedTokenIdx(null);
                }}
                className="tactile-btn inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] bg-[#101724] hover:border-white/25 border border-[var(--line-subtle)] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear fields</span>
              </button>
            </div>

            {/* Obfuscation Rule Injectors */}
            <div>
              <div className="text-xs text-[var(--ink-secondary)] mb-2 flex items-center gap-1.5">
                <Wand2 className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                <span>Append obfuscation payloads to test sanitizer rules:</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => injectSnippet('mime')}
                  className="tactile-btn px-2.5 py-1.5 rounded-lg text-[11px] font-mono bg-[var(--bg-recessed)] hover:bg-[#111A29] text-sky-300 border border-sky-400/25 cursor-pointer"
                >
                  + MIME =?UTF-8?B?
                </button>
                <button
                  type="button"
                  onClick={() => injectSnippet('spaced_url')}
                  className="tactile-btn px-2.5 py-1.5 rounded-lg text-[11px] font-mono bg-[var(--bg-recessed)] hover:bg-[#111A29] text-amber-300 border border-amber-400/25 cursor-pointer"
                >
                  + Spaced URL
                </button>
                <button
                  type="button"
                  onClick={() => injectSnippet('html_link')}
                  className="tactile-btn px-2.5 py-1.5 rounded-lg text-[11px] font-mono bg-[var(--bg-recessed)] hover:bg-[#111A29] text-emerald-300 border border-emerald-400/25 cursor-pointer"
                >
                  + HTML &lt;a href&gt;
                </button>
                <button
                  type="button"
                  onClick={() => injectSnippet('urgency')}
                  className="tactile-btn px-2.5 py-1.5 rounded-lg text-[11px] font-mono bg-[var(--bg-recessed)] hover:bg-[#111A29] text-rose-300 border border-rose-400/25 cursor-pointer"
                >
                  + $2.5M / Urgency
                </button>
              </div>
            </div>

            {/* Subject Header */}
            <div>
              <label
                htmlFor="email-subject"
                className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
              >
                Subject Header
              </label>
              <input
                id="email-subject"
                type="text"
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  setSelectedPresetId('custom');
                  setGroundTruth(null);
                }}
                placeholder="e.g., Action Required: Verify your account credentials"
                className="w-full rounded-xl bg-[var(--bg-recessed)] border border-[var(--line-subtle)] focus:border-sky-400 px-3.5 py-2.5 text-base sm:text-sm text-[var(--ink-primary)] placeholder:text-[#55647A] font-mono"
              />
            </div>

            {/* Email Body */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label htmlFor="email-body" className="font-medium text-[var(--ink-secondary)]">
                  Body Payload (Plain Text, Quoted-Printable, or HTML)
                </label>
                <span className="font-mono text-[11px] text-[var(--ink-tertiary)] tabular-nums">
                  {analysis.diagnostics.rawJoinedLength.toLocaleString()} / 20,000 chars
                </span>
              </div>
              <textarea
                id="email-body"
                rows={11}
                value={body}
                onChange={(e) => {
                  setBody(e.target.value);
                  setSelectedPresetId('custom');
                  setGroundTruth(null);
                }}
                placeholder="Paste any raw email body, HTML markup, or mailing-list message..."
                className="w-full rounded-xl bg-[var(--bg-recessed)] border border-[var(--line-subtle)] focus:border-sky-400 p-3.5 text-base sm:text-sm text-[var(--ink-primary)] placeholder:text-[#55647A] font-mono leading-relaxed resize-y"
              />
            </div>

            {analysis.tooShortWarning && (
              <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-400/35 text-xs text-amber-200">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                <span>
                  Fewer than 3 plain words remain (<code className="font-mono">at_least_3_words</code>{' '}
                  in <code className="font-mono">01_data_preparation.ipynb</code> filters &lt;3-word rows).
                </span>
              </div>
            )}

            {primary.truncatedTokens.length > 0 && (
              <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl bg-[var(--bg-recessed)] border border-[var(--line-subtle)] text-xs text-[var(--ink-secondary)]">
                <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <strong className="text-[var(--ink-primary)]">200-Word Window Cutoff: </strong>
                  Classifier reads the first <span className="font-mono text-sky-300">200</span> of{' '}
                  <span className="font-mono">{primary.totalTokenCount}</span> tokens (
                  {Math.round((200 / primary.totalTokenCount) * 100)}%);{' '}
                  <span className="font-mono text-amber-300">{primary.truncatedTokens.length}</span>{' '}
                  trailing tokens are truncated.
                </div>
              </div>
            )}
          </div>

          {/* Flat Hairline Sanitization Telemetry Strip (no nested cards) */}
          <div className="border-t border-[var(--line-subtle)] bg-[var(--bg-recessed)] grid grid-cols-3 divide-x divide-[var(--line-subtle)] text-center">
            <div className="py-3 px-2">
              <div className="font-mono text-base font-bold text-amber-300 tabular-nums">
                {analysis.diagnostics.urlsMasked}
              </div>
              <div className="text-[11px] text-[var(--ink-tertiary)]">URLs Masked</div>
            </div>
            <div className="py-3 px-2">
              <div className="font-mono text-base font-bold text-sky-300 tabular-nums">
                {analysis.diagnostics.emailsMasked}
              </div>
              <div className="text-[11px] text-[var(--ink-tertiary)]">Emails Masked</div>
            </div>
            <div className="py-3 px-2">
              <div className="font-mono text-base font-bold text-emerald-300 tabular-nums">
                {analysis.diagnostics.htmlTagsStripped + analysis.diagnostics.mimeWordsDecoded}
              </div>
              <div className="text-[11px] text-[var(--ink-tertiary)]">HTML &amp; MIME</div>
            </div>
          </div>
        </FlashlightFrame>

        {/* RIGHT: Live Verdict, Polar Calibration Gauge, 3-Model Switchboard & X-Ray (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {/* Primary Verdict + Sigmoid Polar Instrument */}
          <FlashlightFrame
            className={`overflow-hidden ${
              primary.isPhishing ? 'border-rose-400/35' : 'border-emerald-400/35'
            }`}
          >
            <div
              className={`p-5 ${
                primary.isPhishing
                  ? 'bg-gradient-to-br from-rose-950/35 via-[#0B1018] to-[#0B1018]'
                  : 'bg-gradient-to-br from-emerald-950/35 via-[#0B1018] to-[#0B1018]'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border ${
                      primary.isPhishing
                        ? 'bg-rose-500/18 border-rose-400/40 text-rose-300'
                        : 'bg-emerald-500/18 border-emerald-400/40 text-emerald-300'
                    }`}
                  >
                    {primary.isPhishing ? (
                      <ShieldAlert className="w-5 h-5" aria-hidden="true" />
                    ) : (
                      <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                    )}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium text-[var(--ink-secondary)]">
                        {primary.name}
                      </span>
                      {groundTruth && (
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono border ${
                            Number(primary.isPhishing) === groundTruth.label
                              ? 'bg-emerald-500/12 text-emerald-300 border-emerald-400/30'
                              : 'bg-amber-500/12 text-amber-300 border-amber-400/30'
                          }`}
                        >
                          {Number(primary.isPhishing) === groundTruth.label
                            ? `Matches ${groundTruth.source} (${groundTruth.label})`
                            : `Domain-shift mismatch vs ${groundTruth.source} (${groundTruth.label})`}
                        </span>
                      )}
                    </div>
                    <h3
                      className={`font-display text-2xl sm:text-3xl font-bold mt-1 ${
                        primary.isPhishing ? 'text-rose-300' : 'text-emerald-300'
                      }`}
                    >
                      {primary.isPhishing ? 'Phishing / Spam Detected' : 'Legitimate Email'}
                    </h3>
                    <p className="text-xs text-[var(--ink-secondary)] mt-1 font-mono tabular-nums">
                      P(y=1) = {primary.probability.toFixed(4)} · Logit z ={' '}
                      {primary.logit >= 0 ? `+${primary.logit.toFixed(2)}` : primary.logit.toFixed(2)}{' '}
                      · Threshold τ = {threshold.toFixed(2)}
                    </p>
                  </div>
                </div>

                {/* Polar Sigmoid Calibration Gauge + Large Readout */}
                <div className="flex items-center gap-3 self-end sm:self-center">
                  <SigmoidArcGauge
                    probability={primary.probability}
                    threshold={threshold}
                    isPhishing={primary.isPhishing}
                  />
                  <div className="text-right">
                    <div className="text-[11px] text-[var(--ink-tertiary)]">Spam Score</div>
                    <div
                      className={`font-mono text-3xl font-bold tabular-nums ${
                        primary.isPhishing ? 'text-rose-300' : 'text-emerald-300'
                      }`}
                    >
                      {pct}%
                    </div>
                  </div>
                </div>
              </div>

              {/* Linear Calibration Bar + Decision Threshold Slider */}
              <div className="mt-4 pt-3.5 border-t border-[var(--line-subtle)] space-y-3">
                <div className="relative h-2.5 rounded-full bg-[var(--bg-recessed)] border border-[var(--line-subtle)] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-[width,background-color] duration-200 ${
                      primary.isPhishing ? 'bg-rose-400' : 'bg-emerald-400'
                    }`}
                    style={{ width: `${Math.max(1.5, primary.probability * 100)}%` }}
                  />
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-sky-300 shadow-[0_0_8px_#38bdf8]"
                    style={{ left: `${threshold * 100}%` }}
                    title={`Decision threshold τ = ${threshold.toFixed(2)}`}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label
                    htmlFor="scanner-tau-slider"
                    className="flex items-center gap-2 text-xs text-[var(--ink-secondary)]"
                  >
                    <Sliders className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                    <span>Decision Threshold (τ):</span>
                    <span className="font-mono font-semibold text-sky-300 tabular-nums">
                      {threshold.toFixed(2)}
                    </span>
                  </label>
                  <div className="flex items-center gap-2.5 flex-1 max-w-xs">
                    <input
                      id="scanner-tau-slider"
                      type="range"
                      min={0.1}
                      max={0.95}
                      step={0.05}
                      value={threshold}
                      onChange={(e) => setThreshold(Number(e.target.value))}
                      className="w-full accent-sky-400 cursor-pointer"
                    />
                    {threshold !== 0.5 && (
                      <button
                        type="button"
                        onClick={() => setThreshold(0.5)}
                        className="tactile-btn inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-mono text-[var(--ink-secondary)] hover:text-white bg-white/[0.05] cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" aria-hidden="true" />
                        <span>0.50</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Flat 3-Model Switchboard Ledger attached directly to Verdict Frame */}
            <div
              role="radiogroup"
              aria-label="Inspect controlled experiment model"
              className="border-t border-[var(--line-subtle)] bg-[var(--bg-recessed)] grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--line-subtle)]"
            >
              {(
                [
                  {
                    key: 'baseline',
                    title: 'Final · TextCNN Plain',
                    sub: 'Conv1D(k=3,4,5) · Letters only',
                    pred: analysis.baseline,
                  },
                  {
                    key: 'exp1',
                    title: 'Exp 1 · BiLSTM Plain',
                    sub: 'Bidirectional LSTM · Letters only',
                    pred: analysis.exp1,
                  },
                  {
                    key: 'exp2',
                    title: 'Exp 2 · TextCNN + Cues',
                    sub: 'Conv1D(k=3,4,5) · +5 Cue Tokens',
                    pred: analysis.exp2,
                  },
                ] as const
              ).map((item) => {
                const active = inspectedModel === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      setInspectedModel(item.key);
                      setSelectedTokenIdx(null);
                    }}
                    className={`tactile-btn text-left p-3.5 cursor-pointer ${
                      active
                        ? 'bg-[#121C2D]'
                        : 'hover:bg-[#0D1420]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`text-xs font-semibold ${
                          active ? 'text-sky-300' : 'text-[var(--ink-secondary)]'
                        }`}
                      >
                        {item.title}
                      </span>
                      {active && <Check className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />}
                    </div>
                    <div className="flex items-baseline justify-between mt-1.5">
                      <span
                        className={`font-mono text-lg font-bold tabular-nums ${
                          item.pred.isPhishing ? 'text-rose-300' : 'text-emerald-300'
                        }`}
                      >
                        {(item.pred.probability * 100).toFixed(1)}%
                      </span>
                      <span
                        className={`text-[11px] font-mono ${
                          item.pred.isPhishing ? 'text-rose-300' : 'text-emerald-300'
                        }`}
                      >
                        {item.pred.isPhishing ? 'PHISH (1)' : 'LEGIT (0)'}
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--ink-tertiary)] mt-0.5 truncate">
                      {item.sub}
                    </div>
                  </button>
                );
              })}
            </div>
          </FlashlightFrame>

          {/* Neural X-Ray Inspector Frame */}
          <FlashlightFrame className="overflow-hidden">
            <div
              role="tablist"
              aria-label="Neural X-Ray inspection modes"
              className="flex items-center gap-1 p-2 border-b border-[var(--line-subtle)] bg-[var(--bg-recessed)] overflow-x-auto snap-strip"
            >
              <button
                type="button"
                role="tab"
                aria-selected={xrayTab === 'saliency'}
                onClick={() => setXrayTab('saliency')}
                className={`tactile-btn flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap ${
                  xrayTab === 'saliency'
                    ? 'bg-[#152236] text-sky-200 border border-sky-400/35'
                    : 'text-[var(--ink-tertiary)] hover:text-[var(--ink-primary)] border border-transparent'
                }`}
              >
                <ScanSearch className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Phrase Filter Saliency (k=3,4,5)</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={xrayTab === 'pipeline'}
                onClick={() => setXrayTab('pipeline')}
                className={`tactile-btn flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap ${
                  xrayTab === 'pipeline'
                    ? 'bg-[#152236] text-sky-200 border border-sky-400/35'
                    : 'text-[var(--ink-tertiary)] hover:text-[var(--ink-primary)] border border-transparent'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Cue-Token Window Trade-Off</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={xrayTab === 'tensor'}
                onClick={() => setXrayTab('tensor')}
                className={`tactile-btn flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap ${
                  xrayTab === 'tensor'
                    ? 'bg-[#152236] text-sky-200 border border-sky-400/35'
                    : 'text-[var(--ink-tertiary)] hover:text-[var(--ink-primary)] border border-transparent'
                }`}
              >
                <Binary className="w-3.5 h-3.5" aria-hidden="true" />
                <span>200-Token Integer Tensor</span>
              </button>
            </div>

            <div className="p-5">
              {/* SUB-TAB 1: CONV1D PHRASE SALIENCY */}
              {xrayTab === 'saliency' && (
                <div className="space-y-5">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                      <span className="text-xs font-medium text-[var(--ink-secondary)]">
                        200-Token Receptive Field ({primary.tokens.length} active, {primary.padCount}{' '}
                        <code className="font-mono text-[var(--ink-tertiary)]">&lt;pad&gt;</code>) — tap
                        any token to inspect weights
                      </span>
                      <div className="flex items-center gap-3 text-[11px] text-[var(--ink-tertiary)]">
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500/35 border border-emerald-400/55" />
                          Legit
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2.5 h-2.5 rounded-xs bg-rose-500/35 border border-rose-400/55" />
                          Phish
                        </span>
                        {primary.cues && (
                          <span className="inline-flex items-center gap-1">
                            <span className="w-2.5 h-2.5 rounded-xs bg-amber-500/35 border border-amber-400/60" />
                            Cue
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Touch & Keyboard Friendly Token Readout Bar */}
                    {inspectedToken && (
                      <div className="mb-2.5 px-3 py-2 rounded-lg bg-[#101929] border border-sky-400/35 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                        <span className="text-[var(--ink-primary)]">
                          Slot #{inspectedToken.index + 1}:{' '}
                          <strong className="text-sky-300">&ldquo;{inspectedToken.token}&rdquo;</strong>{' '}
                          (vocab_id={inspectedToken.vocabId}
                          {inspectedToken.isUnk ? ' · <unk>' : ''})
                        </span>
                        <span
                          className={`font-semibold tabular-nums ${
                            inspectedToken.totalScore >= 0 ? 'text-rose-300' : 'text-emerald-300'
                          }`}
                        >
                          Logit Δ: {inspectedToken.totalScore >= 0 ? '+' : ''}
                          {inspectedToken.totalScore.toFixed(3)}
                        </span>
                      </div>
                    )}

                    <div className="rounded-xl bg-[var(--bg-recessed)] border border-[var(--line-subtle)] p-3.5 max-h-52 overflow-y-auto flex flex-wrap gap-1.5 leading-relaxed">
                      {primary.tokens.length === 0 ? (
                        <span className="text-xs text-[var(--ink-tertiary)]">
                          Enter email text on the left to inspect live token and convolutional activations.
                        </span>
                      ) : (
                        primary.tokens.map((t) => {
                          const inHoveredPhrase =
                            hoveredPhraseRange !== null &&
                            t.index >= hoveredPhraseRange[0] &&
                            t.index <= hoveredPhraseRange[1];
                          const isPinned = selectedTokenIdx === t.index;

                          let pillClass =
                            'bg-white/[0.03] text-[var(--ink-secondary)] border-[var(--line-subtle)]';
                          if (t.isCue) {
                            pillClass =
                              'bg-amber-500/20 text-amber-200 border-amber-400/45 font-semibold';
                          } else if (t.totalScore > 0.35) {
                            pillClass = 'bg-rose-500/35 text-rose-100 border-rose-400/60 font-medium';
                          } else if (t.totalScore > 0.1) {
                            pillClass = 'bg-rose-500/16 text-rose-200 border-rose-400/35';
                          } else if (t.totalScore < -0.35) {
                            pillClass =
                              'bg-emerald-500/35 text-emerald-100 border-emerald-400/60 font-medium';
                          } else if (t.totalScore < -0.1) {
                            pillClass =
                              'bg-emerald-500/16 text-emerald-200 border-emerald-400/35';
                          }

                          return (
                            <button
                              key={t.index}
                              type="button"
                              onClick={() =>
                                setSelectedTokenIdx((prev) => (prev === t.index ? null : t.index))
                              }
                              className={`tactile-btn px-1.5 py-0.5 rounded text-xs font-mono border cursor-pointer ${pillClass} ${
                                inHoveredPhrase || isPinned
                                  ? 'ring-2 ring-sky-400 text-white z-10'
                                  : ''
                              }`}
                            >
                              {t.token}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* GlobalMaxPooling1D Phrase Detectors */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1 border-t border-[var(--line-subtle)]">
                    <div>
                      <div className="text-xs font-semibold text-rose-300 mb-2.5 flex items-center justify-between">
                        <span>Top Phishing Phrase Activations</span>
                        <span className="font-mono text-[10px] text-[var(--ink-tertiary)]">
                          Hover or focus to highlight
                        </span>
                      </div>
                      {primary.topPhishingPhrases.length === 0 ? (
                        <p className="text-xs text-[var(--ink-tertiary)]">
                          No high-weight phishing phrases triggered in this window.
                        </p>
                      ) : (
                        <div className="divide-y divide-[var(--line-subtle)] border border-rose-500/20 rounded-xl overflow-hidden bg-[var(--bg-recessed)]">
                          {primary.topPhishingPhrases.map((p) => (
                            <button
                              key={`${p.phrase}_${p.startIndex}`}
                              type="button"
                              onMouseEnter={() => setHoveredPhraseRange([p.startIndex, p.endIndex])}
                              onMouseLeave={() => setHoveredPhraseRange(null)}
                              onFocus={() => setHoveredPhraseRange([p.startIndex, p.endIndex])}
                              onBlur={() => setHoveredPhraseRange(null)}
                              onClick={() => setHoveredPhraseRange([p.startIndex, p.endIndex])}
                              className="tactile-btn w-full text-left flex items-center justify-between gap-2 px-3 py-2 hover:bg-rose-500/12 text-xs cursor-pointer"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-200 font-mono text-[10px] shrink-0">
                                  k={p.kernelSize}
                                </span>
                                <span className="font-mono text-[var(--ink-primary)] truncate">
                                  &ldquo;{p.phrase}&rdquo;
                                </span>
                              </div>
                              <span className="font-mono text-rose-300 font-semibold shrink-0 tabular-nums">
                                +{p.weight.toFixed(2)}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <div className="text-xs font-semibold text-emerald-300 mb-2.5 flex items-center justify-between">
                        <span>Top Legitimate Phrase Signals</span>
                        <span className="font-mono text-[10px] text-[var(--ink-tertiary)]">
                          Hover or focus to highlight
                        </span>
                      </div>
                      {primary.topLegitPhrases.length === 0 ? (
                        <p className="text-xs text-[var(--ink-tertiary)]">
                          No strong legitimate multi-word phrases triggered in this window.
                        </p>
                      ) : (
                        <div className="divide-y divide-[var(--line-subtle)] border border-emerald-500/20 rounded-xl overflow-hidden bg-[var(--bg-recessed)]">
                          {primary.topLegitPhrases.map((p) => (
                            <button
                              key={`${p.phrase}_${p.startIndex}`}
                              type="button"
                              onMouseEnter={() => setHoveredPhraseRange([p.startIndex, p.endIndex])}
                              onMouseLeave={() => setHoveredPhraseRange(null)}
                              onFocus={() => setHoveredPhraseRange([p.startIndex, p.endIndex])}
                              onBlur={() => setHoveredPhraseRange(null)}
                              onClick={() => setHoveredPhraseRange([p.startIndex, p.endIndex])}
                              className="tactile-btn w-full text-left flex items-center justify-between gap-2 px-3 py-2 hover:bg-emerald-500/12 text-xs cursor-pointer"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-200 font-mono text-[10px] shrink-0">
                                  k={p.kernelSize}
                                </span>
                                <span className="font-mono text-[var(--ink-primary)] truncate">
                                  &ldquo;{p.phrase}&rdquo;
                                </span>
                              </div>
                              <span className="font-mono text-emerald-300 font-semibold shrink-0 tabular-nums">
                                {p.weight.toFixed(2)}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* SUB-TAB 2: PREPROCESSING & CUE-TOKEN WINDOW DISPLACEMENT */}
              {xrayTab === 'pipeline' && (
                <div className="space-y-4">
                  <div className="rounded-xl bg-[var(--bg-recessed)] border border-[var(--line-subtle)] p-3.5">
                    <div className="text-xs font-semibold text-sky-300 mb-1.5 font-mono">
                      1. Sanitized Output — clean_text(subject, body)
                    </div>
                    <p className="text-xs font-mono text-[var(--ink-secondary)] max-h-28 overflow-y-auto leading-relaxed">
                      {analysis.diagnostics.cleanedText || '(empty)'}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[var(--bg-recessed)] border border-amber-400/25 overflow-hidden">
                    <div className="p-4 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-xs font-semibold text-amber-300">
                          2. Why Experiment 2 (Cue Tokens) Scored Lower (0.9878 vs 0.9895)
                        </h4>
                        <span className="text-[11px] font-mono text-[var(--ink-tertiary)]">
                          MAX_LEN = 200 Budget
                        </span>
                      </div>
                      <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                        With <code className="font-mono text-amber-300">cues=True</code>, masked URLs,
                        emails, numbers, currency symbols (<code className="font-mono">$£€</code>), and
                        exclamation marks (<code className="font-mono">!</code>) occupy explicit slots.
                        In this message,{' '}
                        <strong className="font-mono text-amber-300">{totalCuesInExp2}</strong> of the
                        200 receptive slots are consumed by cue tokens:
                      </p>

                      {analysis.displacedWordsByCues.length > 0 ? (
                        <div className="rounded-lg bg-amber-500/10 border border-amber-400/30 p-2.5 text-xs text-amber-100">
                          <span className="font-semibold">
                            Words Displaced Out of 200-Token Window ({analysis.displacedWordsByCues.length}):{' '}
                          </span>
                          <span className="font-mono text-amber-200">
                            {analysis.displacedWordsByCues.join(', ')}
                          </span>
                        </div>
                      ) : (
                        <p className="text-[11px] text-[var(--ink-tertiary)]">
                          This email fits inside 200 tokens even with cues enabled. Paste a 200+ word
                          message to observe cue tokens pushing trailing words out of the window.
                        </p>
                      )}
                    </div>

                    <div className="border-t border-[var(--line-subtle)] grid grid-cols-5 divide-x divide-[var(--line-subtle)] text-center bg-[#06090F]">
                      {Object.entries(analysis.exp2.cueBreakdown).map(([cue, count]) => (
                        <div key={cue} className="py-2.5 px-1">
                          <div className="font-mono text-sm font-bold text-amber-300 tabular-nums">
                            {count}
                          </div>
                          <div className="font-mono text-[10px] text-[var(--ink-tertiary)] truncate">
                            {cue}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* SUB-TAB 3: 200-INTEGER ENCODED TENSOR */}
              {xrayTab === 'tensor' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[var(--ink-secondary)] font-medium">
                      Encoded Input Tensor <code className="font-mono text-sky-300">X ∈ ℤ¹ˣ²⁰⁰</code> (
                      {primary.cues ? 'vocab_cues.json' : 'vocab_plain.json'})
                    </span>
                    <div className="flex items-center gap-3 font-mono text-[11px] text-[var(--ink-tertiary)] tabular-nums">
                      <span>Known: {primary.tokens.length - primary.unkCount}</span>
                      <span className="text-rose-300">&lt;unk&gt; (1): {primary.unkCount}</span>
                      <span>&lt;pad&gt; (0): {primary.padCount}</span>
                    </div>
                  </div>

                  <div className="px-3 py-2 rounded-lg bg-[var(--bg-recessed)] border border-[var(--line-subtle)] text-xs font-mono text-[var(--ink-secondary)] flex items-center justify-between min-h-[36px]">
                    {selectedTokenIdx !== null ? (
                      <>
                        <span>
                          Slot [{selectedTokenIdx}] →{' '}
                          <strong className="text-sky-300">
                            {selectedTokenIdx < primary.tokens.length
                              ? `"${primary.tokens[selectedTokenIdx].token}"`
                              : '"<pad>"'}
                          </strong>
                        </span>
                        <span className="text-[var(--ink-primary)] tabular-nums">
                          Vocab ID: {primary.sequence[selectedTokenIdx]}
                        </span>
                      </>
                    ) : (
                      <span className="text-[var(--ink-tertiary)]">
                        Hover, focus, or tap any cell in the 20×10 tensor to inspect its token mapping.
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-10 sm:grid-cols-20 gap-1 p-3 rounded-xl bg-[var(--bg-recessed)] border border-[var(--line-subtle)]">
                    {primary.sequence.map((id, idx) => {
                      const isPad = id === 0;
                      const isUnk = id === 1;
                      const isCue = idx < primary.tokens.length && primary.tokens[idx].isCue;
                      const activeCell = selectedTokenIdx === idx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onMouseEnter={() => setSelectedTokenIdx(idx)}
                          onFocus={() => setSelectedTokenIdx(idx)}
                          onClick={() => setSelectedTokenIdx(idx)}
                          className={`tactile-btn h-7 rounded flex items-center justify-center font-mono text-[10px] tabular-nums border cursor-pointer ${
                            activeCell ? 'ring-1 ring-sky-300 z-10' : ''
                          } ${
                            isPad
                              ? 'bg-[#0A0E17] text-[#3E4C63] border-white/[0.03]'
                              : isUnk
                              ? 'bg-rose-500/20 text-rose-300 border-rose-400/40'
                              : isCue
                              ? 'bg-amber-500/20 text-amber-300 border-amber-400/40'
                              : 'bg-sky-500/10 text-sky-200 border-sky-500/25'
                          }`}
                        >
                          {id}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </FlashlightFrame>
        </div>
      </div>
    </div>
  );
};
