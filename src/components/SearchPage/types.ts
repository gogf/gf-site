export type SearchSectionGroup =
  | 'manual'
  | 'quick'
  | 'examples'
  | 'course'
  | 'ai'
  | 'release'
  | 'community';

export type SearchTone =
  | 'core'
  | 'web'
  | 'component'
  | 'ai'
  | 'example'
  | 'release'
  | 'community';

export interface SearchColumnItem {
  id: string;
  title: string;
  shortLabel: string;
  description: string;
  path: string[];
  href: string | null;
  docCount: number;
  tone: SearchTone;
}

export interface SearchCategoryNode {
  id: string;
  label: string;
  count: number;
  children?: SearchCategoryNode[];
}

export interface SearchDocMeta {
  /** Index into per-doc context files (`docs/<i>.json`) */
  i: number;
  /** Localized permalink */
  s: string;
  /** Top-level site section group */
  y: SearchSectionGroup;
  /** Document title */
  t: string;
  /** Plain-text description / excerpt */
  d: string;
  /** Full localized category path segments */
  c: string[];
  /** Primary category badge label */
  cat: string;
  /** Secondary category label */
  sub: string;
  /** Visual badge tone */
  tn: SearchTone;
  /** Frontmatter keywords */
  k: string[];
  /** Headings `[text, anchorId]` */
  h: Array<[string, string]>;
  /** Effective updated date YYYY-MM-DD */
  u: string;
  /** Published date YYYY-MM-DD */
  p: string;
  /** Field token lengths `[titleLen, headingLen, metaLen, bodyLen]` for BM25F */
  dl: [number, number, number, number];
}

export interface SearchBootstrapData {
  version: string;
  locale: string;
  versionLabel: string;
  shardCount: number;
  stats: {
    articleCount: number;
    columnCount: number;
  };
  hotKeywords: string[];
  featuredColumns: SearchColumnItem[];
}

export interface SearchMetaPayload {
  version: string;
  locale: string;
  versionLabel: string;
  shardCount: number;
  avgDl: [number, number, number, number];
  columns: SearchColumnItem[];
  categoryTree: SearchCategoryNode[];
  docs: SearchDocMeta[];
}

export interface SearchVocabPayload {
  version: string;
  /** Space-separated sorted CJK vocabulary terms */
  c: string;
  /** Space-separated sorted ASCII/technical vocabulary terms */
  a: string;
}

export type SearchSectionTuple = [
  headingText: string,
  headingId: string,
  plainText: string,
];

/** Flat postings array: `[docId, titleTF, headingTF, metaTF, bodyTF, sectionMask, ...]` */
export type SearchPostingShard = Record<string, number[]>;

export interface SearchContextSnippet {
  heading: string;
  headingId: string;
  text: string;
  url: string;
  isHeadingMatch: boolean;
}

export interface SearchColumnMatch {
  column: SearchColumnItem;
  score: number;
  matchedArticleCount: number;
  directMatch: boolean;
}

export interface SearchQueryCorrection {
  from: string;
  to: string;
}

export interface SearchQuerySynonymInfo {
  from: string;
  expanded: string[];
}

export interface SearchQueryAnalysisSummary {
  concepts: string[];
  phrases: string[];
  excludes: string[];
  corrections: SearchQueryCorrection[];
  synonyms: SearchQuerySynonymInfo[];
}

export interface SearchArticleMatch {
  doc: SearchDocMeta;
  score: number;
  matchedConcepts: number;
  totalConcepts: number;
  matchedHeadings: Array<{
    text: string;
    id: string;
    url: string;
  }>;
  snippets: SearchContextSnippet[];
  contextLoaded: boolean;
  totalOccurrences: number;
  hasTitleOrHeadingMatch: boolean;
  hasBodyMatch: boolean;
}

export interface SearchRunResult {
  columns: SearchColumnMatch[];
  articles: SearchArticleMatch[];
  highlightTerms: string[];
  analysis: SearchQueryAnalysisSummary;
  usedPartialMatch: boolean;
  totalContextHits: number;
  searchTimeMs: number;
}
