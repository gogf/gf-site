import React, {useCallback, useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {useHistory, useLocation} from '@docusaurus/router';
import useBaseUrl from '@docusaurus/useBaseUrl';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import useIsBrowser from '@docusaurus/useIsBrowser';
import clsx from 'clsx';
import {ChevronDown, ChevronUp, Search, X} from 'lucide-react';
import {EXPAND_CODEBLOCK_EVENT} from '@site/src/components/SearchPage/constants';
import {
  isAsciiWordBoundaryMatch,
  parseSearchJumpTarget,
  stripSearchJumpParamsFromUrl,
  type SearchJumpTarget,
} from '@site/src/components/SearchPage/searchJump';
import OverviewRuler from './OverviewRuler';
import {getSearchLocatorMessages} from './messages';
import {
  clearSearchMatchSummary,
  normalizePathname,
  publishSearchMatchSummary,
  registerSectionJumpHandler,
  type LiveMatch,
  type MatchPreview,
  type MatchSpan,
} from './matchStore';

import styles from './styles.module.css';

const CSS_HIGHLIGHT_ALL = 'gf-search-match';
const CSS_HIGHLIGHT_ACTIVE = 'gf-search-active';
const CSS_HIGHLIGHT_STYLE_ID = 'gf-search-highlight-styles';
const FALLBACK_MARK_ATTR = 'data-gf-search-mark';
const FALLBACK_ACTIVE_ATTR = 'data-gf-search-active';
const MAX_CSS_HIGHLIGHT_MATCHES = 1000;
const MAX_FALLBACK_MARK_MATCHES = 200;
const LAYOUT_STABILIZE_MS = 1600;
const PULSE_DURATION_MS = 1400;

const SKIPPED_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'SVG',
  'TEMPLATE',
  'BUTTON',
  'TEXTAREA',
  'INPUT',
  'SELECT',
  'IFRAME',
  'OBJECT',
  'AUDIO',
  'VIDEO',
]);

const BLOCK_BOUNDARY_TAGS = new Set([
  'ADDRESS',
  'ARTICLE',
  'ASIDE',
  'BLOCKQUOTE',
  'BR',
  'DD',
  'DETAILS',
  'DIALOG',
  'DIV',
  'DL',
  'DT',
  'FIELDSET',
  'FIGCAPTION',
  'FIGURE',
  'FOOTER',
  'FORM',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'HEADER',
  'HR',
  'LI',
  'MAIN',
  'NAV',
  'OL',
  'P',
  'PRE',
  'SECTION',
  'SUMMARY',
  'TABLE',
  'TBODY',
  'TD',
  'TFOOT',
  'TH',
  'THEAD',
  'TR',
  'UL',
]);

const HEADING_SECTION_TAGS = new Set(['H2', 'H3', 'H4']);

interface CharMapping {
  node: Text;
  offset: number;
  sectionId: string;
  inHeading: boolean;
  inTitle: boolean;
}

interface TextStream {
  raw: string;
  lower: string;
  map: Array<CharMapping | null>;
  sectionIds: Set<string>;
  sectionParentMap: Map<string, string>;
}

interface PulseBox {
  id: number;
  top: number;
  left: number;
  width: number;
  height: number;
}

interface LocatorUiState {
  focusTerm: string;
  allTerms: string[];
  activeIndex: number;
  totalMatches: number;
}

interface CssHighlightRegistryLike {
  set(name: string, highlight: unknown): void;
  delete(name: string): boolean;
}

interface HighlightCtorLike {
  new (...ranges: AbstractRange[]): {priority?: number};
}

function getCssHighlightSupport(): {
  registry: CssHighlightRegistryLike;
  HighlightCtor: HighlightCtorLike;
} | null {
  if (typeof window === 'undefined' || typeof CSS === 'undefined') {
    return null;
  }
  const cssAny = CSS as unknown as {highlights?: CssHighlightRegistryLike};
  const winAny = window as unknown as {Highlight?: HighlightCtorLike};
  if (
    cssAny.highlights &&
    typeof cssAny.highlights.set === 'function' &&
    typeof cssAny.highlights.delete === 'function' &&
    typeof winAny.Highlight === 'function'
  ) {
    return {
      registry: cssAny.highlights,
      HighlightCtor: winAny.Highlight,
    };
  }
  return null;
}

function clearCssHighlights(): void {
  const support = getCssHighlightSupport();
  if (!support) {
    return;
  }
  try {
    support.registry.delete(CSS_HIGHLIGHT_ALL);
    support.registry.delete(CSS_HIGHLIGHT_ACTIVE);
  } catch {
    // Ignore cleanup errors on detached documents
  }
}

function clearFallbackMarks(root: ParentNode | null): void {
  const scope = root ?? document;
  const marks = scope.querySelectorAll<HTMLElement>(
    `mark[${FALLBACK_MARK_ATTR}="1"]`,
  );
  if (marks.length === 0) {
    return;
  }
  const parentsToNormalize = new Set<Node>();
  marks.forEach((mark) => {
    const parent = mark.parentNode;
    if (!parent) {
      return;
    }
    try {
      while (mark.firstChild) {
        parent.insertBefore(mark.firstChild, mark);
      }
      parent.removeChild(mark);
      parentsToNormalize.add(parent);
    } catch {
      // Ignore if React already unmounted part of the subtree
    }
  });
  parentsToNormalize.forEach((parent) => {
    try {
      parent.normalize();
    } catch {
      // Ignore normalize failure
    }
  });
}

function findArticleContentRoot(): HTMLElement | null {
  return (
    document.querySelector<HTMLElement>('article .theme-doc-markdown.markdown') ||
    document.querySelector<HTMLElement>('#__blog-post-container.markdown') ||
    document.querySelector<HTMLElement>('article .markdown') ||
    document.querySelector<HTMLElement>('main .markdown')
  );
}

function shouldSkipElement(el: Element): boolean {
  if (SKIPPED_TAGS.has(el.tagName)) {
    return true;
  }
  if (el.getAttribute('aria-hidden') === 'true') {
    return true;
  }
  if (el.hasAttribute('data-copy-markdown-widget')) {
    return true;
  }
  if (el.hasAttribute('data-column-geo-widget')) {
    return true;
  }
  if (el.getAttribute('data-mermaid-source') === 'true') {
    return true;
  }
  const cl = el.classList;
  if (
    cl.contains('docusaurus-mermaid-container') ||
    cl.contains('hash-link')
  ) {
    return true;
  }
  return false;
}

