/**
 * Exact TypeScript port of preprocessing.py from luqmanks/deep-learning-group-project
 * Preserves identical constants, regex transformations, cue-token masks, and 200-token encoding.
 */

export const MAX_CHARS = 20000;
export const MAX_LEN = 200;
export const PAD = 0;
export const UNK = 1;
export const MASKS = new Set(['urltoken', 'emailtoken', 'numtoken']);
export const CUE_TOKENS = new Set([
  'urltoken',
  'emailtoken',
  'numtoken',
  'moneytoken',
  'exclaimtoken',
]);

const TLD = '(?:com|net|org|edu|gov|biz|info|uk|ru|cn|hk|in|de|us|jp|au|ca|fr)\\b';
const HOST =
  '(?:(?:[\\w-]+\\s*\\.\\s*){0,5}?[\\w-]+\\s*\\.\\s*' +
  TLD +
  '(?:\\s*\\.\\s*(?:uk|au|cn|hk|jp)\\b)?|[\\w-]+)';
const PATH = '(?:\\s*/(?:\\s*[\\w%~-]+(?:\\s*[.?=&#_-]\\s*[\\w%~-]+)*)?)*';

// Some spam sources put spaces inside links and email addresses ("http : / / www . site . com / page")
const SPACED_URL = new RegExp(
  '(?:https?\\s*:\\s*/\\s*/\\s*|www\\s*(?:\\.\\s*)+)(?:www\\s*\\.\\s*)?(?:' +
    HOST +
    PATH +
    ')?',
  'gi'
);
const SPACED_EMAIL = new RegExp(
  '\\b[\\w.+-]+\\s*@\\s*(?:[\\w-]+\\s*\\.\\s*){1,4}?' + TLD,
  'gi'
);
const ENCODED_WORD = /=\?([\w-]+)\?([bBqQ])\?([^?\s]*)\?=/g;
const PGP_SIGNATURE = /-----BEGIN PGP SIGNATURE-----[\s\S]*?-----END PGP SIGNATURE-----/g;

function decodeMimeWord(_match: string, _charset: string, encoding: string, payload: string): string {
  try {
    if (encoding.toUpperCase() === 'B') {
      const bin = atob(payload);
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    }
    if (encoding.toUpperCase() === 'Q') {
      const qp = payload.replace(/_/g, ' ').replace(/=([0-9A-Fa-f]{2})/g, (_, hex) =>
        String.fromCharCode(parseInt(hex, 16))
      );
      return qp;
    }
    return ' ';
  } catch {
    return ' ';
  }
}

function decodeQuotedPrintable(input: string): string {
  if (!/=(?:20|3D|\r?\n)/i.test(input)) return input;
  return input
    .replace(/=\r?\n/g, '')
    .replace(/=([0-9A-Fa-f]{2})/g, (_, hex) => {
      try {
        return String.fromCharCode(parseInt(hex, 16));
      } catch {
        return ' ';
      }
    });
}

