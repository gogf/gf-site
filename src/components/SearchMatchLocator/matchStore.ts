import {useSyncExternalStore} from 'react';

export interface MatchSpan {
  start: number;
  end: number;
  sectionId: string;
  inHeading: boolean;
  inTitle: boolean;
}

export interface MatchPreview {
  before: string;
  match: string;
  after: string;
}

export interface LiveMatch {
  span: MatchSpan;
  range: Range;
  preview: MatchPreview;
}

export interface SearchMatchSummary {
  active: boolean;
  /** Normalized pathname the summary belongs to, avoiding cross-route flicker. */
  pathname: string;
  /** Raw sectionId (H2/H3/H4 DOM id) -> count of matches directly in that section. */
  sectionCounts: ReadonlyMap<string, number>;
  /** Maps child heading id -> parent heading id for rolling up hidden heading levels in TOC. */
  sectionParentMap: ReadonlyMap<string, string>;
  /** Currently focused match's raw sectionId. */
  activeSectionId: string;
  totalMatches: number;
}

const EMPTY_COUNTS: ReadonlyMap<string, number> = new Map();
const EMPTY_PARENTS: ReadonlyMap<string, string> = new Map();

export const EMPTY_SEARCH_MATCH_SUMMARY: SearchMatchSummary = {
  active: false,
  pathname: '',
  sectionCounts: EMPTY_COUNTS,
  sectionParentMap: EMPTY_PARENTS,
  activeSectionId: '',
  totalMatches: 0,
};

type SectionJumpHandler = (
  sectionId: string,
  includedSectionIds?: readonly string[],
) => void;

let currentSummary: SearchMatchSummary = EMPTY_SEARCH_MATCH_SUMMARY;
let sectionJumpHandler: SectionJumpHandler | null = null;
const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): SearchMatchSummary {
  return currentSummary;
}

function getServerSnapshot(): SearchMatchSummary {
  return EMPTY_SEARCH_MATCH_SUMMARY;
}

export function normalizePathname(pathname: string): string {
  return pathname.length > 1 && pathname.endsWith('/')
    ? pathname.slice(0, -1)
    : pathname;
}

export function publishSearchMatchSummary(summary: SearchMatchSummary): void {
  currentSummary = summary;
  emit();
}

export function clearSearchMatchSummary(): void {
  if (!currentSummary.active && currentSummary.totalMatches === 0) {
    return;
  }
  currentSummary = EMPTY_SEARCH_MATCH_SUMMARY;
  emit();
}

export function registerSectionJumpHandler(
  handler: SectionJumpHandler | null,
): void {
  sectionJumpHandler = handler;
}

export function jumpToSectionMatch(
  sectionId: string,
  includedSectionIds?: readonly string[],
): boolean {
  if (!sectionJumpHandler) {
    return false;
  }
  sectionJumpHandler(sectionId, includedSectionIds);
  return true;
}

export function useSearchMatchSummary(): SearchMatchSummary {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