function collectArticleTextStream(root: HTMLElement): TextStream {
  const rawChars: string[] = [];
  const lowerChars: string[] = [];
  const map: Array<CharMapping | null> = [];
  const sectionIds = new Set<string>(['']);
  const sectionParentMap = new Map<string, string>();

  let lastWasSpace = true;
  let currentSectionId = '';
  let currentH2Id = '';
  let currentH3Id = '';
  let currentHeadingEl: HTMLElement | null = null;
  let currentTitleEl: HTMLElement | null = null;

  const pushVirtualSpace = () => {
    if (!lastWasSpace && rawChars.length > 0) {
      rawChars.push(' ');
      lowerChars.push(' ');
      map.push(null);
      lastWasSpace = true;
    }
  };

  const walker = document.createTreeWalker(
    root,
    NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
    {
      acceptNode(node) {
        if (node.nodeType === Node.ELEMENT_NODE) {
          return shouldSkipElement(node as Element)
            ? NodeFilter.FILTER_REJECT
            : NodeFilter.FILTER_ACCEPT;
        }
        return NodeFilter.FILTER_ACCEPT;
      },
    },
  );

  let current = walker.nextNode();
  while (current) {
    if (current.nodeType === Node.ELEMENT_NODE) {
      const el = current as HTMLElement;
      const tag = el.tagName;
      if (BLOCK_BOUNDARY_TAGS.has(tag) || el.classList.contains('token-line')) {
        pushVirtualSpace();
      }
      if (HEADING_SECTION_TAGS.has(tag)) {
        currentHeadingEl = el;
        currentSectionId = el.id || '';
        if (currentSectionId) {
          sectionIds.add(currentSectionId);
          if (tag === 'H2') {
            currentH2Id = currentSectionId;
            currentH3Id = '';
          } else if (tag === 'H3') {
            if (currentH2Id && currentH2Id !== currentSectionId) {
              sectionParentMap.set(currentSectionId, currentH2Id);
            }
            currentH3Id = currentSectionId;
          } else if (tag === 'H4') {
            const parent = currentH3Id || currentH2Id;
            if (parent && parent !== currentSectionId) {
              sectionParentMap.set(currentSectionId, parent);
            }
          }
        }
      } else if (tag === 'H1') {
        currentTitleEl = el;
      }
    } else if (current.nodeType === Node.TEXT_NODE) {
      const textNode = current as Text;
      const value = textNode.nodeValue || '';
      if (value.length > 0) {
        const inHeading = Boolean(
          currentHeadingEl && currentHeadingEl.contains(textNode),
        );
        const inTitle = Boolean(
          currentTitleEl && currentTitleEl.contains(textNode),
        );

        for (let i = 0; i < value.length; i += 1) {
          const ch = value[i];
          if (ch === '\u200B' || ch === '\uFEFF') {
            continue;
          }
          if (/\s/.test(ch)) {
            if (!lastWasSpace) {
              rawChars.push(' ');
              lowerChars.push(' ');
              map.push({
                node: textNode,
                offset: i,
                sectionId: currentSectionId,
                inHeading,
                inTitle,
              });
              lastWasSpace = true;
            }
          } else {
            const low = ch.toLowerCase();
            for (let k = 0; k < low.length; k += 1) {
              rawChars.push(k === 0 ? ch : low[k]);
              lowerChars.push(low[k]);
              map.push({
                node: textNode,
                offset: i,
                sectionId: currentSectionId,
                inHeading,
                inTitle,
              });
            }
            lastWasSpace = false;
          }
        }
      }
    }
    current = walker.nextNode();
  }

  return {
    raw: rawChars.join(''),
    lower: lowerChars.join(''),
    map,
    sectionIds,
    sectionParentMap,
  };
}

function buildMatchPreview(streamRaw: string, span: MatchSpan): MatchPreview {
  const WINDOW_CHARS = 22;
  const beforeRaw = streamRaw.slice(
    Math.max(0, span.start - WINDOW_CHARS),
    span.start,
  );
  const match = streamRaw.slice(span.start, span.end);
  const afterRaw = streamRaw.slice(
    span.end,
    Math.min(streamRaw.length, span.end + WINDOW_CHARS),
  );
  return {
    before: beforeRaw.trimStart(),
    match,
    after: afterRaw.trimEnd(),
  };
}

function getEdgeMappings(
  stream: TextStream,
  start: number,
  end: number,
): {first: CharMapping; last: CharMapping} | null {
  let first: CharMapping | null = null;
  for (let i = start; i < end; i += 1) {
    const entry = stream.map[i];
    if (entry) {
      first = entry;
      break;
    }
  }
  if (!first) {
    return null;
  }
  let last: CharMapping | null = null;
  for (let i = end - 1; i >= start; i -= 1) {
    const entry = stream.map[i];
    if (entry) {
      last = entry;
      break;
    }
  }
  if (!last) {
    return null;
  }
  return {first, last};
}

function createRangeFromSpan(stream: TextStream, span: MatchSpan): Range | null {
  const edges = getEdgeMappings(stream, span.start, span.end);
  if (!edges) {
    return null;
  }
  try {
    const range = document.createRange();
    range.setStart(edges.first.node, edges.first.offset);
    range.setEnd(edges.last.node, edges.last.offset + 1);
    return range;
  } catch {
    return null;
  }
}

