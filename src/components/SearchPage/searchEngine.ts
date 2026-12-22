import {
  analyzeSearchQuery,
  buildVocabIndex,
  type AnalyzedQuery,
  type QueryConcept,
  type VocabIndex,
} from './textAnalysis';
import {
  buildSearchJumpUrl,
  extractContextAnchors,
  findPreferredOccurrences,
} from './searchJump';
import type {
  SearchArticleMatch,
  SearchColumnItem,
  SearchColumnMatch,
  SearchContextSnippet,
  SearchDocMeta,
  SearchMetaPayload,
  SearchPostingShard,
  SearchRunResult,
  SearchSectionGroup,
  SearchSectionTuple,
  SearchVocabPayload,
} from './types';

interface PreparedDocMeta {
  meta: SearchDocMeta;
  titleL: string;
  descL: string;
  catPathL: string;
  keywordsL: string;
  headingsL: string[];
}

interface PreparedColumn {
  column: SearchColumnItem;
  titleL: string;
  shortLabelL: string;
  descL: string;
  ownTextL: string;
  fullPathL: string;
}

interface PreparedSection {
  heading: string;
  headingId: string;
  text: string;
  headingL: string;
  textL: string;
}

interface SearchEngineStore {
  cacheKey: string;
  meta: SearchMetaPayload | null;
  vocab: VocabIndex | null;
  indexPromise: Promise<{meta: SearchMetaPayload; vocab: VocabIndex}> | null;
  preparedDocs: PreparedDocMeta[];
  preparedColumns: PreparedColumn[];
  shards: Map<number, SearchPostingShard>;
  shardPromises: Map<number, Promise<SearchPostingShard>>;
  docSections: Map<number, PreparedSection[]>;
  docPromises: Map<number, Promise<PreparedSection[]>>;
}

const store: SearchEngineStore = {
  cacheKey: '',
  meta: null,
  vocab: null,
  indexPromise: null,
  preparedDocs: [],
  preparedColumns: [],
  shards: new Map(),
  shardPromises: new Map(),
  docSections: new Map(),
  docPromises: new Map(),
};

const SECTION_GROUP_BOOST: Record<SearchSectionGroup, number> = {
  quick: 1.12,
  manual: 1.1,
  ai: 1.06,
  examples: 1.0,
  course: 0.95,
  community: 0.85,
  release: 0.72,
};

const RELEASE_INTENT_RE =
  /(?:^|\s)(?:v?\d+\.\d+(?:\.\d+|\.x)?|release|changelog|发版|发布|版本|升级|更新日志)(?:\s|$)/i;

function joinBaseUrl(baseUrl: string, relPath: string): string {
  const cleanBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const cleanRel = relPath.replace(/^\/+/, '');
  return `${cleanBase}${cleanRel}`;
}

function resetStoreForKey(cacheKey: string): void {
  if (store.cacheKey === cacheKey) {
    return;
  }
  store.cacheKey = cacheKey;
  store.meta = null;
  store.vocab = null;
  store.indexPromise = null;
  store.preparedDocs = [];
  store.preparedColumns = [];
  store.shards = new Map();
  store.shardPromises = new Map();
  store.docSections = new Map();
  store.docPromises = new Map();
}

function prepareMeta(payload: SearchMetaPayload): void {
  store.meta = payload;
  store.preparedDocs = payload.docs.map((meta) => ({
    meta,
    titleL: meta.t.toLowerCase(),
    descL: meta.d.toLowerCase(),
    catPathL: meta.c.join(' ').toLowerCase(),
    keywordsL: meta.k.join(' ').toLowerCase(),
    headingsL: meta.h.map((h) => h[0].toLowerCase()),
  }));
  store.preparedColumns = payload.columns.map((column) => {
    const titleL = column.title.toLowerCase();
    const shortLabelL = column.shortLabel.toLowerCase();
    const descL = column.description.toLowerCase();
    return {
      column,
      titleL,
      shortLabelL,
      descL,
      ownTextL: `${titleL} ${shortLabelL} ${descL}`,
      fullPathL: `${column.path.join(' ')} ${titleL} ${shortLabelL} ${descL}`.toLowerCase(),
    };
  });
}

export function getCachedIndexState(
  baseUrl?: string,
  version?: string,
): {
  meta: SearchMetaPayload | null;
  vocab: VocabIndex | null;
  cachedShardCount: number;
  cachedDocCount: number;
} {
  if (baseUrl !== undefined && version !== undefined) {
    const expectedKey = `${baseUrl}|${version}`;
    if (store.cacheKey !== expectedKey) {
      return {
        meta: null,
        vocab: null,
        cachedShardCount: 0,
        cachedDocCount: 0,
      };
    }
  }
  return {
    meta: store.meta,
    vocab: store.vocab,
    cachedShardCount: store.shards.size,
    cachedDocCount: store.docSections.size,
  };
}

/**
 * Load Tier-1 search bootstrap assets (`meta.json` + `vocab.json`).
 * Zero full-text article bodies are downloaded here.
 */