function unescapeHtmlEntities(input: string): string {
  const entities: Record<string, string> = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
    '&apos;': "'",
    '&nbsp;': ' ',
    '&pound;': '£',
    '&euro;': '€',
    '&dollar;': '$',
  };
  return input
    .replace(/&(amp|lt|gt|quot|#39|apos|nbsp|pound|euro|dollar);/gi, (m) => entities[m.toLowerCase()] ?? m)
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

export interface CleaningDiagnostics {
  rawJoinedLength: number;
  truncatedAt20k: boolean;
  decodedText: string;
  cleanedText: string;
  mimeWordsDecoded: number;
  quotedPrintableDecoded: boolean;
  pgpStripped: number;
  htmlAnchorsExtracted: number;
  htmlTagsStripped: number;
  urlsMasked: number;
  emailsMasked: number;
  base64BlobsStripped: number;
  longNumbersMasked: number;
}

export function decodeEmailCodes(text: string): {
  decoded: string;
  mimeCount: number;
  qpApplied: boolean;
  pgpCount: number;
} {
  let mimeCount = 0;
  let out = text.replace(ENCODED_WORD, (m, cs, enc, pay) => {
    mimeCount++;
    return decodeMimeWord(m, cs, enc, pay);
  });
  const qpApplied = /=(?:20|3D|\r?\n)/i.test(out);
  if (qpApplied) {
    out = decodeQuotedPrintable(out);
  }
  let pgpCount = 0;
  out = out.replace(PGP_SIGNATURE, () => {
    pgpCount++;
    return ' ';
  });
  return { decoded: out, mimeCount, qpApplied, pgpCount };
}

export function cleanTextWithDiagnostics(subject: string, body: string): CleaningDiagnostics {
  const parts = [subject, body].filter((p) => typeof p === 'string' && p.trim().length > 0);
  const joined = parts.join(' ');
  const truncatedAt20k = joined.length > MAX_CHARS;
  const sliced = joined.slice(0, MAX_CHARS);

  const { decoded, mimeCount, qpApplied, pgpCount } = decodeEmailCodes(sliced);
  let text = unescapeHtmlEntities(decoded);

  // Strip <script> and <style> blocks
  text = text.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ');

  // Keep link targets before HTML tags are removed
  let htmlAnchorsExtracted = 0;
  text = text.replace(
    /<a\s[^<>]*?href\s*=\s*["']?((?:https?:\/\/|www\.)[^"'\s<>]+)[^<>]*>/gi,
    (_m, href) => {
      htmlAnchorsExtracted++;
      return ` ${href} `;
    }
  );

  let urlsMasked = 0;
  text = text.replace(/(?:https?:\/\/|www\.)[^\s<>"']+/gi, () => {
    urlsMasked++;
    return ' urltoken ';
  });
  text = text.replace(SPACED_URL, () => {
    urlsMasked++;
    return ' urltoken ';
  });

  let emailsMasked = 0;
  text = text.replace(SPACED_EMAIL, () => {
    emailsMasked++;
    return ' emailtoken ';
  });

  let htmlTagsStripped = 0;
  text = text.replace(/<\/?[A-Za-z!][^<>]{0,500}>/g, () => {
    htmlTagsStripped++;
    return ' ';
  });

  let base64BlobsStripped = 0;
  text = text.replace(/[A-Za-z0-9+/]{40,}={0,2}/g, () => {
    base64BlobsStripped++;
    return ' ';
  });

  // Unreadable control characters
  // eslint-disable-next-line no-control-regex
  text = text.replace(/[\x00-\x08\x0b-\x1f\x7f-\x9f]/g, ' ');

  let longNumbersMasked = 0;
  text = text.replace(/\d{5,}/g, () => {
    longNumbersMasked++;
    return ' numtoken ';
  });

  const cleanedText = text.replace(/\s+/g, ' ').trim();

  return {
    rawJoinedLength: joined.length,
    truncatedAt20k,
    decodedText: decoded.replace(/\s+/g, ' ').trim(),
    cleanedText,
    mimeWordsDecoded: mimeCount,
    quotedPrintableDecoded: qpApplied,
    pgpStripped: pgpCount,
    htmlAnchorsExtracted,
    htmlTagsStripped,
    urlsMasked,
    emailsMasked,
    base64BlobsStripped,
    longNumbersMasked,
  };
}

export function cleanText(subject: string, body: string): string {
  return cleanTextWithDiagnostics(subject, body).cleanedText;
}

export function tokenize(cleanedText: string, cues = false): string[] {
  const lower = cleanedText.toLowerCase();
  if (!cues) {
    const matches = lower.match(/[a-z]+/g) ?? [];
    return matches.filter((t) => !MASKS.has(t));
  }
  const matches = lower.match(/[a-z]+|\d+|[$£€]|!/g) ?? [];
  return matches.map((t) => {
    if (/^\d+$/.test(t)) return 'numtoken';
    if (t === '!') return 'exclaimtoken';
    if (t === '$' || t === '£' || t === '€') return 'moneytoken';
    return t;
  });
}

export function encodeTokens(
  tokens: string[],
  vocabMap: Map<string, number>,
  maxLen = MAX_LEN
): {
  sequence: number[];
  windowTokens: string[];
  truncatedTokens: string[];
  unkCount: number;
  padCount: number;
} {
  const windowTokens = tokens.slice(0, maxLen);
  const truncatedTokens = tokens.slice(maxLen);
  let unkCount = 0;
  const ids = windowTokens.map((t) => {
    const id = vocabMap.get(t);
    if (id === undefined) {
      unkCount++;
      return UNK;
    }
    return id;
  });
  const padCount = Math.max(0, maxLen - ids.length);
  const sequence = ids.concat(new Array(padCount).fill(PAD));
  return { sequence, windowTokens, truncatedTokens, unkCount, padCount };
}