function findTermSpans(
  stream: TextStream,
  termLower: string,
  predicate?: (span: MatchSpan) => boolean,
): MatchSpan[] {
  if (!termLower) {
    return [];
  }
  const bounded: MatchSpan[] = [];
  const all: MatchSpan[] = [];
  const step = Math.max(1, termLower.length);
  const needsBoundary = /^[a-z0-9]{1,3}$/i.test(termLower);

  let offset = 0;
  while (offset < stream.lower.length) {
    const idx = stream.lower.indexOf(termLower, offset);
    if (idx === -1) {
      break;
    }
    const end = idx + termLower.length;
    const edges = getEdgeMappings(stream, idx, end);
    if (
      edges &&
      edges.first.sectionId === edges.last.sectionId &&
      edges.first.inHeading === edges.last.inHeading
    ) {
      const span: MatchSpan = {
        start: idx,
        end,
        sectionId: edges.first.sectionId,
        inHeading: edges.first.inHeading,
        inTitle: edges.first.inTitle,
      };
      if (!predicate || predicate(span)) {
        if (!needsBoundary) {
          bounded.push(span);
        } else {
          all.push(span);
          if (isAsciiWordBoundaryMatch(stream.raw, idx, end)) {
            bounded.push(span);
          }
        }
      }
    }
    offset = idx + step;
  }

  return bounded.length > 0 ? bounded : all;
}

function normalizeForContext(str: string): string {
  return str
    .toLowerCase()
    .replace(/[┌┐└┘├┤┬┴┼─│═║╔╗╚╝╠╣╦╩╬·•\s]+/g, '');
}

function countCommonSuffix(a: string, b: string): number {
  let i = a.length - 1;
  let j = b.length - 1;
  let count = 0;
  while (i >= 0 && j >= 0 && a[i] === b[j]) {
    count += 1;
    i -= 1;
    j -= 1;
  }
  return count;
}

function countCommonPrefix(a: string, b: string): number {
  const limit = Math.min(a.length, b.length);
  let count = 0;
  while (count < limit && a[count] === b[count]) {
    count += 1;
  }
  return count;
}

function countBigramOverlap(needle: string, haystack: string): number {
  if (needle.length < 2 || haystack.length < 2) {
    return 0;
  }
  let hits = 0;
  for (let i = 0; i < needle.length - 1; i += 1) {
    if (haystack.includes(needle.slice(i, i + 2))) {
      hits += 1;
    }
  }
  return hits;
}

function scoreContextMatch(
  streamLower: string,
  span: MatchSpan,
  preNorm: string,
  sufNorm: string,
): number {
  if (!preNorm && !sufNorm) {
    return 0;
  }
  const domLeftNorm = normalizeForContext(
    streamLower.slice(Math.max(0, span.start - 72), span.start),
  );
  const domRightNorm = normalizeForContext(
    streamLower.slice(span.end, Math.min(streamLower.length, span.end + 72)),
  );

  const leftCommon = preNorm ? countCommonSuffix(domLeftNorm, preNorm) : 0;
  const rightCommon = sufNorm ? countCommonPrefix(domRightNorm, sufNorm) : 0;
  const leftBigrams = preNorm
    ? countBigramOverlap(preNorm, domLeftNorm.slice(-Math.max(28, preNorm.length + 10)))
    : 0;
  const rightBigrams = sufNorm
    ? countBigramOverlap(sufNorm, domRightNorm.slice(0, Math.max(28, sufNorm.length + 10)))
    : 0;

  return (leftCommon + rightCommon) * 10 + (leftBigrams + rightBigrams) * 2;
}

function pickBestCandidate(
  candidates: MatchSpan[],
  streamLower: string,
  preNorm: string,
  sufNorm: string,
  expectedOcc: number,
  useOccTiebreak: boolean,
): {span: MatchSpan; score: number} | null {
  if (candidates.length === 0) {
    return null;
  }
  let best = candidates[0];
  let bestScore = scoreContextMatch(streamLower, best, preNorm, sufNorm);
  let bestOccDist = useOccTiebreak ? Math.abs(0 - expectedOcc) : 0;

  for (let i = 1; i < candidates.length; i += 1) {
    const cand = candidates[i];
    const score = scoreContextMatch(streamLower, cand, preNorm, sufNorm);
    const occDist = useOccTiebreak ? Math.abs(i - expectedOcc) : i;

    if (score > bestScore + 5) {
      best = cand;
      bestScore = score;
      bestOccDist = occDist;
    } else if (Math.abs(score - bestScore) <= 5) {
      if (occDist < bestOccDist || (occDist === bestOccDist && score > bestScore)) {
        best = cand;
        bestScore = score;
        bestOccDist = occDist;
      }
    }
  }

  return {span: best, score: bestScore};
}

function resolveSectionIdInStream(
  stream: TextStream,
  requestedId: string,
): {sectionId: string; found: boolean} {
  if (!requestedId) {
    return {sectionId: '', found: true};
  }
  if (stream.sectionIds.has(requestedId)) {
    return {sectionId: requestedId, found: true};
  }
  const lower = requestedId.toLowerCase();
  for (const id of stream.sectionIds) {
    if (id.toLowerCase() === lower) {
      return {sectionId: id, found: true};
    }
  }
  return {sectionId: requestedId, found: false};
}