export function preloadSearchIndex(
  baseUrl: string,
  version: string,
): Promise<{meta: SearchMetaPayload; vocab: VocabIndex}> {
  const nextKey = `${baseUrl}|${version}`;
  resetStoreForKey(nextKey);

  if (store.meta && store.vocab) {
    return Promise.resolve({meta: store.meta, vocab: store.vocab});
  }
  if (store.indexPromise) {
    return store.indexPromise;
  }
  const qs = version ? `?v=${encodeURIComponent(version)}` : '';
  const metaUrl = `${joinBaseUrl(baseUrl, 'search-data/meta.json')}${qs}`;
  const vocabUrl = `${joinBaseUrl(baseUrl, 'search-data/vocab.json')}${qs}`;

  store.indexPromise = Promise.all([
    fetch(metaUrl).then((res) => {
      if (!res.ok) {
        throw new Error(`Failed to load search metadata (${res.status})`);
      }
      return res.json() as Promise<SearchMetaPayload>;
    }),
    fetch(vocabUrl).then((res) => {
      if (!res.ok) {
        throw new Error(`Failed to load search vocabulary (${res.status})`);
      }
      return res.json() as Promise<SearchVocabPayload>;
    }),
  ])
    .then(([metaPayload, vocabPayload]) => {
      prepareMeta(metaPayload);
      const vocabIndex = buildVocabIndex(vocabPayload.c, vocabPayload.a);
      store.vocab = vocabIndex;
      return {meta: metaPayload, vocab: vocabIndex};
    })
    .catch((err) => {
      store.indexPromise = null;
      throw err;
    });

  return store.indexPromise;
}

/** On-demand fetch ONLY the tiny posting shards required for a query (~18 KB gzip each). */
async function ensurePostingShards(
  baseUrl: string,
  version: string,
  shardIds: number[],
): Promise<void> {
  const qs = version ? `?v=${encodeURIComponent(version)}` : '';
  const tasks: Array<Promise<SearchPostingShard>> = [];

  for (const shardId of shardIds) {
    if (store.shards.has(shardId)) {
      continue;
    }
    let promise = store.shardPromises.get(shardId);
    if (!promise) {
      const url = `${joinBaseUrl(baseUrl, `search-data/postings-${shardId}.json`)}${qs}`;
      promise = fetch(url)
        .then((res) => {
          if (!res.ok) {
            throw new Error(`Failed to load postings shard ${shardId} (${res.status})`);
          }
          return res.json() as Promise<SearchPostingShard>;
        })
        .then((shard) => {
          store.shards.set(shardId, shard);
          return shard;
        })
        .catch((err) => {
          store.shardPromises.delete(shardId);
          throw err;
        });
      store.shardPromises.set(shardId, promise);
    }
    tasks.push(promise);
  }

  if (tasks.length > 0) {
    await Promise.all(tasks);
  }
}

/**
 * On-demand fetch ONLY the cleaned section texts for the currently visible
 * result articles (~2.5 KB gzip per doc), cached individually across queries.
 */
export async function ensureDocContextsLoaded(
  baseUrl: string,
  version: string,
  docIds: number[],
): Promise<boolean> {
  const qs = version ? `?v=${encodeURIComponent(version)}` : '';
  const tasks: Array<Promise<PreparedSection[]>> = [];

  for (const docId of docIds) {
    if (store.docSections.has(docId)) {
      continue;
    }
    let promise = store.docPromises.get(docId);
    if (!promise) {
      const url = `${joinBaseUrl(baseUrl, `search-data/docs/${docId}.json`)}${qs}`;
      promise = fetch(url)
        .then((res) => {
          if (!res.ok) {
            throw new Error(`Failed to load doc context ${docId} (${res.status})`);
          }
          return res.json() as Promise<SearchSectionTuple[]>;
        })
        .then((tuples) => {
          const prepared: PreparedSection[] = tuples.map(
            ([heading, headingId, text]) => ({
              heading,
              headingId,
              text,
              headingL: heading.toLowerCase(),
              textL: text.toLowerCase(),
            }),
          );
          store.docSections.set(docId, prepared);
          return prepared;
        })
        .catch((err) => {
          store.docPromises.delete(docId);
          throw err;
        });
      store.docPromises.set(docId, promise);
    }
    tasks.push(promise);
  }

  if (tasks.length === 0) {
    return false;
  }
  await Promise.all(tasks);
  return true;
}

function getPostingsForTerm(
  term: string,
  shardCount: number,
  shardId: number,
): number[] | undefined {
  void shardCount;
  const shard = store.shards.get(shardId);
  return shard ? shard[term] : undefined;
}

/* ==========================================================================
   Context Snippet Extraction (Multi-Section, Co-Occurrence Prioritized)
   ========================================================================== */

const STRONG_BREAK_RE = /[。！？；.!?;]/;
const SOFT_BREAK_RE = /[，、：,:|\s]/;
const ASCII_WORD_RE = /[A-Za-z0-9_/-]/;

const SNIPPET_BEFORE_CHARS = 68;
const SNIPPET_AFTER_CHARS = 138;
const MAX_SNIPPETS_PER_ARTICLE = 10;

