import React, { useMemo, useState } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  Sparkles,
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
} from 'lucide-react';
import { analyzeEmail, type ModelPrediction } from '../engine/inference';
import datasetStats from '../data/datasetStats.json';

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

const OBFUSCATED_DEMO: SamplePreset = {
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
  externalPreset?: { subject: string; body: string; note?: string; source?: string; label?: number } | null;
}

export const LiveScanner: React.FC<LiveScannerProps> = ({ externalPreset }) => {
  const presets: SamplePreset[] = useMemo(() => {
    return [OBFUSCATED_DEMO, ...(datasetStats.samples as SamplePreset[])];
  }, []);

  const [selectedPresetId, setSelectedPresetId] = useState<string>(OBFUSCATED_DEMO.id);
  const [subject, setSubject] = useState<string>(OBFUSCATED_DEMO.subject ?? '');
  const [body, setBody] = useState<string>(OBFUSCATED_DEMO.text);
  const [activeNote, setActiveNote] = useState<string>(OBFUSCATED_DEMO.note);
  const [groundTruth, setGroundTruth] = useState<{ source: string; label: number } | null>({
    source: OBFUSCATED_DEMO.source,
    label: OBFUSCATED_DEMO.label,
  });

  const [threshold, setThreshold] = useState<number>(0.5);
  const [inspectedModel, setInspectedModel] = useState<'baseline' | 'exp1' | 'exp2'>('baseline');
  const [xrayTab, setXrayTab] = useState<'saliency' | 'pipeline' | 'tensor'>('saliency');
  const [hoveredPhraseRange, setHoveredPhraseRange] = useState<[number, number] | null>(null);
  const [hoveredTokenIdx, setHoveredTokenIdx] = useState<number | null>(null);

  // Sync if user clicked "Send to Scanner" from Dataset Explorer
  React.useEffect(() => {
    if (externalPreset) {
      setSubject(externalPreset.subject);
      setBody(externalPreset.body);
      setActiveNote(externalPreset.note ?? 'Loaded from Dataset Explorer');
      setSelectedPresetId('custom');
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

  const currentModel: ModelPrediction = analysis[inspectedModel];
  const primary = currentModel;
  const pct = (primary.probability * 100).toFixed(1);

  const totalCuesInExp2 = Object.values(analysis.exp2.cueBreakdown).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-6">
      {/* Sample Email Preset Strip */}
      <div className="rounded-2xl bg-slate-900/70 border border-white/[0.08] p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-sky-400" />
            <h2 className="font-display text-sm font-semibold text-white">
              Authentic Corpus & Obfuscation Presets
            </h2>
            <span className="text-xs text-slate-400 hidden md:inline">
              — Click any real sample from the 6 datasets or type your own email below
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400">
            <Zap className="w-3.5 h-3.5 text-emerald-400" />
            <span>Inference latency: {analysis.inferenceMs} ms</span>
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1.5">
          {presets.map((p) => {
            const selected = selectedPresetId === p.id;
            const isSpam = p.label === 1;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectPreset(p)}
                className={`shrink-0 text-left px-3 py-2 rounded-xl border transition-all cursor-pointer max-w-[230px] ${
                  selected
                    ? isSpam
                      ? 'bg-rose-500/15 border-rose-400/50 text-white shadow-md shadow-rose-950/30'
                      : 'bg-emerald-500/15 border-emerald-400/50 text-white shadow-md shadow-emerald-950/30'
                    : 'bg-slate-950/60 border-white/[0.07] text-slate-300 hover:border-white/20 hover:bg-slate-900'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span
                    className={`text-[10px] font-mono font-semibold uppercase px-1.5 py-0.5 rounded whitespace-nowrap shrink-0 ${
                      isSpam
                        ? 'bg-rose-500/20 text-rose-300'
                        : 'bg-emerald-500/20 text-emerald-300'
                    }`}
                  >
                    {isSpam ? 'Phish (1)' : 'Legit (0)'}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400 truncate">{p.source}</span>
                </div>
                <div className="text-xs font-medium truncate">{p.title}</div>
              </button>
            );
          })}
        </div>

        {activeNote && (
          <div className="mt-2.5 flex items-start gap-2 px-3 py-2 rounded-xl bg-sky-500/[0.07] border border-sky-400/20 text-xs text-slate-300">
            <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              <span className="font-semibold text-sky-200">Sample Context: </span>
              {activeNote}
            </div>
          </div>
        )}
      </div>

      {/* Main Split Grid: Left Input Editor | Right Neural Verdict & X-Ray */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: Email Input & Preprocessing Injectors (5 cols) */}
        <div className="lg:col-span-5 rounded-2xl bg-slate-900/75 border border-white/[0.08] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-white">
              Email Input Stream
            </h3>
            <button
              type="button"
              onClick={() => {
                setSubject('');
                setBody('');
                setSelectedPresetId('custom');
                setActiveNote('');
                setGroundTruth(null);
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs text-slate-400 hover:text-white bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.07] transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>

          {/* Obfuscation Test Injectors */}
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
              <Wand2 className="w-3 h-3 text-sky-400" />
              <span>Test preprocessing.py Sanitizer Rules:</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => injectSnippet('mime')}
                className="px-2.5 py-1 rounded-lg text-[11px] font-mono bg-slate-950 hover:bg-slate-800 text-sky-300 border border-sky-500/25 transition-colors cursor-pointer"
              >
                + MIME =?UTF-8?B?
              </button>
              <button
                type="button"
                onClick={() => injectSnippet('spaced_url')}
                className="px-2.5 py-1 rounded-lg text-[11px] font-mono bg-slate-950 hover:bg-slate-800 text-amber-300 border border-amber-500/25 transition-colors cursor-pointer"
              >
                + Spaced URL
              </button>
              <button
                type="button"
                onClick={() => injectSnippet('html_link')}
                className="px-2.5 py-1 rounded-lg text-[11px] font-mono bg-slate-950 hover:bg-slate-800 text-emerald-300 border border-emerald-500/25 transition-colors cursor-pointer"
              >
                + HTML &lt;a href&gt;
              </button>
              <button
                type="button"
                onClick={() => injectSnippet('urgency')}
                className="px-2.5 py-1 rounded-lg text-[11px] font-mono bg-slate-950 hover:bg-slate-800 text-rose-300 border border-rose-500/25 transition-colors cursor-pointer"
              >
                + $2.5M / Urgency
              </button>
            </div>
          </div>

          {/* Subject Line */}
          <div>
            <label
              htmlFor="email-subject"
              className="block text-xs font-medium text-slate-300 mb-1.5"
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
              className="w-full rounded-xl bg-slate-950/90 border border-white/[0.1] focus:border-sky-400 focus:outline-none px-3.5 py-2.5 text-sm text-white placeholder:text-slate-600 font-mono"
            />
          </div>

          {/* Email Body */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <label htmlFor="email-body" className="font-medium text-slate-300">
                Email Body (Raw Text or HTML)
              </label>
              <span className="font-mono text-[11px] text-slate-400 tabular-nums">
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
              placeholder="Paste any raw email body, HTML markup, or mailing-list message here..."
              className="w-full rounded-xl bg-slate-950/90 border border-white/[0.1] focus:border-sky-400 focus:outline-none p-3.5 text-xs sm:text-sm text-slate-200 placeholder:text-slate-600 font-mono leading-relaxed resize-y"
            />
          </div>

          {/* Live Sanitization Telemetry Badges */}
          <div className="pt-1 border-t border-white/[0.07]">
            <div className="text-[11px] font-mono text-slate-400 mb-2">
              Live <code className="text-sky-300">clean_text()</code> Sanitization Telemetry:
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-slate-950/80 border border-white/[0.06] py-2 px-2">
                <div className="font-mono text-sm font-bold text-amber-300 tabular-nums">
                  {analysis.diagnostics.urlsMasked}
                </div>
                <div className="text-[10px] text-slate-400">URLs Masked</div>
              </div>
              <div className="rounded-xl bg-slate-950/80 border border-white/[0.06] py-2 px-2">
                <div className="font-mono text-sm font-bold text-sky-300 tabular-nums">
                  {analysis.diagnostics.emailsMasked}
                </div>
                <div className="text-[10px] text-slate-400">Emails Masked</div>
              </div>
              <div className="rounded-xl bg-slate-950/80 border border-white/[0.06] py-2 px-2">
                <div className="font-mono text-sm font-bold text-emerald-300 tabular-nums">
                  {analysis.diagnostics.htmlTagsStripped + analysis.diagnostics.mimeWordsDecoded}
                </div>
                <div className="text-[10px] text-slate-400">HTML / MIME</div>
              </div>
            </div>
          </div>

          {/* Pipeline Edge Warnings (matching notebook constraints) */}
          {analysis.tooShortWarning && (
            <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-400/30 text-xs text-amber-200">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                Fewer than 3 plain words detected (<code className="font-mono">at_least_3_words</code>{' '}
                filter in <code className="font-mono">01_data_preparation.ipynb</code> drops &lt;3-word rows).
              </span>
            </div>
          )}

          {primary.truncatedTokens.length > 0 && (
            <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl bg-slate-950/90 border border-white/[0.09] text-xs text-slate-300">
              <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-white">200-Word Window Limit: </span>
                Model reads first <span className="font-mono text-sky-300">200</span> of{' '}
                <span className="font-mono">{primary.totalTokenCount}</span> tokens (
                {Math.round((200 / primary.totalTokenCount) * 100)}%);{' '}
                <span className="font-mono text-amber-300">{primary.truncatedTokens.length}</span>{' '}
                trailing tokens are truncated.
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: Live Verdict, 3-Model Comparison & Neural X-Ray (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {/* Primary Verdict Card */}
          <div
            className={`rounded-2xl border p-5 transition-all ${
              primary.isPhishing
                ? 'bg-gradient-to-br from-rose-950/45 via-slate-900/90 to-slate-900/90 border-rose-500/35'
                : 'bg-gradient-to-br from-emerald-950/45 via-slate-900/90 to-slate-900/90 border-emerald-500/35'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${
                    primary.isPhishing
                      ? 'bg-rose-500/20 border-rose-400/40 text-rose-300'
                      : 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                  }`}
                >
                  {primary.isPhishing ? (
                    <ShieldAlert className="w-6 h-6" />
                  ) : (
                    <ShieldCheck className="w-6 h-6" />
                  )}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
                      {primary.name}
                    </span>
                    {groundTruth && (
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono border ${
                          Number(primary.isPhishing) === groundTruth.label
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                            : 'bg-amber-500/15 text-amber-300 border-amber-400/30'
                        }`}
                      >
                        {Number(primary.isPhishing) === groundTruth.label
                          ? `✓ Matches ${groundTruth.source} Label (${groundTruth.label})`
                          : `⚠ Domain-Shift Mismatch vs ${groundTruth.source} Label (${groundTruth.label})`}
                      </span>
                    )}
                  </div>
                  <h3
                    className={`font-display text-2xl sm:text-3xl font-bold mt-0.5 ${
                      primary.isPhishing ? 'text-rose-300' : 'text-emerald-300'
                    }`}
                  >
                    {primary.isPhishing ? 'PHISHING / SPAM (1)' : 'LEGITIMATE EMAIL (0)'}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5 font-mono">
                    Sigmoid P(spam) = {primary.probability.toFixed(4)} · Logit z ={' '}
                    {primary.logit >= 0 ? `+${primary.logit.toFixed(2)}` : primary.logit.toFixed(2)}{' '}
                    · Decision τ = {threshold.toFixed(2)}
                  </p>
                </div>
              </div>

              {/* Big Probability Readout */}
              <div className="sm:text-right shrink-0">
                <div className="text-[11px] font-mono uppercase text-slate-400">
                  Spam Probability
                </div>
                <div
                  className={`font-mono text-3xl sm:text-4xl font-bold tabular-nums ${
                    primary.isPhishing ? 'text-rose-300' : 'text-emerald-300'
                  }`}
                >
                  {pct}%
                </div>
              </div>
            </div>

            {/* Probability Bar with Draggable Threshold Marker */}
            <div className="mt-4">
              <div className="relative h-3 rounded-full bg-slate-950/90 border border-white/[0.08] overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 rounded-full ${
                    primary.isPhishing
                      ? 'bg-gradient-to-r from-amber-500 via-rose-500 to-rose-400'
                      : 'bg-gradient-to-r from-emerald-500 to-teal-400'
                  }`}
                  style={{ width: `${Math.max(1.5, primary.probability * 100)}%` }}
                />
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_8px_#fff]"
                  style={{ left: `${threshold * 100}%` }}
                  title={`Threshold τ = ${threshold.toFixed(2)}`}
                />
              </div>

              {/* Interactive Threshold Control */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/[0.07]">
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <Sliders className="w-3.5 h-3.5 text-sky-400" />
                  <span>Sigmoid Threshold (τ):</span>
                  <span className="font-mono font-semibold text-sky-300 tabular-nums">
                    {threshold.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 flex-1 max-w-xs">
                  <input
                    type="range"
                    min={0.1}
                    max={0.95}
                    step={0.05}
                    value={threshold}
                    onChange={(e) => setThreshold(Number(e.target.value))}
                    aria-label="Sigmoid classification threshold"
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                  {threshold !== 0.5 && (
                    <button
                      type="button"
                      onClick={() => setThreshold(0.5)}
                      className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-400 hover:text-white cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>0.50</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 3 Controlled Experiment Live Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(
              [
                {
                  key: 'baseline',
                  badge: '★ Final Model',
                  sub: 'Conv1D(k=3,4,5) · Letters only',
                  pred: analysis.baseline,
                },
                {
                  key: 'exp1',
                  badge: 'Exp 1 · Arch',
                  sub: 'BiLSTM Sequential · Letters only',
                  pred: analysis.exp1,
                },
                {
                  key: 'exp2',
                  badge: 'Exp 2 · Cues',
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
                  onClick={() => setInspectedModel(item.key)}
                  className={`text-left rounded-2xl p-3.5 border transition-all cursor-pointer ${
                    active
                      ? 'bg-sky-500/12 border-sky-400/60 shadow-lg shadow-sky-950/30'
                      : 'bg-slate-900/70 border-white/[0.07] hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span
                      className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full ${
                        item.key === 'baseline'
                          ? 'bg-sky-500/20 text-sky-300'
                          : 'bg-white/[0.06] text-slate-300'
                      }`}
                    >
                      {item.badge}
                    </span>
                    {active && <Check className="w-3.5 h-3.5 text-sky-400" />}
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
                      className={`text-[11px] font-mono font-semibold ${
                        item.pred.isPhishing ? 'text-rose-400' : 'text-emerald-400'
                      }`}
                    >
                      {item.pred.isPhishing ? 'SPAM (1)' : 'LEGIT (0)'}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1 truncate">{item.sub}</div>
                </button>
              );
            })}
          </div>

          {/* Deep X-Ray Inspector Card */}
          <div className="rounded-2xl bg-slate-900/75 border border-white/[0.08] overflow-hidden">
            {/* Sub-tab header */}
            <div className="flex items-center gap-1 p-2 border-b border-white/[0.07] bg-slate-950/50 overflow-x-auto">
              <button
                type="button"
                onClick={() => setXrayTab('saliency')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  xrayTab === 'saliency'
                    ? 'bg-sky-500/20 text-sky-200 border border-sky-400/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Phrase Filter Saliency (k=3,4,5)</span>
              </button>
              <button
                type="button"
                onClick={() => setXrayTab('pipeline')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  xrayTab === 'pipeline'
                    ? 'bg-sky-500/20 text-sky-200 border border-sky-400/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>Cue-Token Window Trade-Off</span>
              </button>
              <button
                type="button"
                onClick={() => setXrayTab('tensor')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  xrayTab === 'tensor'
                    ? 'bg-sky-500/20 text-sky-200 border border-sky-400/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Binary className="w-3.5 h-3.5" />
                <span>200-Token Integer Tensor</span>
              </button>
            </div>

            <div className="p-5">
              {/* SUB-TAB 1: CONV1D PHRASE SALIENCY */}
              {xrayTab === 'saliency' && (
                <div className="space-y-5">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                      <span className="text-xs font-medium text-slate-300">
                        200-Token Receptive Field Heatmap ({primary.tokens.length} active tokens,{' '}
                        {primary.padCount} <code className="font-mono text-slate-400">&lt;pad&gt;</code>)
                      </span>
                      <div className="flex items-center gap-3 text-[11px] text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500/40 border border-emerald-400/50" />
                          Legit signal
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2.5 h-2.5 rounded-sm bg-rose-500/40 border border-rose-400/50" />
                          Phishing signal
                        </span>
                        {primary.cues && (
                          <span className="inline-flex items-center gap-1">
                            <span className="w-2.5 h-2.5 rounded-sm bg-amber-500/40 border border-amber-400/60" />
                            Cue token
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="rounded-xl bg-slate-950/90 border border-white/[0.07] p-3.5 max-h-52 overflow-y-auto flex flex-wrap gap-1.5 leading-relaxed">
                      {primary.tokens.length === 0 ? (
                        <span className="text-xs text-slate-500 italic">
                          Type an email on the left to inspect live token & phrase activations...
                        </span>
                      ) : (
                        primary.tokens.map((t) => {
                          const inHoveredPhrase =
                            hoveredPhraseRange !== null &&
                            t.index >= hoveredPhraseRange[0] &&
                            t.index <= hoveredPhraseRange[1];
                          let pillClass =
                            'bg-white/[0.03] text-slate-300 border-white/[0.06]';
                          if (t.isCue) {
                            pillClass =
                              'bg-amber-500/20 text-amber-200 border-amber-400/45 font-semibold';
                          } else if (t.totalScore > 0.35) {
                            pillClass = 'bg-rose-500/35 text-rose-100 border-rose-400/60 font-medium';
                          } else if (t.totalScore > 0.1) {
                            pillClass = 'bg-rose-500/15 text-rose-200 border-rose-400/30';
                          } else if (t.totalScore < -0.35) {
                            pillClass =
                              'bg-emerald-500/35 text-emerald-100 border-emerald-400/60 font-medium';
                          } else if (t.totalScore < -0.1) {
                            pillClass =
                              'bg-emerald-500/15 text-emerald-200 border-emerald-400/30';
                          }

                          return (
                            <span
                              key={t.index}
                              title={`#${t.index + 1} "${t.token}" | vocab_id=${t.vocabId}${
                                t.isUnk ? ' (<unk>)' : ''
                              } | contribution=${t.totalScore >= 0 ? '+' : ''}${t.totalScore.toFixed(3)}`}
                              className={`px-1.5 py-0.5 rounded-md text-xs font-mono border transition-all ${pillClass} ${
                                inHoveredPhrase
                                  ? 'ring-2 ring-sky-400 scale-105 z-10'
                                  : ''
                              }`}
                            >
                              {t.token}
                            </span>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Phrase Detectors (GlobalMaxPooling1D winners) */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-xl bg-slate-950/75 border border-rose-500/20 p-3.5">
                      <div className="text-xs font-semibold text-rose-300 mb-2.5 flex items-center justify-between">
                        <span>Top Phishing Phrase Activations</span>
                        <span className="font-mono text-[10px] text-slate-400">Hover to locate</span>
                      </div>
                      {primary.topPhishingPhrases.length === 0 ? (
                        <p className="text-xs text-slate-500 italic">
                          No strong spam/phishing multi-word phrases triggered.
                        </p>
                      ) : (
                        <div className="space-y-1.5">
                          {primary.topPhishingPhrases.map((p) => (
                            <div
                              key={`${p.phrase}_${p.startIndex}`}
                              onMouseEnter={() => setHoveredPhraseRange([p.startIndex, p.endIndex])}
                              onMouseLeave={() => setHoveredPhraseRange(null)}
                              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-rose-500/[0.08] hover:bg-rose-500/20 border border-rose-500/20 text-xs cursor-pointer transition-colors"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="px-1.5 py-0.2 rounded bg-rose-500/25 text-rose-200 font-mono text-[10px] shrink-0">
                                  k={p.kernelSize}
                                </span>
                                <span className="font-mono text-slate-100 truncate">
                                  &ldquo;{p.phrase}&rdquo;
                                </span>
                              </div>
                              <span className="font-mono text-rose-300 font-semibold shrink-0 tabular-nums">
                                +{p.weight.toFixed(2)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="rounded-xl bg-slate-950/75 border border-emerald-500/20 p-3.5">
                      <div className="text-xs font-semibold text-emerald-300 mb-2.5 flex items-center justify-between">
                        <span>Top Legitimate Phrase Signals</span>
                        <span className="font-mono text-[10px] text-slate-400">Hover to locate</span>
                      </div>
                      {primary.topLegitPhrases.length === 0 ? (
                        <p className="text-xs text-slate-500 italic">
                          No strong legitimate multi-word phrases triggered.
                        </p>
                      ) : (
                        <div className="space-y-1.5">
                          {primary.topLegitPhrases.map((p) => (
                            <div
                              key={`${p.phrase}_${p.startIndex}`}
                              onMouseEnter={() => setHoveredPhraseRange([p.startIndex, p.endIndex])}
                              onMouseLeave={() => setHoveredPhraseRange(null)}
                              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-emerald-500/[0.08] hover:bg-emerald-500/20 border border-emerald-500/20 text-xs cursor-pointer transition-colors"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="px-1.5 py-0.2 rounded bg-emerald-500/25 text-emerald-200 font-mono text-[10px] shrink-0">
                                  k={p.kernelSize}
                                </span>
                                <span className="font-mono text-slate-100 truncate">
                                  &ldquo;{p.phrase}&rdquo;
                                </span>
                              </div>
                              <span className="font-mono text-emerald-300 font-semibold shrink-0 tabular-nums">
                                {p.weight.toFixed(2)}
                              </span>
                            </div>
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
                  <div className="rounded-xl bg-slate-950/90 border border-white/[0.07] p-3.5">
                    <div className="text-xs font-semibold text-sky-300 mb-1.5 font-mono">
                      1. clean_text(subject, body) Output
                    </div>
                    <p className="text-xs font-mono text-slate-300 max-h-28 overflow-y-auto leading-relaxed">
                      {analysis.diagnostics.cleanedText || '(empty)'}
                    </p>
                  </div>

                  {/* Visual Proof of Experiment 2 Hypothesis */}
                  <div className="rounded-xl bg-slate-950/90 border border-amber-500/25 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-xs font-semibold text-amber-300">
                        2. Why Experiment 2 (Cue Tokens) Scored Slightly Lower (0.9878 vs 0.9895)
                      </h4>
                      <span className="text-[11px] font-mono text-slate-400">
                        MAX_LEN = 200 Window Budget
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      In Experiment 2 (<code className="font-mono text-amber-300">cues=True</code>),
                      links, addresses, numbers, currency symbols (<code className="font-mono">$£€</code>),
                      and exclamation marks (<code className="font-mono">!</code>) become explicit tokens.
                      In this email,{' '}
                      <span className="font-mono font-bold text-amber-300">{totalCuesInExp2}</span>{' '}
                      of the 200 input slots are consumed by cue tokens:
                    </p>

                    <div className="grid grid-cols-5 gap-2 text-center">
                      {Object.entries(analysis.exp2.cueBreakdown).map(([cue, count]) => (
                        <div
                          key={cue}
                          className="rounded-lg bg-slate-900 border border-white/[0.07] p-2"
                        >
                          <div className="font-mono text-sm font-bold text-amber-300 tabular-nums">
                            {count}
                          </div>
                          <div className="font-mono text-[10px] text-slate-400 truncate">{cue}</div>
                        </div>
                      ))}
                    </div>

                    {analysis.displacedWordsByCues.length > 0 ? (
                      <div className="rounded-lg bg-amber-500/10 border border-amber-400/30 p-2.5 text-xs text-amber-100">
                        <span className="font-semibold">Words Pushed Out of 200-Token Window by Cues ({analysis.displacedWordsByCues.length}): </span>
                        <span className="font-mono text-amber-200">
                          {analysis.displacedWordsByCues.join(', ')}
                        </span>
                      </div>
                    ) : (
                      <div className="text-[11px] text-slate-400 italic">
                        This email fits within 200 tokens even with cue tokens included (paste a longer
                        200+ word email to watch cue tokens displace trailing words!).
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* SUB-TAB 3: 200-INTEGER ENCODED TENSOR */}
              {xrayTab === 'tensor' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-slate-300 font-medium">
                      Encoded Input Vector <code className="font-mono text-sky-300">X ∈ ℤ¹ˣ²⁰⁰</code> (
                      {primary.cues ? 'vocab_cues.json' : 'vocab_plain.json'})
                    </span>
                    <div className="flex items-center gap-3 font-mono text-[11px] text-slate-400">
                      <span>Known: {primary.tokens.length - primary.unkCount}</span>
                      <span className="text-amber-300">&lt;unk&gt; (1): {primary.unkCount}</span>
                      <span className="text-slate-500">&lt;pad&gt; (0): {primary.padCount}</span>
                    </div>
                  </div>

                  {hoveredTokenIdx !== null && (
                    <div className="px-3 py-1.5 rounded-lg bg-sky-500/15 border border-sky-400/30 text-xs font-mono text-sky-200 flex items-center justify-between">
                      <span>
                        Position [{hoveredTokenIdx}] → Token:{' '}
                        <strong>
                          {hoveredTokenIdx < primary.tokens.length
                            ? `"${primary.tokens[hoveredTokenIdx].token}"`
                            : '"<pad>"'}
                        </strong>
                      </span>
                      <span>Vocab ID: {primary.sequence[hoveredTokenIdx]}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-10 sm:grid-cols-20 gap-1 p-3 rounded-xl bg-slate-950/90 border border-white/[0.07]">
                    {primary.sequence.map((id, idx) => {
                      const isPad = id === 0;
                      const isUnk = id === 1;
                      const isCue =
                        idx < primary.tokens.length && primary.tokens[idx].isCue;
                      return (
                        <div
                          key={idx}
                          onMouseEnter={() => setHoveredTokenIdx(idx)}
                          onMouseLeave={() => setHoveredTokenIdx(null)}
                          className={`h-7 rounded flex items-center justify-center font-mono text-[10px] tabular-nums border cursor-default transition-transform hover:scale-110 ${
                            isPad
                              ? 'bg-slate-900/40 text-slate-700 border-white/[0.03]'
                              : isUnk
                              ? 'bg-rose-500/20 text-rose-300 border-rose-400/40'
                              : isCue
                              ? 'bg-amber-500/20 text-amber-300 border-amber-400/40'
                              : 'bg-sky-500/10 text-sky-200 border-sky-500/25'
                          }`}
                        >
                          {id}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