function locateTargetAndMatches(
  stream: TextStream,
  target: SearchJumpTarget,
): {matches: LiveMatch[]; activeIndex: number} {
  const focusLower = target.focusTerm.toLowerCase();
  const preNorm = normalizeForContext(target.pre);
  const sufNorm = normalizeForContext(target.suf);
  const {sectionId: resolvedSectionId, found: hasSection} =
    resolveSectionIdInStream(stream, target.headingId);

  let targetSpan: MatchSpan | null = null;

  if (target.isHeadingMatch) {
    if (hasSection && resolvedSectionId) {
      const inHeadingFocus = findTermSpans(
        stream,
        focusLower,
        (s) => s.sectionId === resolvedSectionId && s.inHeading,
      );
      if (inHeadingFocus.length > 0) {
        targetSpan = inHeadingFocus[0];
      } else {
        for (const term of target.highlightTerms) {
          const hits = findTermSpans(
            stream,
            term.toLowerCase(),
            (s) => s.sectionId === resolvedSectionId && s.inHeading,
          );
          if (hits.length > 0) {
            targetSpan = hits[0];
            break;
          }
        }
      }
    }
  } else {
    // 1. Primary path: locate focusTerm inside the target section body
    if (hasSection) {
      const sectionFocusSpans = findTermSpans(
        stream,
        focusLower,
        (s) => s.sectionId === resolvedSectionId && !s.inHeading && !s.inTitle,
      );
      const picked = pickBestCandidate(
        sectionFocusSpans,
        stream.lower,
        preNorm,
        sufNorm,
        target.occ,
        true,
      );
      if (picked) {
        targetSpan = picked.span;
      }
    }

    // 2. Fallback: context-scored search across the whole article
    if (!targetSpan && (preNorm || sufNorm || !hasSection)) {
      const globalFocusSpans = findTermSpans(
        stream,
        focusLower,
        (s) => !s.inTitle,
      );
      const picked = pickBestCandidate(
        globalFocusSpans,
        stream.lower,
        preNorm,
        sufNorm,
        0,
        false,
      );
      if (picked && (!hasSection || picked.score >= 35)) {
        targetSpan = picked.span;
      }
    }

    // 3. Fallback: any highlight term inside the target section
    if (!targetSpan && hasSection) {
      const sectionOtherSpans: MatchSpan[] = [];
      for (const term of target.highlightTerms) {
        sectionOtherSpans.push(
          ...findTermSpans(
            stream,
            term.toLowerCase(),
            (s) => s.sectionId === resolvedSectionId && !s.inHeading && !s.inTitle,
          ),
        );
      }
      sectionOtherSpans.sort((a, b) => a.start - b.start || b.end - a.end);
      const picked = pickBestCandidate(
        sectionOtherSpans,
        stream.lower,
        preNorm,
        sufNorm,
        target.occ,
        false,
      );
      if (picked) {
        targetSpan = picked.span;
      }
    }
  }

  // 4. Final fallback: first occurrence of any term anywhere in the article
  if (!targetSpan) {
    for (const term of target.highlightTerms) {
      const hits = findTermSpans(stream, term.toLowerCase());
      if (hits.length > 0) {
        targetSpan = hits[0];
        break;
      }
    }
  }

  const sortedTerms = [...target.highlightTerms]
    .map((t) => t.toLowerCase())
    .sort((a, b) => b.length - a.length);

  const accepted: MatchSpan[] = [];
  if (targetSpan) {
    accepted.push(targetSpan);
  }

  const overlapsExisting = (cand: MatchSpan): boolean => {
    for (let i = 0; i < accepted.length; i += 1) {
      const cur = accepted[i];
      if (cand.start < cur.end && cand.end > cur.start) {
        return true;
      }
    }
    return false;
  };

  for (const termLower of sortedTerms) {
    const spans = findTermSpans(stream, termLower);
    for (const span of spans) {
      if (accepted.length >= MAX_CSS_HIGHLIGHT_MATCHES) {
        break;
      }
      if (!overlapsExisting(span)) {
        accepted.push(span);
      }
    }
    if (accepted.length >= MAX_CSS_HIGHLIGHT_MATCHES) {
      break;
    }
  }

  accepted.sort((a, b) => a.start - b.start);

  const matches: LiveMatch[] = [];
  let activeIndex = -1;
  for (const span of accepted) {
    const range = createRangeFromSpan(stream, span);
    if (!range) {
      continue;
    }
    if (
      targetSpan &&
      span.start === targetSpan.start &&
      span.end === targetSpan.end
    ) {
      activeIndex = matches.length;
    }
    matches.push({
      span,
      range,
      preview: buildMatchPreview(stream.raw, span),
    });
  }

  if (activeIndex < 0 && matches.length > 0) {
    activeIndex = 0;
  }

  return {matches, activeIndex};
}

function isRangeHealthy(range: Range | undefined | null): range is Range {
  if (!range || range.collapsed) {
    return false;
  }
  if (!range.startContainer.isConnected || !range.endContainer.isConnected) {
    return false;
  }
  try {
    return range.toString().length > 0;
  } catch {
    return false;
  }
}

function getPrimaryRangeRect(range: Range): DOMRect | null {
  try {
    const rects = range.getClientRects();
    for (let i = 0; i < rects.length; i += 1) {
      const r = rects[i];
      if (r.width > 0 || r.height > 0) {
        return r;
      }
    }
    const bounding = range.getBoundingClientRect();
    if (bounding.width > 0 || bounding.height > 0) {
      return bounding;
    }
  } catch {
    return null;
  }
  return null;
}

function revealRangeInDom(range: Range): boolean {
  let expandedAny = false;
  let node: Node | null = range.startContainer;
  while (node && node !== document.body) {
    if (node instanceof HTMLDetailsElement && !node.open) {
      node.open = true;
      expandedAny = true;
    }
    if (node instanceof HTMLElement && node.dataset.collapsed === 'true') {
      node.dispatchEvent(
        new CustomEvent(EXPAND_CODEBLOCK_EVENT, {bubbles: true}),
      );
      expandedAny = true;
    }
    node = node.parentNode;
  }
  return expandedAny;
}

function scrollHorizontalAncestors(
  range: Range,
  rect: DOMRect,
  behavior: ScrollBehavior,
): void {
  let el: HTMLElement | null =
    range.startContainer.nodeType === Node.ELEMENT_NODE
      ? (range.startContainer as HTMLElement)
      : range.startContainer.parentElement;

  while (el && el !== document.body && el !== document.documentElement) {
    if (el.scrollWidth > el.clientWidth + 4) {
      const overflowX = getComputedStyle(el).overflowX;
      if (overflowX === 'auto' || overflowX === 'scroll') {
        const elRect = el.getBoundingClientRect();
        if (rect.left < elRect.left + 20 || rect.right > elRect.right - 20) {
          const nextLeft = Math.max(
            0,
            el.scrollLeft + (rect.left - elRect.left) - el.clientWidth * 0.25,
          );
          el.scrollTo({left: nextLeft, behavior});
        }
        break;
      }
    }
    el = el.parentElement;
  }
}

function computeTargetViewportY(): number {
  const navbar = document.querySelector<HTMLElement>('.navbar');
  const navbarHeight = navbar ? navbar.getBoundingClientRect().height : 60;
  const vh = window.innerHeight || document.documentElement.clientHeight || 800;
  return Math.max(navbarHeight + 48, Math.round(vh * 0.3));
}