export function carveDescriptionSnippet(
  description: string,
  highlightTerms: string[],
): string {
  if (!description || highlightTerms.length === 0) {
    return description;
  }
  const lower = description.toLowerCase();
  let firstHit = -1;
  for (const term of highlightTerms) {
    const idx = lower.indexOf(term.toLowerCase());
    if (idx !== -1 && (firstHit === -1 || idx < firstHit)) {
      firstHit = idx;
    }
  }
  if (firstHit === -1 || firstHit < 48) {
    return description;
  }
  let start = Math.max(0, firstHit - 28);
  let end = Math.min(description.length, firstHit + 84);
  if (start > 0) {
    while (
      start < firstHit &&
      ASCII_WORD_RE.test(description[start - 1]) &&
      ASCII_WORD_RE.test(description[start])
    ) {
      start += 1;
    }
    for (let i = start; i < Math.min(firstHit - 4, start + 16); i += 1) {
      if (STRONG_BREAK_RE.test(description[i]) || SOFT_BREAK_RE.test(description[i])) {
        start = i + 1;
        break;
      }
    }
  }
  if (end < description.length) {
    while (
      end < description.length &&
      end < firstHit + 100 &&
      ASCII_WORD_RE.test(description[end - 1]) &&
      ASCII_WORD_RE.test(description[end])
    ) {
      end += 1;
    }
  }
  const slice = description.slice(start, end).trim();
  return `${start > 0 ? '…' : ''}${slice}${end < description.length ? '…' : ''}`;
}

function carveSnippetWindow(text: string, focusPos: number): string {
  const len = text.length;
  if (len <= SNIPPET_BEFORE_CHARS + SNIPPET_AFTER_CHARS + 30) {
    return text;
  }

  let start = Math.max(0, focusPos - SNIPPET_BEFORE_CHARS);
  let end = Math.min(len, focusPos + SNIPPET_AFTER_CHARS);

  if (start > 0) {
    let snapped = -1;
    const searchEnd = Math.min(focusPos - 8, start + 30);
    for (let i = start; i < searchEnd; i += 1) {
      if (STRONG_BREAK_RE.test(text[i])) {
        snapped = i + 1;
        break;
      }
    }
    if (snapped === -1) {
      let cursor = start;
      while (
        cursor < focusPos - 4 &&
        cursor > 0 &&
        ASCII_WORD_RE.test(text[cursor - 1]) &&
        ASCII_WORD_RE.test(text[cursor])
      ) {
        cursor += 1;
      }
      if (cursor !== start) {
        snapped = cursor;
      } else {
        for (let i = start; i < Math.min(focusPos - 12, start + 22); i += 1) {
          if (SOFT_BREAK_RE.test(text[i])) {
            snapped = i + 1;
            break;
          }
        }
      }
    }
    if (snapped !== -1 && snapped < focusPos) {
      start = snapped;
    }
    while (start < focusPos && /\s/.test(text[start])) {
      start += 1;
    }
  }

  if (end < len) {
    let snapped = -1;
    const lookAheadLimit = Math.min(len, end + 34);
    for (let i = end; i < lookAheadLimit; i += 1) {
      if (STRONG_BREAK_RE.test(text[i])) {
        snapped = i + 1;
        break;
      }
    }
    if (snapped === -1) {
      let cursor = end;
      while (
        cursor < len &&
        cursor < end + 24 &&
        ASCII_WORD_RE.test(text[cursor - 1]) &&
        ASCII_WORD_RE.test(text[cursor])
      ) {
        cursor += 1;
      }
      if (cursor !== end) {
        snapped = cursor;
      } else {
        for (let i = end; i >= Math.max(focusPos + 40, end - 24); i -= 1) {
          if (SOFT_BREAK_RE.test(text[i])) {
            snapped = i;
            break;
          }
        }
      }
    }
    if (snapped !== -1 && snapped > focusPos) {
      end = snapped;
    }
  }

  const slice = text.slice(start, end).trim();
  const prefix = start > 0 ? '…' : '';
  const suffix = end < len ? '…' : '';
  return `${prefix}${slice}${suffix}`;
}

function findMatchedTermInText(
  originalText: string,
  lowerText: string,
  analyzed: AnalyzedQuery,
): string {
  for (const phrase of analyzed.phrases) {
    const positions = findPreferredOccurrences(originalText, lowerText, phrase, 1);
    if (positions.length > 0) {
      return originalText.slice(positions[0], positions[0] + phrase.length);
    }
  }
  if (analyzed.phrases.length === 0 && analyzed.normalized.length >= 2) {
    const positions = findPreferredOccurrences(
      originalText,
      lowerText,
      analyzed.normalized,
      1,
    );
    if (positions.length > 0) {
      return originalText.slice(
        positions[0],
        positions[0] + analyzed.normalized.length,
      );
    }
  }
  let best = '';
  let bestWeight = -1;
  for (const concept of analyzed.concepts) {
    for (const variant of concept.variants) {
      const positions = findPreferredOccurrences(
        originalText,
        lowerText,
        variant.term,
        1,
      );
      if (positions.length > 0) {
        const candidate = originalText.slice(
          positions[0],
          positions[0] + variant.term.length,
        );
        if (
          variant.weight > bestWeight ||
          (variant.weight === bestWeight && candidate.length > best.length)
        ) {
          best = candidate;
          bestWeight = variant.weight;
        }
      }
    }
  }
  return best || analyzed.highlightTerms[0] || '';
}

