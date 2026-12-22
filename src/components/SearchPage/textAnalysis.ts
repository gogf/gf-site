import searchLexicon from '@site/src/data/search-lexicon.json';
import type {
  SearchQueryAnalysisSummary,
  SearchQueryCorrection,
  SearchQuerySynonymInfo,
} from './types';

export interface VocabIndex {
  cjkSet: Set<string>;
  asciiSet: Set<string>;
  asciiSorted: string[];
  maxCjkLen: number;
}

export type VariantKind =
  | 'exact'
  | 'stem'
  | 'sub'
  | 'prefix'
  | 'fuzzy'
  | 'synonym';

export interface QueryVariant {
  term: string;
  weight: number;
  kind: VariantKind;
}

export interface QueryConcept {
  raw: string;
  variants: QueryVariant[];
}

export interface AnalyzedQuery {
  raw: string;
  normalized: string;
  concepts: QueryConcept[];
  phrases: string[];
  excludes: string[];
  excludeTerms: string[];
  highlightTerms: string[];
  neededShards: number[];
  summary: SearchQueryAnalysisSummary;
}

const CJK_CHAR_RE = /[\u3400-\u9fff\uf900-\ufaff]/;
const PURE_CJK_RE = /^[\u3400-\u9fff\uf900-\ufaff]+$/;
const ASCII_STEM_ELIGIBLE_RE = /^[a-z]{4,}$/;
const TECH_COMPOUND_RE =
  /(?:\/[a-z0-9._-]+){2,}|[a-z][a-z0-9]*(?:[._-][a-z0-9]+)+|[a-z0-9]+(?:\+\+|#)/gi;
const VERSIONED_ALPHA_RE = /^([a-z]{2,})v\d+(?:\.\d+)?$/;
const CAMEL_CASE_RE = /(?:[a-z0-9][A-Z]|[A-Z]{2,}[a-z])/;

const PROTECTED_STEM_WORDS = new Set([
  'kubernetes',
  'prometheus',
  'ingress',
  'egress',
  'headless',
  'stateless',
  'lossless',
  'process',
  'access',
  'address',
  'express',
  'stress',
  'status',
  'redis',
  'linux',
  'windows',
  'series',
  'species',
  'string',
  'ring',
  'bring',
  'thing',
  'spring',
  'tuning',
  'postgres',
  'pgsql',
  'mssql',
  'gredis',
  'grpcx',
  'ghttp',
  'gvalid',
  'gerror',
  'gcache',
  'gtrace',
  'gmetric',
]);

const GENERIC_PATH_SEGMENTS = new Set([
  'dev',
  'etc',
  'usr',
  'var',
  'sys',
  'proc',
  'bin',
  'sbin',
  'opt',
  'tmp',
  'lib',
  'run',
  'mnt',
  'home',
  'root',
]);

export const QUERY_STOPWORDS = new Set([
  '的', '了', '在', '是', '我', '有', '和', '就', '不', '人', '都', '一', '一个',
  '上', '也', '很', '到', '说', '要', '去', '你', '会', '着', '没有', '看', '好',
  '自己', '这', '那', '中', '与', '及', '或', '等', '为', '对', '将', '把', '被',
  '让', '从', '向', '以', '由', '于', '而', '但', '并', '且', '如', '若', '则',
  '之', '其', '此', '可', '能', '可以', '进行', '通过', '使用', '需要', '实现',
  '支持', '如何', '怎么', '怎样', '什么', '为什么', '为何', '哪些', '是否', '能否',
  '请问', '关于', '以及', '或者', '如果', '因为', '所以', '但是', '不过', '虽然',
  '已经', '还是', '不仅', '同时', '通常', '一般', '主要', '常见', '如下', '所示',
  '我们', '他们', '它们', '这个', '那个', '这些', '那些', '其中', '之间', '之后',
  '之前', '一种', '一些', '所有', '每个', '很多', '非常', '比较', '更加', '直接',
  'the', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'for', 'on', 'with', 'as',
  'by', 'at', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'it', 'its',
  'this', 'that', 'these', 'those', 'from', 'not', 'no', 'can', 'could', 'will',
  'would', 'should', 'has', 'have', 'had', 'do', 'does', 'did', 'if', 'then',
  'else', 'when', 'where', 'which', 'who', 'what', 'why', 'how', 'all', 'any',
  'each', 'more', 'most', 'some', 'such', 'only', 'into', 'out', 'up', 'down',
  'over', 'under', 'use', 'used', 'using', 'via', 'about',
]);

/**
 * Bidirectional technical domain synonym groups loaded directly from
 * `src/data/search-lexicon.json`.
 */
const DOMAIN_SYNONYM_GROUPS: string[][] = Array.isArray(
  searchLexicon.synonymGroups,
)
  ? searchLexicon.synonymGroups
      .filter((group): group is string[] => Array.isArray(group))
      .map((group) =>
        Array.from(
          new Set(
            group
              .map((term) =>
                String(term || '')
                  .trim()
                  .toLowerCase()
                  .replace(/\s+/g, ' '),
              )
              .filter((term) => term.length >= 2),
          ),
        ),
      )
      .filter((group) => group.length >= 2)
  : [];

const SYNONYM_MAP = new Map<string, string[]>();
for (const group of DOMAIN_SYNONYM_GROUPS) {
  for (const term of group) {
    const existing = SYNONYM_MAP.get(term) || [];
    for (const peer of group) {
      if (peer !== term && !existing.includes(peer)) {
        existing.push(peer);
      }
    }
    SYNONYM_MAP.set(term, existing);
  }
}

export function fnv1aShard(term: string, shardCount: number): number {
  let h = 2166136261;
  for (let i = 0; i < term.length; i += 1) {
    h ^= term.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % shardCount;
}

export function stemEnglishToken(token: string): string {
  if (!ASCII_STEM_ELIGIBLE_RE.test(token) || PROTECTED_STEM_WORDS.has(token)) {
    return token;
  }
  let w = token;
  if (w.length >= 5 && w.endsWith('ies')) {
    w = `${w.slice(0, -3)}y`;
  } else if (
    w.length >= 5 &&
    (w.endsWith('sses') || w.endsWith('shes') || w.endsWith('xes') || w.endsWith('zes'))
  ) {
    w = w.slice(0, -2);
  } else if (
    w.length >= 4 &&
    w.endsWith('s') &&
    !w.endsWith('ss') &&
    !w.endsWith('us') &&
    !w.endsWith('is')
  ) {
    w = w.slice(0, -1);
  }

  if (w.length >= 6 && w.endsWith('ing')) {
    let base = w.slice(0, -3);
    if (base.length >= 4 && base[base.length - 1] === base[base.length - 2]) {
      base = base.slice(0, -1);
    }
    w = base;
  } else if (w.length >= 5 && w.endsWith('ed') && !w.endsWith('eed')) {
    let base = w.slice(0, -2);
    if (base.length >= 4 && base[base.length - 1] === base[base.length - 2]) {
      base = base.slice(0, -1);
    }
    w = base;
  } else if (w.length >= 7 && w.endsWith('ation')) {
    w = `${w.slice(0, -5)}at`;
  }

  return w.length >= 3 ? w : token;
}

function splitCamelSubTokens(originalChunk: string): string[] {
  if (!CAMEL_CASE_RE.test(originalChunk)) {
    return [];
  }
  const spaced = originalChunk
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2');
  return spaced
    .split(/[^A-Za-z0-9]+/)
    .map((p) => p.toLowerCase())
    .filter((p) => p.length >= 2 && !QUERY_STOPWORDS.has(p));
}

export function buildVocabIndex(cjkStr: string, asciiStr: string): VocabIndex {
  const cjkWords = cjkStr ? cjkStr.split(' ').filter(Boolean) : [];
  const asciiSorted = asciiStr ? asciiStr.split(' ').filter(Boolean) : [];
  let maxCjkLen = 4;
  for (let i = 0; i < cjkWords.length; i += 1) {
    if (cjkWords[i].length > maxCjkLen) {
      maxCjkLen = cjkWords[i].length;
    }
  }
  return {
    cjkSet: new Set(cjkWords),
    asciiSet: new Set(asciiSorted),
    asciiSorted,
    maxCjkLen: Math.min(8, maxCjkLen),
  };
}

/**
 * Bi-directional Maximum Matching against the exact indexed site CJK vocabulary.
 * Ensures browser-side natural-language segmentation matches build-time Jieba output.
 */
function segmentChineseRun(run: string, vocab: VocabIndex | null): string[] {
  if (run.length <= 2) {
    return [run];
  }
  if (!vocab || vocab.cjkSet.size === 0) {
    const out: string[] = [];
    for (let i = 0; i < run.length - 1; i += 1) {
      out.push(run.slice(i, i + 2));
    }
    return out;
  }

  const maxLen = vocab.maxCjkLen;

  // Forward Maximum Matching
  const fmm: string[] = [];
  let fSingles = 0;
  let i = 0;
  while (i < run.length) {
    let matched = '';
    const endLimit = Math.min(run.length, i + maxLen);
    for (let end = endLimit; end > i + 1; end -= 1) {
      const candidate = run.slice(i, end);
      if (vocab.cjkSet.has(candidate) || QUERY_STOPWORDS.has(candidate)) {
        matched = candidate;
        break;
      }
    }
    if (matched) {
      fmm.push(matched);
      i += matched.length;
    } else {
      fmm.push(run[i]);
      fSingles += 1;
      i += 1;
    }
  }

  // Backward Maximum Matching
  const bmm: string[] = [];
  let bSingles = 0;
  let j = run.length;
  while (j > 0) {
    let matched = '';
    const startLimit = Math.max(0, j - maxLen);
    for (let start = startLimit; start < j - 1; start += 1) {
      const candidate = run.slice(start, j);
      if (vocab.cjkSet.has(candidate) || QUERY_STOPWORDS.has(candidate)) {
        matched = candidate;
        break;
      }
    }
    if (matched) {
      bmm.unshift(matched);
      j -= matched.length;
    } else {
      bmm.unshift(run[j - 1]);
      bSingles += 1;
      j -= 1;
    }
  }

  const chosen =
    bSingles < fSingles || (bSingles === fSingles && bmm.length < fmm.length)
      ? bmm
      : fmm;

  const merged: string[] = [];
  let singleBuf = '';
  const flushSingles = () => {
    if (!singleBuf) {
      return;
    }
    if (singleBuf.length === 1) {
      if (!QUERY_STOPWORDS.has(singleBuf)) {
        merged.push(singleBuf);
      }
    } else {
      for (let k = 0; k < singleBuf.length - 1; k += 1) {
        merged.push(singleBuf.slice(k, k + 2));
      }
    }
    singleBuf = '';
  };

  for (const tok of chosen) {
    if (tok.length === 1 && !QUERY_STOPWORDS.has(tok)) {
      singleBuf += tok;
    } else {
      flushSingles();
      merged.push(tok);
    }
  }
  flushSingles();
  return merged;
}

/** Split an unquoted chunk into CJK runs + ASCII/technical runs while preserving original case for CamelCase sub-splitting */
function splitMixedRuns(
  chunk: string,
  vocab: VocabIndex | null,
): Array<{raw: string; original: string; isTechCompound?: boolean}> {
  const results: Array<{raw: string; original: string; isTechCompound?: boolean}> = [];
  const lower = chunk.toLowerCase();

  if (SYNONYM_MAP.has(lower) || TECH_COMPOUND_RE.test(lower)) {
    TECH_COMPOUND_RE.lastIndex = 0;
    if (
      /^(?:\/[a-z0-9._-]+){2,}$/.test(lower) ||
      /^[a-z][a-z0-9]*(?:[._-][a-z0-9]+)+$/.test(lower) ||
      /^[a-z0-9]+(?:\+\+|#)$/.test(lower)
    ) {
      results.push({raw: lower, original: chunk, isTechCompound: true});
      return results;
    }
  }
  TECH_COMPOUND_RE.lastIndex = 0;

  let buf = '';
  let origBuf = '';
  let mode: 'cjk' | 'ascii' | null = null;
  const flush = () => {
    if (!buf || !mode) {
      buf = '';
      origBuf = '';
      return;
    }
    if (mode === 'cjk') {
      for (const seg of segmentChineseRun(buf, vocab)) {
        results.push({raw: seg, original: seg});
      }
    } else {
      const cleaned = buf.replace(/^[^a-z0-9/]+|[^a-z0-9+#]+$/gi, '');
      const cleanedOrig = origBuf.replace(/^[^a-z0-9/]+|[^a-z0-9+#]+$/gi, '');
      if (cleaned) {
        results.push({raw: cleaned, original: cleanedOrig || cleaned});
      }
    }
    buf = '';
    origBuf = '';
    mode = null;
  };

  for (let i = 0; i < lower.length; i += 1) {
    const ch = lower[i];
    const origCh = chunk[i];
    const isCjk = CJK_CHAR_RE.test(ch);
    const isAscii = /[a-z0-9_./+#-]/.test(ch);
    if (isCjk) {
      if (mode !== 'cjk') {
        flush();
        mode = 'cjk';
      }
      buf += ch;
      origBuf += origCh;
    } else if (isAscii) {
      if (mode !== 'ascii') {
        flush();
        mode = 'ascii';
      }
      buf += ch;
      origBuf += origCh;
    } else {
      flush();
    }
  }
  flush();

  return results;
}

/** Fast binary-search prefix lookup on sorted ASCII vocabulary */
export function findPrefixExpansions(
  prefix: string,
  vocab: VocabIndex | null,
  limit = 5,
): string[] {
  if (!vocab || prefix.length < 3 || !/^[a-z][a-z0-9_-]*$/.test(prefix)) {
    return [];
  }
  const arr = vocab.asciiSorted;
  let lo = 0;
  let hi = arr.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (arr[mid] < prefix) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  const matches: string[] = [];
  for (let i = lo; i < arr.length && matches.length < limit * 3; i += 1) {
    const cand = arr[i];
    if (!cand.startsWith(prefix)) {
      break;
    }
    if (cand !== prefix && cand.length <= prefix.length + 12) {
      matches.push(cand);
    }
  }
  matches.sort((a, b) => a.length - b.length || a.localeCompare(b));
  return matches.slice(0, limit);
}

/** Optimal String Alignment (Damerau-Levenshtein) with early cutoff */
function damerauDistance(a: string, b: string, maxDist: number): number {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > maxDist) {
    return maxDist + 1;
  }
  if (a === b) {
    return 0;
  }

  let prevPrev = new Int32Array(n + 1);
  let prev = new Int32Array(n + 1);
  let curr = new Int32Array(n + 1);
  for (let j = 0; j <= n; j += 1) {
    prev[j] = j;
  }

  for (let i = 1; i <= m; i += 1) {
    curr[0] = i;
    let rowMin = curr[0];
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= n; j += 1) {
      const cb = b.charCodeAt(j - 1);
      const cost = ca === cb ? 0 : 1;
      let val = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost,
      );
      if (
        i > 1 &&
        j > 1 &&
        ca === b.charCodeAt(j - 2) &&
        a.charCodeAt(i - 2) === cb
      ) {
        val = Math.min(val, prevPrev[j - 2] + 1);
      }
      curr[j] = val;
      if (val < rowMin) {
        rowMin = val;
      }
    }
    if (rowMin > maxDist) {
      return maxDist + 1;
    }
    const tmp = prevPrev;
    prevPrev = prev;
    prev = curr;
    curr = tmp;
  }
  return prev[n];
}

/** Find fuzzy typo corrections in site ASCII vocabulary */
export function findFuzzyCorrections(
  term: string,
  vocab: VocabIndex | null,
  limit = 2,
): string[] {
  if (!vocab || term.length < 4 || !/^[a-z][a-z0-9_-]+$/.test(term)) {
    return [];
  }
  if (vocab.asciiSet.has(term)) {
    return [];
  }
  const maxDist = term.length >= 7 ? 2 : 1;
  const firstChar = term[0];
  const scored: Array<{word: string; dist: number; sameStart: boolean}> = [];

  for (let i = 0; i < vocab.asciiSorted.length; i += 1) {
    const word = vocab.asciiSorted[i];
    if (word.length < 3 || Math.abs(word.length - term.length) > maxDist) {
      continue;
    }
    if (
      maxDist === 2 &&
      word[0] !== firstChar &&
      word[1] !== firstChar &&
      word[0] !== term[1]
    ) {
      continue;
    }
    const dist = damerauDistance(term, word, maxDist);
    if (dist <= maxDist) {
      scored.push({word, dist, sameStart: word[0] === firstChar});
    }
  }

  scored.sort(
    (a, b) =>
      a.dist - b.dist ||
      Number(b.sameStart) - Number(a.sameStart) ||
      Math.abs(a.word.length - term.length) - Math.abs(b.word.length - term.length),
  );
  return scored.slice(0, limit).map((s) => s.word);
}

/**
 * Full Search Engine Query Analyzer:
 * - Parses `"exact phrases"` and `-exclusions`
 * - Segments natural-language Chinese via site vocabulary Bi-Directional MaxMatch
 * - Preserves technical compounds (`g.DB`, `ghttp.Request`, `deleted_at`) & splits CamelCase Go symbols
 * - Applies English stemming, prefix matching, locale-aware domain synonyms, and typo correction
 */
export function analyzeSearchQuery(
  rawQuery: string,
  vocab: VocabIndex | null,
  shardCount: number,
  locale = 'zh-Hans',
): AnalyzedQuery {
  const isEnglishLocale = locale === 'en';
  const normalized = rawQuery
    .replace(/\u3000/g, ' ')
    .replace(/[“”]/g, '"')
    .trim()
    .replace(/\s+/g, ' ');

  if (!normalized) {
    return {
      raw: rawQuery,
      normalized: '',
      concepts: [],
      phrases: [],
      excludes: [],
      excludeTerms: [],
      highlightTerms: [],
      neededShards: [],
      summary: {
        concepts: [],
        phrases: [],
        excludes: [],
        corrections: [],
        synonyms: [],
      },
    };
  }

  // 1. Extract quoted phrases `"..."`
  const phrases: string[] = [];
  const withoutPhrases = normalized.replace(/"([^"]+)"/g, (_m, inner: string) => {
    const p = inner.trim();
    if (p) {
      phrases.push(p);
    }
    return ' ';
  });

  // 2. Extract `-exclude` tokens and positive chunks
  const rawChunks = withoutPhrases.split(/\s+/).filter(Boolean);
  const excludes: string[] = [];
  const positiveChunks: string[] = [];

  for (const chunk of rawChunks) {
    if (chunk.length >= 2 && chunk.startsWith('-') && !chunk.startsWith('--')) {
      const ex = chunk.slice(1).trim().toLowerCase();
      if (ex) {
        excludes.push(ex);
      }
    } else {
      positiveChunks.push(chunk);
    }
  }

  const rawTokens: Array<{
    raw: string;
    original: string;
    isLastToken: boolean;
    fromPhrase?: boolean;
  }> = [];
  for (let pIdx = 0; pIdx < phrases.length; pIdx += 1) {
    for (const seg of splitMixedRuns(phrases[pIdx], vocab)) {
      rawTokens.push({
        raw: seg.raw,
        original: seg.original,
        isLastToken: false,
        fromPhrase: true,
      });
    }
  }

  interface CompoundSynonymTrigger {
    key: string;
    display: string;
    targetTerms: string[];
    includeKeyAsVariant: boolean;
  }
  const compoundTriggers: CompoundSynonymTrigger[] = [];
  const seenCompoundKeys = new Set<string>();
  const chunkRunsList: Array<
    Array<{raw: string; original: string; isTechCompound?: boolean}>
  > = [];

  for (let cIdx = 0; cIdx < positiveChunks.length; cIdx += 1) {
    const chunk = positiveChunks[cIdx];
    const lowerChunk = chunk.toLowerCase();
    const isLast = cIdx === positiveChunks.length - 1;
    const runs = splitMixedRuns(chunk, vocab);
    chunkRunsList.push(runs);

    if (
      SYNONYM_MAP.has(lowerChunk) &&
      !PURE_CJK_RE.test(lowerChunk) &&
      !/^[a-z0-9_./+-]+$/.test(lowerChunk) &&
      !seenCompoundKeys.has(lowerChunk)
    ) {
      seenCompoundKeys.add(lowerChunk);
      compoundTriggers.push({
        key: lowerChunk,
        display: lowerChunk,
        targetTerms: runs.map((r) => r.raw),
        includeKeyAsVariant: false,
      });
    }

    for (let rIdx = 0; rIdx < runs.length; rIdx += 1) {
      rawTokens.push({
        raw: runs[rIdx].raw,
        original: runs[rIdx].original,
        isLastToken: isLast && rIdx === runs.length - 1,
      });
    }
  }

  // Recognize adjacent 2-chunk synonym keys (e.g. "strict routing", "gf cli", "soft delete")
  for (let cIdx = 0; cIdx < positiveChunks.length - 1; cIdx += 1) {
    const collapsed = `${positiveChunks[cIdx]}${positiveChunks[cIdx + 1]}`.toLowerCase();
    const display = `${positiveChunks[cIdx]} ${positiveChunks[cIdx + 1]}`.toLowerCase();
    const matchedKey = SYNONYM_MAP.has(display)
      ? display
      : SYNONYM_MAP.has(collapsed)
        ? collapsed
        : null;
    if (matchedKey && !seenCompoundKeys.has(matchedKey)) {
      seenCompoundKeys.add(matchedKey);
      compoundTriggers.push({
        key: matchedKey,
        display,
        targetTerms: [
          ...chunkRunsList[cIdx].map((r) => r.raw),
          ...chunkRunsList[cIdx + 1].map((r) => r.raw),
        ],
        includeKeyAsVariant: /^[a-z0-9_./+-]+$/.test(matchedKey),
      });
    }
  }

  const nonStopTokens = rawTokens.filter(
    (item) => item.raw.length >= 2 && !QUERY_STOPWORDS.has(item.raw),
  );
  const chosenTokens =
    nonStopTokens.length > 0
      ? nonStopTokens
      : rawTokens.filter((item) => item.raw.length >= 1);

  const concepts: QueryConcept[] = [];
  const seenConcepts = new Set<string>();
  const corrections: SearchQueryCorrection[] = [];
  const synonyms: SearchQuerySynonymInfo[] = [];
  const highlightSet = new Set<string>();
  const shardSet = new Set<number>();

  const registerShard = (term: string) => {
    if (term.length >= 2) {
      shardSet.add(fnv1aShard(term, shardCount));
    }
  };

  for (const ph of phrases) {
    highlightSet.add(ph.toLowerCase());
  }
  for (const trigger of compoundTriggers) {
    highlightSet.add(trigger.display);
  }

  const compoundCoveredTerms = new Set<string>();
  for (const trigger of compoundTriggers) {
    for (const t of trigger.targetTerms) {
      compoundCoveredTerms.add(t);
    }
  }

  const isEligibleSynonymPeer = (peerLower: string): boolean => {
    if (peerLower.length < 2 || QUERY_STOPWORDS.has(peerLower)) {
      return false;
    }
    // On the English docs site, avoid expanding English queries to CJK synonyms
    // that do not exist in the English index (prevents wasted shard fetches).
    if (isEnglishLocale && CJK_CHAR_RE.test(peerLower)) {
      return false;
    }
    return PURE_CJK_RE.test(peerLower) || /^[a-z0-9_./+#-]+$/.test(peerLower);
  };

  for (const item of chosenTokens) {
    const term = item.raw.toLowerCase();
    if (!term || seenConcepts.has(term)) {
      continue;
    }
    seenConcepts.add(term);
    highlightSet.add(term);

    const variants: QueryVariant[] = [];
    const addedVar = new Set<string>();
    const addVariant = (vTerm: string, weight: number, kind: VariantKind) => {
      const clean = vTerm.trim().toLowerCase();
      if (!clean || clean.length < 2 || addedVar.has(clean)) {
        return;
      }
      addedVar.add(clean);
      variants.push({term: clean, weight, kind});
      registerShard(clean);
    };

    // A. Exact term
    addVariant(term, 1.0, 'exact');

    // B. Compound technical identifier split parts (`g.db`, `ghttp.request`, `deleted_at`)
    if (/[/_.-]/.test(term)) {
      const isUnixPath = term.startsWith('/');
      const subParts = term
        .split(/[/_.-]+/)
        .filter(
          (p) =>
            p.length >= 2 &&
            !QUERY_STOPWORDS.has(p) &&
            !(isUnixPath && GENERIC_PATH_SEGMENTS.has(p)),
        );
      for (const sp of subParts) {
        addVariant(sp, 0.38, 'sub');
      }
    }

    // B2. CamelCase / PascalCase Go symbol sub-tokens (`ScanAndCount` -> `scan`, `count`)
    const camelParts = splitCamelSubTokens(item.original);
    if (camelParts.length >= 2) {
      for (const cp of camelParts) {
        addVariant(cp, 0.38, 'sub');
      }
    }

    // C. Versioned alpha base (e.g. openapiv3 -> openapi)
    const verMatch = VERSIONED_ALPHA_RE.exec(term);
    if (verMatch && verMatch[1].length >= 2) {
      addVariant(verMatch[1], 0.72, 'sub');
    }

    // D. English stem
    const stem = stemEnglishToken(term);
    if (stem !== term) {
      addVariant(stem, 0.85, 'stem');
    }

    // E. Overlapping CJK bigrams ONLY when a 3+ char CJK compound is not in site vocab
    if (
      !isEnglishLocale &&
      term.length >= 3 &&
      PURE_CJK_RE.test(term) &&
      (!vocab || !vocab.cjkSet.has(term))
    ) {
      for (let i = 0; i < term.length - 1; i += 1) {
        const bg = term.slice(i, i + 2);
        if (!QUERY_STOPWORDS.has(bg) && (!vocab || vocab.cjkSet.has(bg))) {
          addVariant(bg, 0.38, 'sub');
        }
      }
    }

    // F. Prefix completion for ASCII term when typing (or short non-exact ASCII term)
    const isAscii = /^[a-z][a-z0-9_-]*$/.test(term);
    let hasPrefixHit = false;
    if (
      isAscii &&
      !item.fromPhrase &&
      (item.isLastToken || (vocab && !vocab.asciiSet.has(term)))
    ) {
      const prefixes = findPrefixExpansions(term, vocab, 4);
      if (prefixes.length > 0) {
        hasPrefixHit = true;
        for (const p of prefixes) {
          addVariant(p, 0.72, 'prefix');
          highlightSet.add(p);
        }
      }
    }

    // G. Fuzzy typo tolerance (Damerau-Levenshtein) when ASCII word is not in vocab
    if (
      isAscii &&
      !item.fromPhrase &&
      !hasPrefixHit &&
      vocab &&
      !vocab.asciiSet.has(term) &&
      !vocab.asciiSet.has(stem) &&
      !SYNONYM_MAP.has(term)
    ) {
      const fuzzyHits = findFuzzyCorrections(term, vocab, 2);
      for (const fh of fuzzyHits) {
        addVariant(fh, 0.68, 'fuzzy');
        highlightSet.add(fh);
        corrections.push({from: term, to: fh});
      }
    }

    // H. Locale-aware domain synonym expansion (discounted so exact matches always win)
    const synPeers = compoundCoveredTerms.has(term)
      ? undefined
      : SYNONYM_MAP.get(term);
    if (synPeers && synPeers.length > 0 && !item.fromPhrase) {
      const appliedPeers: string[] = [];
      for (const peer of synPeers) {
        const peerLower = peer.toLowerCase();
        if (!isEligibleSynonymPeer(peerLower)) {
          continue;
        }
        addVariant(peerLower, 0.42, 'synonym');
        highlightSet.add(peerLower);
        if (appliedPeers.length < 3) {
          appliedPeers.push(peer);
        }
      }
      if (appliedPeers.length > 0) {
        synonyms.push({from: term, expanded: appliedPeers});
      }
    }

    concepts.push({raw: term, variants});
  }

  // Apply synonyms for multi-word or mixed-script compound triggers
  for (const trigger of compoundTriggers) {
    const peers = SYNONYM_MAP.get(trigger.key);
    if (!peers || peers.length === 0) {
      continue;
    }
    const targetTermSet = new Set(trigger.targetTerms);
    const targetConcepts = concepts.filter((c) => targetTermSet.has(c.raw));
    const effectiveTargets =
      targetConcepts.length > 0 ? targetConcepts : concepts.slice(-1);
    const appliedPeers: string[] = [];
    const expansionTerms = trigger.includeKeyAsVariant
      ? [trigger.key, ...peers]
      : peers;

    for (const peer of expansionTerms) {
      const peerLower = peer.toLowerCase();
      if (targetTermSet.has(peerLower) || !isEligibleSynonymPeer(peerLower)) {
        continue;
      }
      let addedForPeer = false;
      for (const targetConcept of effectiveTargets) {
        if (!targetConcept.variants.some((v) => v.term === peerLower)) {
          targetConcept.variants.push({
            term: peerLower,
            weight: 0.42,
            kind: 'synonym',
          });
          addedForPeer = true;
        }
      }
      if (addedForPeer) {
        registerShard(peerLower);
        highlightSet.add(peerLower);
        if (appliedPeers.length < 3 && !appliedPeers.includes(peer)) {
          appliedPeers.push(peer);
        }
      }
    }
    if (appliedPeers.length > 0) {
      synonyms.push({from: trigger.display, expanded: appliedPeers});
    }
  }

  // Process excluded terms (`-sqlite`, `-release`)
  const excludeTerms: string[] = [];
  for (const ex of excludes) {
    for (const seg of splitMixedRuns(ex, vocab)) {
      if (seg.raw.length >= 2) {
        excludeTerms.push(seg.raw);
        registerShard(seg.raw);
        const exStem = stemEnglishToken(seg.raw);
        if (exStem !== seg.raw) {
          excludeTerms.push(exStem);
          registerShard(exStem);
        }
      }
    }
  }

  const highlightTerms = Array.from(highlightSet)
    .filter((t) => t.length >= 2 || CJK_CHAR_RE.test(t))
    .sort((a, b) => b.length - a.length);

  return {
    raw: rawQuery,
    normalized: normalized.toLowerCase(),
    concepts,
    phrases: phrases.map((p) => p.toLowerCase()),
    excludes,
    excludeTerms: Array.from(new Set(excludeTerms)),
    highlightTerms,
    neededShards: Array.from(shardSet).sort((a, b) => a - b),
    summary: {
      concepts: concepts.map((c) => c.raw),
      phrases,
      excludes,
      corrections,
      synonyms,
    },
  };
}