function scrollRangeIntoView(
  range: Range,
  behavior: ScrollBehavior,
): DOMRect | null {
  const rect = getPrimaryRangeRect(range);
  if (!rect) {
    return null;
  }

  scrollHorizontalAncestors(range, rect, behavior);

  const targetViewportY = computeTargetViewportY();
  const maxScrollY = Math.max(
    0,
    document.documentElement.scrollHeight - window.innerHeight,
  );
  const desiredY = Math.min(
    maxScrollY,
    Math.max(0, window.scrollY + rect.top - targetViewportY),
  );

  if (Math.abs(desiredY - window.scrollY) > 6) {
    window.scrollTo({top: desiredY, behavior});
  }

  return rect;
}

function computeDocumentPulseBox(range: Range, id: number): PulseBox | null {
  const rect = getPrimaryRangeRect(range);
  if (!rect || (rect.width === 0 && rect.height === 0)) {
    return null;
  }
  const bodyPosition = getComputedStyle(document.body).position;
  const bodyRect =
    bodyPosition !== 'static' ? document.body.getBoundingClientRect() : null;
  const top = bodyRect
    ? rect.top - bodyRect.top - 3
    : rect.top + window.scrollY - 3;
  const left = bodyRect
    ? rect.left - bodyRect.left - 4
    : rect.left + window.scrollX - 4;

  return {
    id,
    top,
    left,
    width: Math.max(12, rect.width) + 8,
    height: Math.max(16, rect.height) + 6,
  };
}

function applyFallbackMarks(
  root: HTMLElement,
  matches: LiveMatch[],
  activeIndex: number,
): HTMLElement | null {
  clearFallbackMarks(root);

  let startIdx = 0;
  let endIdx = matches.length;
  if (matches.length > MAX_FALLBACK_MARK_MATCHES) {
    const half = Math.floor(MAX_FALLBACK_MARK_MATCHES / 2);
    startIdx = Math.max(0, activeIndex - half);
    endIdx = Math.min(matches.length, startIdx + MAX_FALLBACK_MARK_MATCHES);
    startIdx = Math.max(0, endIdx - MAX_FALLBACK_MARK_MATCHES);
  }

  let activeMarkEl: HTMLElement | null = null;

  for (let idx = endIdx - 1; idx >= startIdx; idx -= 1) {
    const {range} = matches[idx];
    if (!range.startContainer.isConnected || !range.endContainer.isConnected) {
      continue;
    }
    const isActive = idx === activeIndex;
    const segments: Array<{node: Text; start: number; end: number}> = [];

    if (range.startContainer === range.endContainer) {
      if (range.startContainer.nodeType === Node.TEXT_NODE) {
        segments.push({
          node: range.startContainer as Text,
          start: range.startOffset,
          end: range.endOffset,
        });
      }
    } else {
      const common = range.commonAncestorContainer;
      const walker = document.createTreeWalker(common, NodeFilter.SHOW_TEXT);
      let node = walker.nextNode();
      let inside = false;
      while (node) {
        if (node === range.startContainer) {
          inside = true;
        }
        if (inside && node.nodeType === Node.TEXT_NODE) {
          const textNode = node as Text;
          const s = node === range.startContainer ? range.startOffset : 0;
          const e =
            node === range.endContainer
              ? range.endOffset
              : (textNode.nodeValue || '').length;
          if (e > s) {
            segments.push({node: textNode, start: s, end: e});
          }
        }
        if (node === range.endContainer) {
          break;
        }
        node = walker.nextNode();
      }
    }

    for (let sIdx = segments.length - 1; sIdx >= 0; sIdx -= 1) {
      const seg = segments[sIdx];
      try {
        const value = seg.node.nodeValue || '';
        if (seg.start < 0 || seg.end > value.length || seg.end <= seg.start) {
          continue;
        }
        const targetNode = seg.start > 0 ? seg.node.splitText(seg.start) : seg.node;
        const len = seg.end - seg.start;
        if (len < (targetNode.nodeValue || '').length) {
          targetNode.splitText(len);
        }
        const mark = document.createElement('mark');
        mark.setAttribute(FALLBACK_MARK_ATTR, '1');
        mark.className = 'gf-search-mark';
        if (isActive) {
          mark.setAttribute(FALLBACK_ACTIVE_ATTR, '1');
        }
        targetNode.parentNode?.insertBefore(mark, targetNode);
        mark.appendChild(targetNode);
        if (isActive && sIdx === 0) {
          activeMarkEl = mark;
        }
      } catch {
        // Skip segment if DOM changed concurrently
      }
    }
  }

  return activeMarkEl;
}

function ensureCssHighlightStyles(): void {
  if (typeof document === 'undefined') {
    return;
  }
  if (document.getElementById(CSS_HIGHLIGHT_STYLE_ID)) {
    return;
  }
  const style = document.createElement('style');
  style.id = CSS_HIGHLIGHT_STYLE_ID;
  style.textContent = [
    `::highlight(${CSS_HIGHLIGHT_ALL}) { background-color: #fef08a; color: #0f172a; }`,
    `::highlight(${CSS_HIGHLIGHT_ACTIVE}) { background-color: #fbbf24; color: #0f172a; }`,
    `html[data-theme='dark'] ::highlight(${CSS_HIGHLIGHT_ALL}) { background-color: rgba(251, 191, 36, 0.34); color: #fef3c7; }`,
    `html[data-theme='dark'] ::highlight(${CSS_HIGHLIGHT_ACTIVE}) { background-color: #f59e0b; color: #0f172a; }`,
  ].join('\n');
  document.head.appendChild(style);
}

function applyHighlights(
  root: HTMLElement,
  matches: LiveMatch[],
  activeIndex: number,
): boolean {
  const support = getCssHighlightSupport();
  if (support) {
    ensureCssHighlightStyles();
    clearFallbackMarks(root);
    try {
      const otherRanges: Range[] = [];
      let activeRange: Range | null = null;
      for (let i = 0; i < matches.length; i += 1) {
        const range = matches[i].range;
        if (!isRangeHealthy(range)) {
          continue;
        }
        if (i === activeIndex) {
          activeRange = range;
        } else {
          otherRanges.push(range);
        }
      }
      if (otherRanges.length > 0) {
        const allHl = new support.HighlightCtor(...otherRanges);
        allHl.priority = 1;
        support.registry.set(CSS_HIGHLIGHT_ALL, allHl);
      } else {
        support.registry.delete(CSS_HIGHLIGHT_ALL);
      }
      if (activeRange) {
        const activeHl = new support.HighlightCtor(activeRange);
        activeHl.priority = 2;
        support.registry.set(CSS_HIGHLIGHT_ACTIVE, activeHl);
      } else {
        support.registry.delete(CSS_HIGHLIGHT_ACTIVE);
      }
      return true;
    } catch {
      clearCssHighlights();
    }
  }

  applyFallbackMarks(root, matches, activeIndex);
  return false;
}