function selectDocHighlightTerms(
  sections: PreparedSection[],
  analyzed: AnalyzedQuery,
): string[] {
  const baseTerms =
    analyzed.phrases.length > 0
      ? [
          ...analyzed.phrases,
          ...analyzed.highlightTerms.filter(
            (term) => !analyzed.phrases.some((ph) => ph !== term && ph.includes(term)),
          ),
        ]
      : analyzed.highlightTerms;

  const present: string[] = [];
  const seen = new Set<string>();
  for (const term of baseTerms) {
    const lower = term.toLowerCase();
    if (!lower || seen.has(lower)) {
      continue;
    }
    const found = sections.some(
      (sec) => sec.textL.includes(lower) || sec.headingL.includes(lower),
    );
    if (found) {
      seen.add(lower);
      present.push(term);
    }
  }
  return present.length > 0 ? present : baseTerms;
}

function conceptMatchesText(textL: string, concept: QueryConcept): boolean {
  for (let i = 0; i < concept.variants.length; i += 1) {
    if (textL.includes(concept.variants[i].term)) {
      return true;
    }
  }
  return false;
}

export function extractSnippetsForLoadedDoc(
  doc: SearchDocMeta,
  analyzed: AnalyzedQuery,
): {snippets: SearchContextSnippet[]; loaded: boolean} {
  const sections = store.docSections.get(doc.i);
  if (!sections) {
    return {snippets: [], loaded: false};
  }

  const docHighlightTerms = selectDocHighlightTerms(sections, analyzed);

  interface Cand {
    secIdx: number;
    pos: number;
    score: number;
    snippet: SearchContextSnippet;
  }

  const candidates: Cand[] = [];

  for (let secIdx = 0; secIdx < sections.length; secIdx += 1) {
    const sec = sections[secIdx];
    const headingMatched =
      analyzed.concepts.some((c) => conceptMatchesText(sec.headingL, c)) ||
      analyzed.phrases.some((ph) => sec.headingL.includes(ph));
    const posScoreMap = new Map<number, number>();
    const posTermMap = new Map<number, {term: string; priority: number}>();

    const recordHit = (
      pos: number,
      boost: number,
      term: string,
      priority: number,
    ) => {
      posScoreMap.set(pos, (posScoreMap.get(pos) || 0) + boost);
      const prev = posTermMap.get(pos);
      if (
        !prev ||
        priority > prev.priority ||
        (priority === prev.priority && term.length > prev.term.length)
      ) {
        posTermMap.set(pos, {term, priority});
      }
    };

    for (const phrase of analyzed.phrases) {
      for (const pos of findPreferredOccurrences(sec.text, sec.textL, phrase, 5)) {
        recordHit(pos, 60, phrase, 5);
      }
    }

    if (analyzed.phrases.length === 0 && analyzed.normalized.length >= 2) {
      for (const pos of findPreferredOccurrences(
        sec.text,
        sec.textL,
        analyzed.normalized,
        4,
      )) {
        recordHit(pos, 45, analyzed.normalized, 4);
      }
    }

    for (const concept of analyzed.concepts) {
      let foundPrimary = false;
      for (const variant of concept.variants) {
        if (foundPrimary && variant.kind === 'sub') {
          continue;
        }
        const positions = findPreferredOccurrences(
          sec.text,
          sec.textL,
          variant.term,
          4,
        );
        if (positions.length > 0) {
          if (variant.kind === 'exact' || variant.kind === 'stem') {
            foundPrimary = true;
          }
          const boost = Math.round(variant.weight * 26);
          const priority =
            variant.kind === 'exact' || variant.kind === 'stem'
              ? 3
              : variant.kind === 'prefix' || variant.kind === 'fuzzy'
                ? 2
                : variant.kind === 'synonym'
                  ? 1
                  : 0;
          for (const pos of positions) {
            recordHit(pos, boost, variant.term, priority);
          }
        }
      }
    }

    if (posScoreMap.size > 0) {
      const scoredPos = Array.from(posScoreMap.entries()).map(([pos, base]) => {
        const wStart = Math.max(0, pos - SNIPPET_BEFORE_CHARS);
        const wEnd = Math.min(sec.textL.length, pos + SNIPPET_AFTER_CHARS);
        const winL = sec.textL.slice(wStart, wEnd);

        let distinctConcepts = 0;
        for (const concept of analyzed.concepts) {
          if (conceptMatchesText(winL, concept)) {
            distinctConcepts += 1;
          }
        }
        let phraseHit = 0;
        for (const ph of analyzed.phrases) {
          if (winL.includes(ph)) {
            phraseHit += 1;
          }
        }
        return {
          pos,
          score:
            base +
            distinctConcepts * 32 +
            phraseHit * 50 +
            (headingMatched ? 12 : 0),
        };
      });

      scoredPos.sort((a, b) => b.score - a.score || a.pos - b.pos);

      const occCache = new Map<string, number[]>();
      const chosen: number[] = [];
      for (const item of scoredPos) {
        if (chosen.length >= 3) {
          break;
        }
        if (chosen.some((p) => Math.abs(p - item.pos) < 165)) {
          continue;
        }
        chosen.push(item.pos);

        const hitInfo = posTermMap.get(item.pos);
        const hitLen = hitInfo ? hitInfo.term.length : 0;
        const focusTerm =
          hitLen > 0
            ? sec.text.slice(item.pos, item.pos + hitLen)
            : docHighlightTerms[0] || '';
        const focusLower = focusTerm.toLowerCase();
        let allFocusPositions = occCache.get(focusLower);
        if (!allFocusPositions) {
          allFocusPositions = focusLower
            ? findPreferredOccurrences(sec.text, sec.textL, focusLower)
            : [];
          occCache.set(focusLower, allFocusPositions);
        }
        let occ = allFocusPositions.indexOf(item.pos);
        if (occ < 0) {
          occ = allFocusPositions.filter((p) => p < item.pos).length;
        }
        const {pre, suf} = extractContextAnchors(sec.text, item.pos, focusTerm.length);

        candidates.push({
          secIdx,
          pos: item.pos,
          score: item.score,
          snippet: {
            heading: sec.heading,
            headingId: sec.headingId,
            text: carveSnippetWindow(sec.text, item.pos),
            url: buildSearchJumpUrl({
              slug: doc.s,
              headingId: sec.headingId,
              focusTerm,
              highlightTerms: docHighlightTerms,
              pre,
              suf,
              occ,
              isHeadingMatch: false,
            }),
            isHeadingMatch: false,
          },
        });
      }
    } else if (headingMatched && sec.text) {
      const headingFocus = findMatchedTermInText(
        sec.heading,
        sec.headingL,
        analyzed,
      );
      candidates.push({
        secIdx,
        pos: 0,
        score: 24,
        snippet: {
          heading: sec.heading,
          headingId: sec.headingId,
          text: carveSnippetWindow(sec.text, 0),
          url: buildSearchJumpUrl({
            slug: doc.s,
            headingId: sec.headingId,
            focusTerm: headingFocus,
            highlightTerms: docHighlightTerms,
            isHeadingMatch: true,
          }),
          isHeadingMatch: true,
        },
      });
    }
  }

  candidates.sort(
    (a, b) => b.score - a.score || a.secIdx - b.secIdx || a.pos - b.pos,
  );

  const selected: Cand[] = [];
  const deferred: Cand[] = [];
  const seenSecs = new Set<number>();
  for (const cand of candidates) {
    if (!seenSecs.has(cand.secIdx)) {
      seenSecs.add(cand.secIdx);
      selected.push(cand);
    } else {
      deferred.push(cand);
    }
  }

  return {
    snippets: [...selected, ...deferred]
      .slice(0, MAX_SNIPPETS_PER_ARTICLE)
      .map((c) => c.snippet),
    loaded: true,
  };
}

