/**
 * Shared URL encoding/decoding and boundary-aware matching helpers for jumping
 * from `/search` directly to the exact matched keyword inside an article.
 */

export const SEARCH_JUMP_TERM_PARAM = 'hl';
export const SEARCH_JUMP_PRE_PARAM = 'hlp';
export const SEARCH_JUMP_SUF_PARAM = 'hls';
export const SEARCH_JUMP_OCC_PARAM = 'hlo';
export const SEARCH_JUMP_MODE_PARAM = 'hlm';

export const SEARCH_JUMP_PARAM_KEYS = [
  SEARCH_JUMP_TERM_PARAM,
  SEARCH_JUMP_PRE_PARAM,
  SEARCH_JUMP_SUF_PARAM,
  SEARCH_JUMP_OCC_PARAM,
  SEARCH_JUMP_MODE_PARAM,
] as const;

export const MAX_JUMP_HIGHLIGHT_TERMS = 6;
export const CONTEXT_ANCHOR_CHARS = 18;

export interface SearchJumpTarget {
  /** Primary matched keyword/phrase to focus at the clicked snippet location. */
  focusTerm: string;
  /** All terms to highlight across the article (always begins with focusTerm). */
  highlightTerms: string[];
  /** Preceding plain-text context immediately before focusTerm. */
  pre: string;
  /** Following plain-text context immediately after focusTerm. */
  suf: string;
  /** 0-based occurrence index of focusTerm inside its section (tiebreaker). */
  occ: number;
  /** Heading anchor ID decoded from `#hash` (empty string for intro section). */
  headingId: string;
  /** Whether the click targeted the section heading itself rather than body text. */
  isHeadingMatch: boolean;
}

export interface BuildSearchJumpUrlOptions {
  slug: string;
  headingId?: string;
  focusTerm?: string;
  highlightTerms?: string[];
  pre?: string;
  suf?: string;
  occ?: number;
  isHeadingMatch?: boolean;
}

const ASCII_LETTER_RE = /[A-Za-z]/;
const SHORT_ASCII_TERM_RE = /^[a-z0-9]{1,3}$/i;

function splitHref(href: string): {pathname: string; search: string; hash: string} {
  const hashIdx = href.indexOf('#');
  const hash = hashIdx >= 0 ? href.slice(hashIdx) : '';
  const beforeHash = hashIdx >= 0 ? href.slice(0, hashIdx) : href;
  const queryIdx = beforeHash.indexOf('?');
  const search = queryIdx >= 0 ? beforeHash.slice(queryIdx) : '';
  const pathname = queryIdx >= 0 ? beforeHash.slice(0, queryIdx) : beforeHash;
  return {pathname, search, hash};
}

function sliceCharsFromStart(text: string, maxChars: number): string {
  const trimmed = text.replace(/\s+/g, ' ').trimEnd();
  if (!trimmed) {
    return '';
  }
  const chars = Array.from(trimmed);
  if (chars.length <= maxChars) {
    return trimmed;
  }
  return chars.slice(0, maxChars).join('').trimEnd();
}

function sliceCharsFromEnd(text: string, maxChars: number): string {
  const trimmed = text.replace(/\s+/g, ' ').trimStart();
  if (!trimmed) {
    return '';
  }
  const chars = Array.from(trimmed);
  if (chars.length <= maxChars) {
    return trimmed;
  }
  return chars.slice(chars.length - maxChars).join('').trimStart();
}

export function extractContextAnchors(
  sectionText: string,
  matchStart: number,
  matchLen: number,
): {pre: string; suf: string} {
  const rawPre = sectionText.slice(Math.max(0, matchStart - 40), matchStart);
  const rawSuf = sectionText.slice(
    matchStart + matchLen,
    Math.min(sectionText.length, matchStart + matchLen + 40),
  );
  return {
    pre: sliceCharsFromEnd(rawPre, CONTEXT_ANCHOR_CHARS),
    suf: sliceCharsFromStart(rawSuf, CONTEXT_ANCHOR_CHARS),
  };
}

/**
 * Checks whether a match `[start, end)` in `originalText` respects clean ASCII
 * word boundaries for short (`<= 3` char) pure-ASCII terms like `gf`, `go`,
 * `gdb`, `orm`, `tx`, preventing noisy hits inside unrelated words while still
 * allowing CamelCase boundaries, acronym plurals, version suffixes, and CJK neighbors.
 */
export function isAsciiWordBoundaryMatch(
  originalText: string,
  start: number,
  end: number,
): boolean {
  const term = originalText.slice(start, end);
  if (!SHORT_ASCII_TERM_RE.test(term)) {
    return true;
  }

  const prev = start > 0 ? originalText[start - 1] : '';
  const next = end < originalText.length ? originalText[end] : '';
  const first = term[0] || '';
  const last = term[term.length - 1] || '';

  if (prev && ASCII_LETTER_RE.test(prev) && ASCII_LETTER_RE.test(first)) {
    const isCamelBoundary =
      prev === prev.toLowerCase() &&
      first === first.toUpperCase() &&
      first !== first.toLowerCase();
    if (!isCamelBoundary) {
      return false;
    }
  }

  if (next && ASCII_LETTER_RE.test(next) && ASCII_LETTER_RE.test(last)) {
    const isAllUpper =
      term.length >= 2 &&
      term === term.toUpperCase() &&
      term !== term.toLowerCase();
    const afterNext = end + 1 < originalText.length ? originalText[end + 1] : '';
    const isAcronymPlural =
      isAllUpper &&
      next === 's' &&
      (!afterNext || !ASCII_LETTER_RE.test(afterNext));
    const isVersionSuffix =
      (next === 'v' || next === 'V') && Boolean(afterNext && /\d/.test(afterNext));
    if (!isAcronymPlural && !isVersionSuffix) {
      return false;
    }
  }

  return true;
}

