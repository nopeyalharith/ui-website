/* Real TextCNN inference in the browser. Nothing here is simulated.
 *
 * AFTER TRAINING IS COMPLETE:
 *  1. In the ML repo: python spam_detector.py   (full run, SEEDS = [0,1,2])
 *  2. In the ML repo: python <this repo>/scripts/export_model.py <this repo>/public/model
 *  3. Here: npm run dev. The "model not ready" notice should disappear.
 *     A "preprocessing mismatch" error means preprocessing.ts differs from preprocessing.py: fix the .ts file.
 *  4. Test the three demo cases (normal, unseen, invalid), then commit public/model and push.
 *  5. Screenshot the results for the report, and update the old numbers in the ML README and docstring.
 */
import { cleanText, tokenize, encodeTokens, MAX_LEN } from './preprocessing';

export type Metrics = Record<'accuracy' | 'precision' | 'recall' | 'f1' | 'roc_auc' | 'false_alarm', number>;
interface Info {
  cues: boolean; embed: number; filters: number; bias: number;
  vocab: string[]; metrics: Record<string, Metrics>;
  checks: { subject: string; body: string; prob: number }[];
}
export interface Model { info: Info; ids: Map<string, number>; w: Float32Array[] }

export async function loadModel(): Promise<Model | null> {
  const base = `${import.meta.env.BASE_URL}model/`;
  const res = await fetch(`${base}model.json`);
  if (!res.ok || !res.headers.get('content-type')?.includes('json')) return null; // not exported yet
  const info: Info = await res.json();
  const bin = await fetch(`${base}weights.bin`);
  if (!bin.ok) throw new Error('weights.bin is missing. Run the export script again.');
  const all = new Float32Array(await bin.arrayBuffer());
  const { embed: E, filters: F, vocab } = info;
  // Order: embedding, then (kernel, bias) for k = 3, 4, 5, then the output kernel
  const sizes = [20000 * E, 3 * E * F, F, 4 * E * F, F, 5 * E * F, F, 3 * F];
  let at = 0;
  const w = sizes.map((n) => all.subarray(at, (at += n)));
  if (at !== all.length) throw new Error('Model files do not match. Run the export script again.');
  const model = { info, ids: new Map(vocab.map((t, i) => [t, i])), w };
  for (const c of info.checks) {
    if (Math.abs(predict(model, c.subject, c.body).prob - c.prob) > 0.001)
      throw new Error('Preprocessing mismatch between the website and Python.');
  }
  return model;
}

// Runs the CNN and records how much each phrase added to (or took from) the spam logit
function score({ info, ids, w }: Model, tokens: string[]) {
  const { embed: E, filters: F } = info;
  const { sequence } = encodeTokens(tokens, ids, MAX_LEN);
  let logit = info.bias;
  const phrases = new Map<string, number>();
  [3, 4, 5].forEach((k, n) => {
    const kernel = w[1 + n * 2], bias = w[2 + n * 2];
    for (let f = 0; f < F; f++) {
      let best = 0, pos = -1;
      for (let i = 0; i <= MAX_LEN - k; i++) {
        let s = bias[f];
        for (let j = 0; j < k; j++) {
          const row = sequence[i + j] * E;
          for (let d = 0; d < E; d++) s += w[0][row + d] * kernel[(j * E + d) * F + f];
        }
        if (s > best) { best = s; pos = i; }
      }
      const push = best * w[7][n * F + f];
      logit += push;
      const text = pos < 0 ? '' : tokens.slice(pos, pos + k).join(' ');
      if (text) phrases.set(text, (phrases.get(text) ?? 0) + push);
    }
  });
  return { prob: 1 / (1 + Math.exp(-logit)), phrases };
}

export interface Factor { text: string; push: number; without: number }

export function predict(model: Model, subject: string, body: string) {
  const tokens = tokenize(cleanText(subject, body), model.info.cues);
  const { prob, phrases } = score(model, tokens);
  // "without" is the real model output after deleting that phrase from the email
  const explain = ([text, push]: [string, number]): Factor => {
    const rest = ` ${tokens.join(' ')} `.split(` ${text} `).join(' ').trim().split(' ');
    return { text, push, without: score(model, rest).prob };
  };
  const ranked = [...phrases].sort((a, b) => b[1] - a[1]);
  return {
    prob, words: tokens.length,
    spam: ranked.filter(([, v]) => v > 0).slice(0, 3).map(explain),
    legit: ranked.filter(([, v]) => v < 0).slice(-3).reverse().map(explain),
  };
}