function docContainsExactPhrase(docId: number, phrase: string): boolean {
  const prep = store.preparedDocs[docId];
  if (
    prep &&
    (prep.titleL.includes(phrase) ||
      prep.descL.includes(phrase) ||
      prep.catPathL.includes(phrase) ||
      prep.keywordsL.includes(phrase) ||
      prep.headingsL.some((h) => h.includes(phrase)))
  ) {
    return true;
  }
  const sections = store.docSections.get(docId);
  if (!sections) {
    return false;
  }
  return sections.some((s) => s.textL.includes(phrase));
}

/* ==========================================================================
   BM25F Multi-Field Ranking Engine
   ========================================================================== */

const BM25_K1 = 1.4;
const FIELD_WEIGHTS: [number, number, number, number] = [6.5, 3.2, 2.4, 1.0];
const FIELD_B: [number, number, number, number] = [0.55, 0.45, 0.45, 0.7];

function computeBm25fContribution(
  docLengths: [number, number, number, number],
  avgDl: [number, number, number, number],
  tfs: [number, number, number, number],
  idf: number,
): number {
  let pseudoTf = 0;
  for (let f = 0; f < 4; f += 1) {
    const tf = tfs[f];
    if (tf <= 0) {
      continue;
    }
    const norm = 1 - FIELD_B[f] + FIELD_B[f] * (docLengths[f] / Math.max(1, avgDl[f]));
    pseudoTf += (FIELD_WEIGHTS[f] * tf) / norm;
  }
  if (pseudoTf <= 0) {
    return 0;
  }
  return idf * ((pseudoTf * (BM25_K1 + 1)) / (pseudoTf + BM25_K1));
}