function isEditableElement(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) {
    return false;
  }
  const tag = el.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    el.isContentEditable
  );
}

export default function SearchMatchLocator(): JSX.Element | null {
  const isBrowser = useIsBrowser();
  const {i18n} = useDocusaurusContext();
  const msg = getSearchLocatorMessages(i18n.currentLocale === 'en');
  const history = useHistory();
  const location = useLocation();
  const searchPath = useBaseUrl('/search');
  const hashRef = useRef<string>(location.hash);
  hashRef.current = location.hash;

  const [uiState, setUiState] = useState<LocatorUiState | null>(null);
  const [pulseBox, setPulseBox] = useState<PulseBox | null>(null);
  const [matchesRevision, setMatchesRevision] = useState<number>(0);

  const rootRef = useRef<HTMLElement | null>(null);
  const matchesRef = useRef<LiveMatch[]>([]);
  const sectionParentMapRef = useRef<Map<string, string>>(new Map());
  const activeIndexRef = useRef<number>(-1);
  const targetRef = useRef<SearchJumpTarget | null>(null);
  const pathnameRef = useRef<string>(normalizePathname(location.pathname));
  pathnameRef.current = normalizePathname(location.pathname);
  const usedCssHighlightRef = useRef<boolean>(true);
  const pulseSeqRef = useRef<number>(0);
  const pulseTimerRef = useRef<number | null>(null);
  const pulseDelayTimerRef = useRef<number | null>(null);
  const stabilizeCleanupRef = useRef<(() => void) | null>(null);

  const syncMatchSummaryStore = useCallback(
    (matches: LiveMatch[], activeIdx: number) => {
      if (matches.length === 0) {
        clearSearchMatchSummary();
        return;
      }
      const sectionCounts = new Map<string, number>();
      for (let i = 0; i < matches.length; i += 1) {
        const sid = matches[i].span.sectionId;
        if (sid) {
          sectionCounts.set(sid, (sectionCounts.get(sid) || 0) + 1);
        }
      }
      const activeSectionId = matches[activeIdx]?.span.sectionId || '';
      publishSearchMatchSummary({
        active: true,
        pathname: pathnameRef.current,
        sectionCounts,
        sectionParentMap: new Map(sectionParentMapRef.current),
        activeSectionId,
        totalMatches: matches.length,
      });
    },
    [],
  );

  const stopStabilization = useCallback(() => {
    if (stabilizeCleanupRef.current) {
      stabilizeCleanupRef.current();
      stabilizeCleanupRef.current = null;
    }
  }, []);

  const clearPulse = useCallback(() => {
    if (pulseDelayTimerRef.current !== null) {
      window.clearTimeout(pulseDelayTimerRef.current);
      pulseDelayTimerRef.current = null;
    }
    if (pulseTimerRef.current !== null) {
      window.clearTimeout(pulseTimerRef.current);
      pulseTimerRef.current = null;
    }
    setPulseBox(null);
  }, []);

  const clearAll = useCallback(() => {
    stopStabilization();
    clearPulse();
    clearCssHighlights();
    clearFallbackMarks(rootRef.current);
    clearSearchMatchSummary();
    rootRef.current = null;
    matchesRef.current = [];
    sectionParentMapRef.current = new Map();
    activeIndexRef.current = -1;
    targetRef.current = null;
    setUiState(null);
  }, [clearPulse, stopStabilization]);

  const triggerPulseForRange = useCallback(
    (range: Range) => {
      clearPulse();
      const id = ++pulseSeqRef.current;
      const box = computeDocumentPulseBox(range, id);
      if (!box) {
        return;
      }
      setPulseBox(box);
      pulseTimerRef.current = window.setTimeout(() => {
        setPulseBox((prev) => (prev && prev.id === id ? null : prev));
        pulseTimerRef.current = null;
      }, PULSE_DURATION_MS);
    },
    [clearPulse],
  );

  const focusMatchAtIndex = useCallback(
    (
      nextIndex: number,
      behavior: ScrollBehavior,
      shouldStabilizeLayout: boolean,
    ) => {
      const root = rootRef.current;
      const matches = matchesRef.current;
      if (!root || matches.length === 0) {
        return;
      }
      const wrapped =
        ((nextIndex % matches.length) + matches.length) % matches.length;
      const match = matches[wrapped];
      if (!match) {
        return;
      }

      let didRebuild = false;
      if (!isRangeHealthy(match.range)) {
        const target = targetRef.current;
        if (!target) {
          return;
        }
        clearFallbackMarks(root);
        const rebuiltStream = collectArticleTextStream(root);
        const rebuilt = locateTargetAndMatches(rebuiltStream, target);
        matchesRef.current = rebuilt.matches;
        sectionParentMapRef.current = rebuiltStream.sectionParentMap;
        didRebuild = true;
        if (rebuilt.matches.length === 0) {
          clearSearchMatchSummary();
          return;
        }
      }

      const activeMatches = matchesRef.current;
      const safeIdx = Math.min(wrapped, activeMatches.length - 1);
      const activeRange = activeMatches[safeIdx].range;
      activeIndexRef.current = safeIdx;

      setUiState((prev) =>
        prev
          ? {...prev, activeIndex: safeIdx, totalMatches: activeMatches.length}
          : prev,
      );

      if (usedCssHighlightRef.current) {
        applyHighlights(root, activeMatches, safeIdx);
      } else {
        const target = targetRef.current;
        if (target) {
          clearFallbackMarks(root);
          const stream = collectArticleTextStream(root);
          const rebuilt = locateTargetAndMatches(stream, target);
          matchesRef.current = rebuilt.matches;
          sectionParentMapRef.current = stream.sectionParentMap;
          didRebuild = true;
          const idx = Math.min(safeIdx, Math.max(0, rebuilt.matches.length - 1));
          activeIndexRef.current = idx;
          const activeMark = applyFallbackMarks(root, rebuilt.matches, idx);
          if (activeMark && rebuilt.matches[idx]) {
            const freshRange = document.createRange();
            freshRange.selectNodeContents(activeMark);
            rebuilt.matches[idx].range = freshRange;
          }
        }
      }

      syncMatchSummaryStore(matchesRef.current, activeIndexRef.current);
      if (didRebuild) {
        setMatchesRevision((v) => v + 1);
      }

      const currentRange =
        matchesRef.current[activeIndexRef.current]?.range ?? activeRange;
      const expandedHidden = revealRangeInDom(currentRange);

      const ensureLiveRange = (): Range | null => {
        const cur = matchesRef.current[activeIndexRef.current]?.range;
        if (isRangeHealthy(cur)) {
          return cur;
        }
        const target = targetRef.current;
        if (!target || !root.isConnected) {
          return null;
        }
        if (usedCssHighlightRef.current) {
          const rebuiltStream = collectArticleTextStream(root);
          const rebuilt = locateTargetAndMatches(rebuiltStream, target);
          if (rebuilt.matches.length === 0) {
            return null;
          }
          matchesRef.current = rebuilt.matches;
          sectionParentMapRef.current = rebuiltStream.sectionParentMap;
          const idx = Math.min(
            Math.max(0, activeIndexRef.current),
            rebuilt.matches.length - 1,
          );
          activeIndexRef.current = idx;
          applyHighlights(root, rebuilt.matches, idx);
          syncMatchSummaryStore(rebuilt.matches, idx);
          setMatchesRevision((v) => v + 1);
          const fresh = rebuilt.matches[idx]?.range ?? null;
          return isRangeHealthy(fresh) ? fresh : null;
        }
        return null;
      };

      const performScrollAndPulse = () => {
        const rangeNow = ensureLiveRange();
        if (!rangeNow) {
          return;
        }
        scrollRangeIntoView(rangeNow, behavior);

        clearPulse();
        const pulseDelay = behavior === 'smooth' ? 220 : 40;
        pulseDelayTimerRef.current = window.setTimeout(() => {
          pulseDelayTimerRef.current = null;
          const r = ensureLiveRange();
          if (r) {
            triggerPulseForRange(r);
          }
        }, pulseDelay);

        if (shouldStabilizeLayout) {
          stopStabilization();
          let userInteracted = false;
          const cancel = () => {
            userInteracted = true;
            stopStabilization();
          };
          const events: Array<keyof WindowEventMap> = [
            'wheel',
            'touchstart',
            'pointerdown',
            'keydown',
          ];
          events.forEach((ev) =>
            window.addEventListener(ev, cancel, {passive: true, capture: true}),
          );

          let observer: ResizeObserver | null = null;
          if (typeof ResizeObserver !== 'undefined') {
            observer = new ResizeObserver(() => {
              if (userInteracted) {
                return;
              }
              const r = ensureLiveRange();
              if (!r) {
                return;
              }
              const rect = getPrimaryRangeRect(r);
              if (!rect) {
                return;
              }
              const targetY = computeTargetViewportY();
              if (Math.abs(rect.top - targetY) > 32) {
                scrollRangeIntoView(r, 'auto');
              }
            });
            observer.observe(root);
          }

          const endTimer = window.setTimeout(() => {
            stopStabilization();
          }, LAYOUT_STABILIZE_MS);

          stabilizeCleanupRef.current = () => {
            window.clearTimeout(endTimer);
            observer?.disconnect();
            events.forEach((ev) =>
              window.removeEventListener(ev, cancel, {capture: true}),
            );
          };
        }
      };

      if (expandedHidden) {
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(performScrollAndPulse);
        });
      } else {
        performScrollAndPulse();
      }
    },
    [clearPulse, stopStabilization, syncMatchSummaryStore, triggerPulseForRange],
  );

  const handleDismiss = useCallback(() => {
    clearAll();
    if (typeof window !== 'undefined') {
      const cleanUrl = stripSearchJumpParamsFromUrl(
        location.pathname,
        location.search,
        hashRef.current,
      );
      const currentUrl = `${location.pathname}${location.search}${hashRef.current}`;
      if (cleanUrl !== currentUrl) {
        const params = new URLSearchParams(location.search);
        const stripped = stripSearchJumpParamsFromUrl('', `?${params.toString()}`, '');
        history.replace({
          pathname: location.pathname,
          search: stripped,
          hash: hashRef.current,
        });
      }
    }
  }, [clearAll, history, location.pathname, location.search]);

  const handleStep = useCallback(
    (delta: number) => {
      stopStabilization();
      if (matchesRef.current.length === 0) {
        return;
      }
      focusMatchAtIndex(activeIndexRef.current + delta, 'smooth', false);
    },
    [focusMatchAtIndex, stopStabilization],
  );

  const handleRecenter = useCallback(() => {
    stopStabilization();
    if (matchesRef.current.length === 0) {
      return;
    }
    focusMatchAtIndex(activeIndexRef.current, 'smooth', false);
  }, [focusMatchAtIndex, stopStabilization]);

  const handleJumpToIndex = useCallback(
    (targetIdx: number, behavior: ScrollBehavior = 'smooth') => {
      stopStabilization();
      if (matchesRef.current.length === 0) {
        return;
      }
      focusMatchAtIndex(targetIdx, behavior, false);
    },
    [focusMatchAtIndex, stopStabilization],
  );

  // Allow TOC section match badges to jump directly to matches inside that section
  useEffect(() => {
    if (!uiState) {
      registerSectionJumpHandler(null);
      return undefined;
    }

    const belongsToSection = (rawSectionId: string, targetId: string): boolean => {
      let cur: string | undefined = rawSectionId;
      let guard = 0;
      while (cur && guard < 8) {
        if (cur === targetId) {
          return true;
        }
        cur = sectionParentMapRef.current.get(cur);
        guard += 1;
      }
      return false;
    };

    registerSectionJumpHandler(
      (sectionId: string, includedSectionIds?: readonly string[]) => {
        const matches = matchesRef.current;
        if (!sectionId || matches.length === 0) {
          return;
        }
        const includedSet =
          includedSectionIds && includedSectionIds.length > 0
            ? new Set(includedSectionIds)
            : null;
        const indices: number[] = [];
        for (let i = 0; i < matches.length; i += 1) {
          const sid = matches[i].span.sectionId;
          const matched = includedSet
            ? includedSet.has(sid)
            : belongsToSection(sid, sectionId);
          if (matched) {
            indices.push(i);
          }
        }
        if (indices.length === 0) {
          return;
        }
        const currentPos = indices.indexOf(activeIndexRef.current);
        const nextIdx =
          currentPos >= 0 && indices.length > 1
            ? indices[(currentPos + 1) % indices.length]
            : indices[0];
        stopStabilization();
        focusMatchAtIndex(nextIdx, 'smooth', false);
      },
    );

    return () => {
      registerSectionJumpHandler(null);
    };
  }, [uiState, focusMatchAtIndex, stopStabilization]);

  // Run locator when navigating to an article with `?hl=...`
  useEffect(() => {
    if (!isBrowser || typeof window === 'undefined') {
      return undefined;
    }

    const normalizedPath = normalizePathname(location.pathname);
    const normalizedSearchPath = normalizePathname(searchPath);
    if (
      normalizedPath === normalizedSearchPath ||
      normalizedPath === '/search' ||
      normalizedPath === '/en/search'
    ) {
      clearAll();
      return undefined;
    }

    const target = parseSearchJumpTarget(location.search, hashRef.current);
    if (!target) {
      clearAll();
      return undefined;
    }

    let cancelled = false;
    let rafId1 = 0;
    let rafId2 = 0;
    let attempts = 0;
    const MAX_ROOT_ATTEMPTS = 6;

    const tryLocate = () => {
      if (cancelled) {
        return;
      }
      const root = findArticleContentRoot();
      if (!root) {
        attempts += 1;
        if (attempts < MAX_ROOT_ATTEMPTS) {
          rafId1 = window.requestAnimationFrame(tryLocate);
        }
        return;
      }

      clearAll();
      rootRef.current = root;
      targetRef.current = target;

      const stream = collectArticleTextStream(root);
      const {matches, activeIndex} = locateTargetAndMatches(stream, target);

      if (cancelled) {
        return;
      }

      matchesRef.current = matches;
      sectionParentMapRef.current = stream.sectionParentMap;
      activeIndexRef.current = activeIndex;

      if (matches.length === 0 || activeIndex < 0) {
        if (target.headingId) {
          document.getElementById(target.headingId)?.scrollIntoView();
        }
        return;
      }

      usedCssHighlightRef.current = Boolean(getCssHighlightSupport());
      syncMatchSummaryStore(matches, activeIndex);
      setMatchesRevision((v) => v + 1);
      setUiState({
        focusTerm: target.focusTerm,
        allTerms: target.highlightTerms,
        activeIndex,
        totalMatches: matches.length,
      });

      rafId2 = window.requestAnimationFrame(() => {
        if (cancelled) {
          return;
        }
        focusMatchAtIndex(activeIndex, 'auto', true);
      });
    };

    rafId1 = window.requestAnimationFrame(tryLocate);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId1);
      window.cancelAnimationFrame(rafId2);
      clearAll();
    };
  }, [
    isBrowser,
    location.pathname,
    location.search,
    searchPath,
    clearAll,
    focusMatchAtIndex,
    syncMatchSummaryStore,
  ]);

  // Keyboard shortcuts while locator bar is active: Esc to clear, F3 / Shift+F3 to step
  useEffect(() => {
    if (!uiState) {
      return undefined;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        handleDismiss();
        return;
      }
      if (
        event.key === 'F3' &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !isEditableElement(event.target)
      ) {
        event.preventDefault();
        handleStep(event.shiftKey ? -1 : 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [uiState, handleDismiss, handleStep]);

  if (!uiState || typeof document === 'undefined') {
    return null;
  }

  const termsTooltip =
    uiState.allTerms.length > 1
      ? msg.barTooltipMulti(uiState.allTerms)
      : msg.barTooltipSingle(uiState.focusTerm);
  const canStep = uiState.totalMatches > 1;

  return createPortal(
    <>
      {pulseBox && (
        <span
          key={pulseBox.id}
          className={styles.focusPulse}
          style={{
            top: `${pulseBox.top}px`,
            left: `${pulseBox.left}px`,
            width: `${pulseBox.width}px`,
            height: `${pulseBox.height}px`,
          }}
          aria-hidden="true"
        />
      )}

      <OverviewRuler
        root={rootRef.current}
        matches={matchesRef.current}
        activeIndex={uiState.activeIndex}
        revision={matchesRevision}
        onJumpToMatch={handleJumpToIndex}
      />

      <div
        className={styles.bar}
        role="region"
        aria-label={msg.barRegionAria}>
        <button
          type="button"
          className={styles.summaryBtn}
          title={termsTooltip}
          onClick={handleRecenter}>
          <Search
            size={14}
            strokeWidth={2.2}
            className={styles.searchIcon}
            aria-hidden="true"
          />
          <span className={styles.termLabel}>{uiState.focusTerm}</span>
          <span className={styles.counter} aria-live="polite">
            {uiState.activeIndex + 1} / {uiState.totalMatches}
          </span>
        </button>

        <span className={styles.divider} aria-hidden="true" />

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.iconBtn}
            disabled={!canStep}
            title={msg.barPrevTitle}
            aria-label={msg.barPrevAria}
            onClick={() => handleStep(-1)}>
            <ChevronUp size={16} strokeWidth={2.2} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={styles.iconBtn}
            disabled={!canStep}
            title={msg.barNextTitle}
            aria-label={msg.barNextAria}
            onClick={() => handleStep(1)}>
            <ChevronDown size={16} strokeWidth={2.2} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={clsx(styles.iconBtn, styles.closeBtn)}
            title={msg.barCloseTitle}
            aria-label={msg.barCloseAria}
            onClick={handleDismiss}>
            <X size={15} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>
      </div>
    </>,
    document.body,
  );
}
