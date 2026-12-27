import rawWeights from '../data/modelWeights.json';
import {
  cleanTextWithDiagnostics,
  CUE_TOKENS,
  encodeTokens,
  MAX_LEN,
  tokenize,
  type CleaningDiagnostics,
} from './preprocessing';

interface RawModelSpec {
  name: string;
  cues: boolean;
  ngramSizes: number[];
  bias: number;
  uni: Record<string, number>;
  ng: Record<string, number>;
}

interface WeightsBundle {
  meta: {
    maxLen: number;
    maxChars: number;
    vocabSize: number;
    trainedOnRows: number;
  };
  vocabPlain: string[];
  vocabCues: string[];
  models: {
    baseline: RawModelSpec;
    exp1: RawModelSpec;
    exp2: RawModelSpec;
  };
}

const bundle = rawWeights as unknown as WeightsBundle;

const vocabPlainMap = new Map<string, number>();
bundle.vocabPlain.forEach((word, idx) => {
  if (word) vocabPlainMap.set(word, idx);
});

const vocabCuesMap = new Map<string, number>();
bundle.vocabCues.forEach((word, idx) => {
  if (word) vocabCuesMap.set(word, idx);
});

export interface PhraseActivation {
  phrase: string;
  kernelSize: number;
  weight: number;
  startIndex: number;
  endIndex: number;
}

export interface TokenSaliency {
  index: number;
  token: string;
  vocabId: number;
  isCue: boolean;
  isUnk: boolean;
  uniWeight: number;
  phraseContribution: number;
  totalScore: number;
}

export interface ModelPrediction {
  id: 'baseline' | 'exp1' | 'exp2';
  name: string;
  cues: boolean;
  logit: number;
  probability: number;
  isPhishing: boolean;
  topPhishingPhrases: PhraseActivation[];
  topLegitPhrases: PhraseActivation[];
  tokens: TokenSaliency[];
  sequence: number[];
  totalTokenCount: number;
  truncatedTokens: string[];
  unkCount: number;
  padCount: number;
  cueBreakdown: Record<string, number>;
}

export interface FullEmailAnalysis {
  diagnostics: CleaningDiagnostics;
  threshold: number;
  tooShortWarning: boolean;
  baseline: ModelPrediction;
  exp1: ModelPrediction;
  exp2: ModelPrediction;
  displacedWordsByCues: string[];
  inferenceMs: number;
}

function sigmoid(z: number): number {
  if (z >= 0) {
    const ez = Math.exp(-z);
    return 1 / (1 + ez);
  }
  const ez = Math.exp(z);
  return ez / (1 + ez);
}

function runSingleModel(
  id: 'baseline' | 'exp1' | 'exp2',
  spec: RawModelSpec,
  cleanedText: string,
  threshold: number
): ModelPrediction {
  const vocabMap = spec.cues ? vocabCuesMap : vocabPlainMap;
  const allTokens = tokenize(cleanedText, spec.cues);
  const { sequence, windowTokens, truncatedTokens, unkCount, padCount } = encodeTokens(
    allTokens,
    vocabMap,
    MAX_LEN
  );

  let logit = spec.bias;
  const seenUni = new Set<string>();
  for (const tok of windowTokens) {
    if (!seenUni.has(tok)) {
      seenUni.add(tok);
      const w = spec.uni[tok];
      if (w !== undefined) logit += w;
    }
  }

  // Max-pooled Conv1D phrase activations across kernel sizes (3, 4, 5) or (2, 3)
  const seenNg = new Map<string, PhraseActivation>();
  const perTokenPhraseContrib = new Array<number>(windowTokens.length).fill(0);

  for (const k of spec.ngramSizes) {
    if (windowTokens.length >= k) {
      for (let i = 0; i <= windowTokens.length - k; i++) {
        const phrase = windowTokens.slice(i, i + k).join(' ');
        const w = spec.ng[phrase];
        if (w !== undefined) {
          if (!seenNg.has(phrase)) {
            seenNg.set(phrase, {
              phrase,
              kernelSize: k,
              weight: w,
              startIndex: i,
              endIndex: i + k - 1,
            });
            logit += w;
          }
          const share = w / k;
          for (let j = i; j < i + k; j++) {
            perTokenPhraseContrib[j] += share;
          }
        }
      }
    }
  }

  const allPhrases = Array.from(seenNg.values());
  const topPhishingPhrases = allPhrases
    .filter((p) => p.weight > 0)
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 8);
  const topLegitPhrases = allPhrases
    .filter((p) => p.weight < 0)
    .sort((a, b) => a.weight - b.weight)
    .slice(0, 8);

  const cueBreakdown: Record<string, number> = {
    urltoken: 0,
    emailtoken: 0,
    numtoken: 0,
    moneytoken: 0,
    exclaimtoken: 0,
  };

  const tokens: TokenSaliency[] = windowTokens.map((tok, idx) => {
    const isCue = CUE_TOKENS.has(tok);
    if (isCue) {
      cueBreakdown[tok] = (cueBreakdown[tok] ?? 0) + 1;
    }
    const vocabId = sequence[idx];
    const uniW = spec.uni[tok] ?? 0;
    const phraseC = perTokenPhraseContrib[idx];
    return {
      index: idx,
      token: tok,
      vocabId,
      isCue,
      isUnk: vocabId === 1,
      uniWeight: uniW,
      phraseContribution: phraseC,
      totalScore: uniW + phraseC,
    };
  });

  const probability = sigmoid(logit);

  return {
    id,
    name: spec.name,
    cues: spec.cues,
    logit,
    probability,
    isPhishing: probability > threshold,
    topPhishingPhrases,
    topLegitPhrases,
    tokens,
    sequence,
    totalTokenCount: allTokens.length,
    truncatedTokens,
    unkCount,
    padCount,
    cueBreakdown,
  };
}

export function analyzeEmail(
  subject: string,
  body: string,
  threshold = 0.5
): FullEmailAnalysis {
  const t0 = performance.now();
  const diagnostics = cleanTextWithDiagnostics(subject, body);
  const baseline = runSingleModel(
    'baseline',
    bundle.models.baseline,
    diagnostics.cleanedText,
    threshold
  );
  const exp1 = runSingleModel('exp1', bundle.models.exp1, diagnostics.cleanedText, threshold);
  const exp2 = runSingleModel('exp2', bundle.models.exp2, diagnostics.cleanedText, threshold);

  // Words that fit inside Baseline's 200-word window, but got pushed past index 200 in Exp 2 due to cue tokens!
  const exp2NonCueCountInWindow = exp2.tokens.filter((t) => !t.isCue).length;
  const displacedWordsByCues =
    baseline.tokens.length > exp2NonCueCountInWindow
      ? baseline.tokens.slice(exp2NonCueCountInWindow).map((t) => t.token)
      : [];

  const inferenceMs = Math.max(0.1, Number((performance.now() - t0).toFixed(2)));

  return {
    diagnostics,
    threshold,
    tooShortWarning: baseline.totalTokenCount < 3,
    baseline,
    exp1,
    exp2,
    displacedWordsByCues,
    inferenceMs,
  };
}