function fnv1aQuick(term: string, shardCount: number): number {
  let h = 2166136261;
  for (let i = 0; i < term.length; i += 1) {
    h ^= term.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % shardCount;
}

/**
 * Execute full BM25F search over sharded inverted index.
 * Fetches ONLY the needed posting shards (typically 1-5 tiny files), never the full corpus.
 */
export async function executeSiteSearch(
  rawQuery: string,
  baseUrl: string,
  version: string,
  locale = 'zh-Hans',
): Promise<{result: SearchRunResult; analyzed: AnalyzedQuery}> {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const {meta, vocab} = await preloadSearchIndex(baseUrl, version);
  const shardCount = meta.shardCount || 64;
  const activeLocale = meta.locale || locale;
  const analyzed = analyzeSearchQuery(rawQuery, vocab, shardCount, activeLocale);

  if (analyzed.concepts.length === 0 && analyzed.phrases.length === 0) {
    return {
      analyzed,
      result: {
        columns: [],
        articles: [],
        highlightTerms: analyzed.highlightTerms,
        analysis: analyzed.summary,
        usedPartialMatch: false,
        totalContextHits: 0,
        searchTimeMs: 0,
      },
    };
  }

  await ensurePostingShards(baseUrl, meta.version || version, analyzed.neededShards);

  const totalDocs = meta.docs.length;
  const avgDl = meta.avgDl;
  const hasReleaseIntent = RELEASE_INTENT_RE.test(analyzed.normalized);

  // 1. Build excluded document set (`-term`)
  const excludedDocs = new Set<number>();
  for (const exTerm of analyzed.excludeTerms) {
    const shardId = fnv1aQuick(exTerm, shardCount);
    const postings = getPostingsForTerm(exTerm, shardCount, shardId);
    if (postings) {
      for (let p = 0; p < postings.length; p += 6) {
        excludedDocs.add(postings[p]);
      }
    }
  }
  if (analyzed.excludes.length > 0) {
    for (let i = 0; i < store.preparedDocs.length; i += 1) {
      const prep = store.preparedDocs[i];
      for (const ex of analyzed.excludes) {
        if (prep.titleL.includes(ex) || prep.catPathL.includes(ex)) {
          excludedDocs.add(i);
          break;
        }
      }
    }
  }

  // 2. Score every candidate document via BM25F across query concepts
  interface DocAcc {
    bm25: number;
    matchedConcepts: number;
    exactConceptMatches: number;
    totalOccurrences: number;
    hasTitleOrHeading: boolean;
    hasBody: boolean;
    sectionMasks: number[];
  }
  const docAccMap = new Map<number, DocAcc>();

  for (let cIdx = 0; cIdx < analyzed.concepts.length; cIdx += 1) {
    const concept = analyzed.concepts[cIdx];
    const conceptBestByDoc = new Map<
      number,
      {
        score: number;
        isExact: boolean;
        occurrences: number;
        hasTH: boolean;
        hasBody: boolean;
        secMask: number;
      }
    >();

    for (const variant of concept.variants) {
      const shardId = fnv1aQuick(variant.term, shardCount);
      const postings = getPostingsForTerm(variant.term, shardCount, shardId);
      if (!postings || postings.length === 0) {
        continue;
      }

      const df = postings.length / 6;
      const idf = Math.log(1 + (totalDocs - df + 0.5) / (df + 0.5));

      for (let p = 0; p < postings.length; p += 6) {
        const docId = postings[p];
        if (excludedDocs.has(docId)) {
          continue;
        }
        const titleTF = postings[p + 1];
        const headingTF = postings[p + 2];
        const metaTF = postings[p + 3];
        const bodyTF = postings[p + 4];
        const secMask = postings[p + 5];

        const docMeta = meta.docs[docId];
        if (!docMeta) {
          continue;
        }

        const rawScore =
          computeBm25fContribution(
            docMeta.dl,
            avgDl,
            [titleTF, headingTF, metaTF, bodyTF],
            idf,
          ) * variant.weight;

        const occurrences = titleTF + headingTF + bodyTF;
        const hasTH = titleTF > 0 || headingTF > 0;
        const hasBody = bodyTF > 0;
        const isExact = variant.kind === 'exact' || variant.kind === 'stem';

        const prev = conceptBestByDoc.get(docId);
        if (!prev) {
          conceptBestByDoc.set(docId, {
            score: rawScore,
            isExact,
            occurrences,
            hasTH,
            hasBody,
            secMask,
          });
        } else {
          const higher = Math.max(prev.score, rawScore);
          const lower = Math.min(prev.score, rawScore);
          prev.score = higher + lower * 0.12;
          prev.isExact = prev.isExact || isExact;
          prev.occurrences = Math.max(prev.occurrences, occurrences);
          prev.hasTH = prev.hasTH || hasTH;
          prev.hasBody = prev.hasBody || hasBody;
          prev.secMask = (prev.secMask | secMask) >>> 0;
        }
      }
    }

    // Fallback metadata substring scan for single-character CJK or unindexed punctuation queries
    if (conceptBestByDoc.size === 0 && concept.raw.length >= 1) {
      for (let docId = 0; docId < store.preparedDocs.length; docId += 1) {
        if (excludedDocs.has(docId)) {
          continue;
        }
        const prep = store.preparedDocs[docId];
        const inTitle = prep.titleL.includes(concept.raw);
        const inHeading = prep.headingsL.some((h) => h.includes(concept.raw));
        const inMeta =
          prep.descL.includes(concept.raw) ||
          prep.catPathL.includes(concept.raw) ||
          prep.keywordsL.includes(concept.raw);
        if (inTitle || inHeading || inMeta) {
          conceptBestByDoc.set(docId, {
            score: (inTitle ? 12 : 0) + (inHeading ? 6 : 0) + (inMeta ? 4 : 0),
            isExact: true,
            occurrences: 1,
            hasTH: inTitle || inHeading,
            hasBody: false,
            secMask: 0,
          });
        }
      }
    }

    for (const [docId, hit] of conceptBestByDoc.entries()) {
      let acc = docAccMap.get(docId);
      if (!acc) {
        acc = {
          bm25: 0,
          matchedConcepts: 0,
          exactConceptMatches: 0,
          totalOccurrences: 0,
          hasTitleOrHeading: false,
          hasBody: false,
          sectionMasks: [],
        };
        docAccMap.set(docId, acc);
      }
      acc.bm25 += hit.score;
      acc.matchedConcepts += 1;
      if (hit.isExact) {
        acc.exactConceptMatches += 1;
      }
      acc.totalOccurrences += hit.occurrences;
      acc.hasTitleOrHeading = acc.hasTitleOrHeading || hit.hasTH;
      acc.hasBody = acc.hasBody || hit.hasBody;
      if (hit.secMask !== 0) {
        acc.sectionMasks.push(hit.secMask);
      }
    }
  }

  // 3. Apply query coverage, same-section proximity bitmask boost, phrase bonuses, and section weighting
  const totalConcepts = Math.max(1, analyzed.concepts.length);
  let maxMatchedConcepts = 0;
  for (const acc of docAccMap.values()) {
    if (acc.matchedConcepts > maxMatchedConcepts) {
      maxMatchedConcepts = acc.matchedConcepts;
    }
  }
  const hasFullCoverageDoc = maxMatchedConcepts >= totalConcepts;

  const minRequiredConcepts =
    totalConcepts <= 2
      ? Math.max(1, maxMatchedConcepts)
      : Math.min(maxMatchedConcepts, Math.max(2, Math.ceil(totalConcepts * 0.5)));

  const usedPartialMatch =
    totalConcepts >= 2 && !hasFullCoverageDoc && docAccMap.size > 0;

  const rankedMatches: SearchArticleMatch[] = [];

  for (const [docId, acc] of docAccMap.entries()) {
    if (acc.matchedConcepts < minRequiredConcepts) {
      continue;
    }

    const prep = store.preparedDocs[docId];
    const docMeta = prep.meta;
    let finalScore = acc.bm25;

    const coverageRatio = acc.matchedConcepts / totalConcepts;
    finalScore *= 0.45 + 0.55 * coverageRatio * coverageRatio;
    if (acc.matchedConcepts === totalConcepts) {
      finalScore += 8 + totalConcepts * 2.5;
    }
    finalScore += acc.exactConceptMatches * 4.5;

    for (const concept of analyzed.concepts) {
      if (prep.titleL.includes(concept.raw)) {
        finalScore += 12;
      } else if (prep.headingsL.some((h) => h.includes(concept.raw))) {
        finalScore += 7.5;
      }
    }

    // Same-section co-occurrence proximity bonus via 31-bit section bitmask
    if (acc.sectionMasks.length >= 2) {
      let commonMask = acc.sectionMasks[0];
      let pairCooccurs = 0;
      for (let i = 1; i < acc.sectionMasks.length; i += 1) {
        commonMask &= acc.sectionMasks[i];
        if ((acc.sectionMasks[i - 1] & acc.sectionMasks[i]) !== 0) {
          pairCooccurs += 1;
        }
      }
      if (commonMask !== 0) {
        finalScore += 9.5;
      } else if (pairCooccurs > 0) {
        finalScore += pairCooccurs * 3.5;
      }
    }

    // Exact phrase & title match bonus
    const cleanFull = analyzed.normalized.replace(/"/g, '').trim();
    if (cleanFull && prep.titleL === cleanFull) {
      finalScore += 45;
    } else if (cleanFull && prep.titleL.includes(cleanFull)) {
      finalScore += 18;
    }
    for (const ph of analyzed.phrases) {
      if (prep.titleL.includes(ph)) {
        finalScore += 24;
      } else if (prep.headingsL.some((h) => h.includes(ph))) {
        finalScore += 14;
      } else if (prep.descL.includes(ph)) {
        finalScore += 10;
      }
    }

    // Section-group priority weighting (keeps core docs above release logs unless searching versions)
    const sectionBoost =
      docMeta.y === 'release' && hasReleaseIntent
        ? 1.15
        : SECTION_GROUP_BOOST[docMeta.y] ?? 1.0;
    finalScore *= sectionBoost;

    // Mild recency tiebreaker (0..1.5 pts)
    if (docMeta.u) {
      const y = Number.parseInt(docMeta.u.slice(0, 4), 10);
      if (Number.isFinite(y)) {
        finalScore += Math.max(0, Math.min(1.5, (y - 2022) * 0.35));
      }
    }

    const matchedHeadings: Array<{text: string; id: string; url: string}> = [];
    for (let hIdx = 0; hIdx < docMeta.h.length; hIdx += 1) {
      const [hText, hId] = docMeta.h[hIdx];
      const hLower = prep.headingsL[hIdx];
      const matched =
        analyzed.concepts.some((c) => conceptMatchesText(hLower, c)) ||
        analyzed.phrases.some((ph) => hLower.includes(ph));
      if (matched) {
        const headingFocus = findMatchedTermInText(hText, hLower, analyzed);
        matchedHeadings.push({
          text: hText,
          id: hId,
          url: buildSearchJumpUrl({
            slug: docMeta.s,
            headingId: hId,
            focusTerm: headingFocus,
            highlightTerms: analyzed.highlightTerms,
            isHeadingMatch: true,
          }),
        });
      }
    }

    const {snippets, loaded} = extractSnippetsForLoadedDoc(docMeta, analyzed);

    rankedMatches.push({
      doc: docMeta,
      score: finalScore,
      matchedConcepts: acc.matchedConcepts,
      totalConcepts,
      matchedHeadings: matchedHeadings.slice(0, 6),
      snippets,
      contextLoaded: loaded,
      totalOccurrences: Math.max(acc.totalOccurrences, matchedHeadings.length),
      hasTitleOrHeadingMatch: acc.hasTitleOrHeading || matchedHeadings.length > 0,
      hasBodyMatch: acc.hasBody,
    });
  }

  rankedMatches.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    return b.doc.u.localeCompare(a.doc.u);
  });

  // 4. Verify top candidate bodies on-demand for `"quoted phrases"`
  let verifiedMatches = rankedMatches;
  if (analyzed.phrases.length > 0 && rankedMatches.length > 0) {
    const verifyLimit = Math.min(rankedMatches.length, 30);
    const idsToVerify = rankedMatches.slice(0, verifyLimit).map((m) => m.doc.i);
    await ensureDocContextsLoaded(baseUrl, meta.version || version, idsToVerify);

    verifiedMatches = [];
    for (const match of rankedMatches) {
      const passesAllPhrases = analyzed.phrases.every((ph) =>
        docContainsExactPhrase(match.doc.i, ph),
      );
      if (passesAllPhrases) {
        const {snippets, loaded} = extractSnippetsForLoadedDoc(match.doc, analyzed);
        verifiedMatches.push({
          ...match,
          snippets,
          contextLoaded: loaded,
        });
      }
    }
  }

  // 5. Compute matched article counts per column & match columns directly
  const articleHitsByColId = new Map<string, number>();
  let totalContextHits = 0;
  for (const m of verifiedMatches) {
    totalContextHits += m.totalOccurrences;
    const path = m.doc.c;
    for (let i = 0; i < path.length; i += 1) {
      const colId = path.slice(0, i + 1).join('/');
      articleHitsByColId.set(colId, (articleHitsByColId.get(colId) || 0) + 1);
    }
  }

  const matchedColumns: SearchColumnMatch[] = [];
  for (const prepCol of store.preparedColumns) {
    const {column} = prepCol;
    if (
      analyzed.excludes.some(
        (ex) => prepCol.ownTextL.includes(ex) || prepCol.fullPathL.includes(ex),
      )
    ) {
      continue;
    }

    let ownHits = 0;
    let pathHits = 0;
    let colScore = 0;

    for (const concept of analyzed.concepts) {
      let bestOwnWeight = 0;
      let bestPathWeight = 0;
      for (const variant of concept.variants) {
        if (
          prepCol.shortLabelL.includes(variant.term) ||
          prepCol.titleL.includes(variant.term)
        ) {
          bestOwnWeight = Math.max(bestOwnWeight, variant.weight * 48);
        } else if (prepCol.descL.includes(variant.term)) {
          bestOwnWeight = Math.max(bestOwnWeight, variant.weight * 22);
        }
        if (prepCol.fullPathL.includes(variant.term)) {
          bestPathWeight = Math.max(bestPathWeight, variant.weight * 14);
        }
      }
      if (bestOwnWeight > 0) {
        ownHits += 1;
        pathHits += 1;
        colScore += bestOwnWeight;
      } else if (bestPathWeight > 0) {
        pathHits += 1;
        colScore += bestPathWeight;
      }
    }

    if (ownHits === 0) {
      continue;
    }
    const minColHits =
      totalConcepts <= 2 ? totalConcepts : Math.max(1, Math.ceil(totalConcepts * 0.5));
    if (pathHits < minColHits && !usedPartialMatch) {
      continue;
    }

    const cleanFull = analyzed.normalized.replace(/"/g, '').trim();
    if (
      cleanFull &&
      (prepCol.shortLabelL === cleanFull || prepCol.titleL === cleanFull)
    ) {
      colScore += 140;
    } else if (
      cleanFull &&
      (prepCol.shortLabelL.includes(cleanFull) || prepCol.titleL.includes(cleanFull))
    ) {
      colScore += 75;
    }

    const hitCount = articleHitsByColId.get(column.id) || 0;
    colScore += Math.min(24, hitCount * 2);
    if (column.href) {
      colScore += 6;
    }

    matchedColumns.push({
      column,
      score: colScore,
      matchedArticleCount: hitCount,
      directMatch: true,
    });
  }

  matchedColumns.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    return b.column.docCount - a.column.docCount;
  });

  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    analyzed,
    result: {
      columns: matchedColumns,
      articles: verifiedMatches,
      highlightTerms: analyzed.highlightTerms,
      analysis: analyzed.summary,
      usedPartialMatch,
      totalContextHits,
      searchTimeMs: Math.max(0.1, Number((t1 - t0).toFixed(1))),
    },
  };
}