export function findPreferredOccurrences(
  originalText: string,
  lowerText: string,
  needleLower: string,
  maxPositions = Infinity,
): number[] {
  if (!needleLower) {
    return [];
  }
  const bounded: number[] = [];
  const all: number[] = [];
  const isShortAscii = SHORT_ASCII_TERM_RE.test(needleLower);
  const step = Math.max(1, needleLower.length);

  let offset = 0;
  while (offset < lowerText.length) {
    const idx = lowerText.indexOf(needleLower, offset);
    if (idx === -1) {
      break;
    }
    if (!isShortAscii) {
      bounded.push(idx);
      if (bounded.length >= maxPositions) {
        return bounded;
      }
    } else {
      if (all.length < maxPositions) {
        all.push(idx);
      }
      if (isAsciiWordBoundaryMatch(originalText, idx, idx + needleLower.length)) {
        bounded.push(idx);
        if (bounded.length >= maxPositions) {
          return bounded;
        }
      }
    }
    offset = idx + step;
  }

  return bounded.length > 0 ? bounded : all;
}

export function normalizeHighlightTermList(
  focusTerm: string | undefined,
  extraTerms: string[] | undefined,
): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];

  const pushTerm = (raw: string | undefined) => {
    const clean = (raw || '').trim();
    if (!clean) {
      return;
    }
    const key = clean.toLowerCase();
    if (seen.has(key)) {
      return;
    }
    seen.add(key);
    ordered.push(clean);
  };

  pushTerm(focusTerm);
  if (extraTerms) {
    for (const term of extraTerms) {
      if (ordered.length >= MAX_JUMP_HIGHLIGHT_TERMS) {
        break;
      }
      pushTerm(term);
    }
  }

  return ordered.slice(0, MAX_JUMP_HIGHLIGHT_TERMS);
}

export function buildSearchJumpUrl({
  slug,
  headingId = '',
  focusTerm,
  highlightTerms,
  pre,
  suf,
  occ = 0,
  isHeadingMatch = false,
}: BuildSearchJumpUrlOptions): string {
  const {pathname, search, hash: existingHash} = splitHref(slug);
  const params = new URLSearchParams(search);

  for (const key of SEARCH_JUMP_PARAM_KEYS) {
    params.delete(key);
  }

  const terms = normalizeHighlightTermList(focusTerm, highlightTerms);
  for (const term of terms) {
    params.append(SEARCH_JUMP_TERM_PARAM, term);
  }

  if (terms.length > 0) {
    if (isHeadingMatch) {
      params.set(SEARCH_JUMP_MODE_PARAM, 'h');
    } else {
      if (pre) {
        params.set(SEARCH_JUMP_PRE_PARAM, pre);
      }
      if (suf) {
        params.set(SEARCH_JUMP_SUF_PARAM, suf);
      }
      if (occ > 0) {
        params.set(SEARCH_JUMP_OCC_PARAM, String(occ));
      }
    }
  }

  const qs = params.toString();
  const nextHash = headingId ? `#${headingId}` : existingHash;
  return `${pathname}${qs ? `?${qs}` : ''}${nextHash}`;
}

export function decodeHashId(hash: string): string {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  if (!raw) {
    return '';
  }
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export function parseSearchJumpTarget(
  search: string,
  hash: string,
): SearchJumpTarget | null {
  if (!search) {
    return null;
  }
  const params = new URLSearchParams(search);
  const rawTerms = params
    .getAll(SEARCH_JUMP_TERM_PARAM)
    .map((t) => t.trim())
    .filter(Boolean);

  if (rawTerms.length === 0) {
    return null;
  }

  const highlightTerms = normalizeHighlightTermList(rawTerms[0], rawTerms.slice(1));
  if (highlightTerms.length === 0) {
    return null;
  }

  const pre = params.get(SEARCH_JUMP_PRE_PARAM) || '';
  const suf = params.get(SEARCH_JUMP_SUF_PARAM) || '';
  const occRaw = Number.parseInt(params.get(SEARCH_JUMP_OCC_PARAM) || '0', 10);
  const occ = Number.isFinite(occRaw) && occRaw >= 0 ? occRaw : 0;
  const isHeadingMatch = params.get(SEARCH_JUMP_MODE_PARAM) === 'h';

  return {
    focusTerm: highlightTerms[0],
    highlightTerms,
    pre,
    suf,
    occ,
    headingId: decodeHashId(hash),
    isHeadingMatch,
  };
}

export function stripSearchJumpParamsFromUrl(
  pathname: string,
  search: string,
  hash: string,
): string {
  const params = new URLSearchParams(search);
  let changed = false;
  for (const key of SEARCH_JUMP_PARAM_KEYS) {
    if (params.has(key)) {
      params.delete(key);
      changed = true;
    }
  }
  if (!changed) {
    return `${pathname}${search}${hash}`;
  }
  const qs = params.toString();
  return `${pathname}${qs ? `?${qs}` : ''}${hash}`;
}
