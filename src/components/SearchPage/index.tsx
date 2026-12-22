import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import Layout from '@theme/Layout';
import Head from '@docusaurus/Head';
import Link from '@docusaurus/Link';
import {useLocation} from '@docusaurus/router';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import clsx from 'clsx';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Filter,
  FolderOpen,
  FolderTree,
  Hash,
  Layers,
  Loader2,
  RotateCcw,
  Search,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import {
  carveDescriptionSnippet,
  ensureDocContextsLoaded,
  executeSiteSearch,
  extractSnippetsForLoadedDoc,
  getCachedIndexState,
  preloadSearchIndex,
} from './searchEngine';
import {FOCUS_SEARCH_INPUT_EVENT} from './constants';
import {getSearchPageMessages, type SearchPageMessages} from './messages';
import {buildSearchJumpUrl} from './searchJump';
import type {AnalyzedQuery} from './textAnalysis';
import type {
  SearchArticleMatch,
  SearchBootstrapData,
  SearchCategoryNode,
  SearchColumnItem,
  SearchMetaPayload,
  SearchRunResult,
  SearchSectionGroup,
  SearchTone,
} from './types';
import styles from './styles.module.css';

type SortMode = 'relevance' | 'updated';
type SectionGroupFilter = 'all' | SearchSectionGroup;
type MatchScopeFilter = 'all' | 'heading' | 'body';

const PAGE_SIZE = 15;
const DEFAULT_VISIBLE_COLUMNS = 6;
const DEFAULT_VISIBLE_SNIPPETS = 3;

const SECTION_GROUP_ORDER: readonly SearchSectionGroup[] = [
  'manual',
  'quick',
  'examples',
  'course',
  'ai',
  'release',
  'community',
];

const EMPTY_BOOTSTRAP: SearchBootstrapData = {
  version: '',
  locale: 'zh-Hans',
  versionLabel: 'current',
  shardCount: 64,
  stats: {
    articleCount: 0,
    columnCount: 0,
  },
  hotKeywords: [],
  featuredColumns: [],
};

const EMPTY_RESULT: SearchRunResult = {
  columns: [],
  articles: [],
  highlightTerms: [],
  analysis: {
    concepts: [],
    phrases: [],
    excludes: [],
    corrections: [],
    synonyms: [],
  },
  usedPartialMatch: false,
  totalContextHits: 0,
  searchTimeMs: 0,
};

export {FOCUS_SEARCH_INPUT_EVENT};

function isSectionGroup(val: string | null): val is SearchSectionGroup {
  return (
    val === 'manual' ||
    val === 'quick' ||
    val === 'examples' ||
    val === 'course' ||
    val === 'ai' ||
    val === 'release' ||
    val === 'community'
  );
}

function getSectionGroupLabel(
  group: SectionGroupFilter,
  msg: SearchPageMessages,
): string {
  switch (group) {
    case 'manual':
      return msg.sectionManual;
    case 'quick':
      return msg.sectionQuick;
    case 'examples':
      return msg.sectionExamples;
    case 'course':
      return msg.sectionCourse;
    case 'ai':
      return msg.sectionAi;
    case 'release':
      return msg.sectionRelease;
    case 'community':
      return msg.sectionCommunity;
    default:
      return msg.sectionAll;
  }
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderHighlightedText(
  text: string,
  terms: string[],
): React.ReactNode {
  if (!text || terms.length === 0) {
    return text;
  }
  const filtered = terms.filter((t) => t.length > 0);
  if (filtered.length === 0) {
    return text;
  }
  const pattern = new RegExp(`(${filtered.map(escapeRegExp).join('|')})`, 'gi');
  const parts = text.split(pattern);
  if (parts.length <= 1) {
    return text;
  }
  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <mark key={idx} className={styles.highlight}>
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

function getToneClass(tone: SearchTone): string {
  switch (tone) {
    case 'core':
      return styles.toneCore;
    case 'web':
      return styles.toneWeb;
    case 'component':
      return styles.toneComponent;
    case 'ai':
      return styles.toneAi;
    case 'example':
      return styles.toneExample;
    case 'release':
      return styles.toneRelease;
    default:
      return styles.toneCommunity;
  }
}

function buildColumnHref(col: SearchColumnItem): string {
  if (col.href) {
    return col.href;
  }
  return '/preface';
}

function matchesCategoryPath(path: string[], selectedCat: string): boolean {
  if (selectedCat === 'all') {
    return true;
  }
  const full = path.join('/');
  return full === selectedCat || full.startsWith(`${selectedCat}/`);
}

function buildCategoryIndex(nodes: SearchCategoryNode[]): {
  nodeById: Map<string, SearchCategoryNode>;
  parentById: Map<string, string>;
} {
  const nodeById = new Map<string, SearchCategoryNode>();
  const parentById = new Map<string, string>();
  const visit = (list: SearchCategoryNode[], parentId?: string) => {
    for (const node of list) {
      nodeById.set(node.id, node);
      if (parentId) {
        parentById.set(node.id, parentId);
      }
      if (Array.isArray(node.children) && node.children.length > 0) {
        visit(node.children, node.id);
      }
    }
  };
  visit(nodes);
  return {nodeById, parentById};
}

function getAncestorIds(
  nodeId: string,
  parentById: Map<string, string>,
): string[] {
  const result: string[] = [];
  let cur: string | undefined = nodeId;
  while (cur) {
    result.unshift(cur);
    cur = parentById.get(cur);
  }
  return result;
}

function buildPaginationItems(
  current: number,
  total: number,
): Array<number | 'ellipsis-left' | 'ellipsis-right'> {
  if (total <= 7) {
    return Array.from({length: total}, (_, i) => i + 1);
  }
  const items: Array<number | 'ellipsis-left' | 'ellipsis-right'> = [1];
  let start = Math.max(2, current - 1);
  let end = Math.min(total - 1, current + 1);

  if (current <= 3) {
    start = 2;
    end = 4;
  } else if (current >= total - 2) {
    start = total - 3;
    end = total - 1;
  }

  if (start > 2) {
    items.push('ellipsis-left');
  }
  for (let p = start; p <= end; p += 1) {
    items.push(p);
  }
  if (end < total - 1) {
    items.push('ellipsis-right');
  }
  items.push(total);
  return items;
}

export default function SearchPage({
  searchBootstrap,
}: {
  searchBootstrap?: SearchBootstrapData;
}): JSX.Element {
  const bootstrap = searchBootstrap ?? EMPTY_BOOTSTRAP;
  const {siteConfig, i18n} = useDocusaurusContext();
  const baseUrl = siteConfig.baseUrl || '/';
  const currentLocale = i18n.currentLocale || bootstrap.locale || 'zh-Hans';
  const isEn = currentLocale === 'en';
  const msg = getSearchPageMessages(isEn);
  const location = useLocation();

  const cached = getCachedIndexState(baseUrl, bootstrap.version);
  const [meta, setMeta] = useState<SearchMetaPayload | null>(cached.meta);
  const [searchError, setSearchError] = useState<string>('');
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [isLoadingContexts, setIsLoadingContexts] = useState<boolean>(false);
  const [searchResult, setSearchResult] = useState<SearchRunResult>(EMPTY_RESULT);
  const [analyzedQuery, setAnalyzedQuery] = useState<AnalyzedQuery | null>(null);
  const [contextTick, setContextTick] = useState<number>(0);

  const [inputValue, setInputValue] = useState<string>('');
  const [activeQuery, setActiveQuery] = useState<string>('');
  const [selectedCat, setSelectedCat] = useState<string>('all');
  const [expandedCats, setExpandedCats] = useState<Set<string>>(() => new Set());
  const [sectionGroup, setSectionGroup] = useState<SectionGroupFilter>('all');
  const [matchScope, setMatchScope] = useState<MatchScopeFilter>('all');
  const [sortMode, setSortMode] = useState<SortMode>('relevance');
  const [page, setPage] = useState<number>(1);
  const [showAllColumns, setShowAllColumns] = useState<boolean>(false);
  const [expandedArticles, setExpandedArticles] = useState<Set<string>>(
    () => new Set(),
  );
  const [hydrated, setHydrated] = useState<boolean>(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const resultsAnchorRef = useRef<HTMLDivElement>(null);
  const isComposingRef = useRef<boolean>(false);
  const searchSeqRef = useRef<number>(0);

  // 1. Hydrate from URL query params & respond to navigation changes (Back/Forward)
  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    const params = new URLSearchParams(location.search);
    const qParam = params.get('q') || '';
    const catParam = params.get('cat') || 'all';
    const typeParam = params.get('type');
    const scopeParam = params.get('scope');
    const sortParam = params.get('sort');
    const pageParam = Number.parseInt(params.get('page') || '1', 10);

    setInputValue(qParam);
    setActiveQuery(qParam.trim());
    setSelectedCat(catParam || 'all');
    setSectionGroup(isSectionGroup(typeParam) ? typeParam : 'all');
    setMatchScope(
      scopeParam === 'heading' || scopeParam === 'body' ? scopeParam : 'all',
    );
    setSortMode(sortParam === 'updated' ? 'updated' : 'relevance');
    setPage(Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1);
    setHydrated(true);
  }, [location.search]);

  // 2. Auto-focus input & listen for navbar focus event
  useEffect(() => {
    const focusInput = () => {
      const el = inputRef.current;
      if (!el) {
        return;
      }
      el.focus();
      if (el.value) {
        el.select();
      }
    };
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 30);
    window.addEventListener(FOCUS_SEARCH_INPUT_EVENT, focusInput);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(FOCUS_SEARCH_INPUT_EVENT, focusInput);
    };
  }, []);

  // 3. Page-local `/` shortcut focuses search input
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key !== '/' ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      ) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // 4. Preload Tier-1 index metadata + vocabulary ONLY inside SearchPage
  useEffect(() => {
    let cancelled = false;
    preloadSearchIndex(baseUrl, bootstrap.version)
      .then(({meta: loadedMeta}) => {
        if (!cancelled) {
          setMeta(loadedMeta);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setSearchError(
            err instanceof Error ? err.message : msg.errorLoadIndexFallback,
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [baseUrl, bootstrap.version, msg.errorLoadIndexFallback]);

  // 5. Light debounce from inputValue -> activeQuery
  useEffect(() => {
    if (isComposingRef.current) {
      return undefined;
    }
    const trimmed = inputValue.trim();
    if (trimmed === activeQuery) {
      return undefined;
    }
    const timer = window.setTimeout(
      () => {
        setActiveQuery(trimmed);
        setPage(1);
        setShowAllColumns(false);
        setExpandedArticles(new Set());
      },
      trimmed === '' ? 0 : 120,
    );
    return () => window.clearTimeout(timer);
  }, [inputValue, activeQuery]);

  // 6. Execute sharded BM25F search (fetches ONLY the 1-5 tiny posting shards for this query)
  useEffect(() => {
    const seq = ++searchSeqRef.current;
    if (!activeQuery) {
      setSearchResult(EMPTY_RESULT);
      setAnalyzedQuery(null);
      setIsSearching(false);
      setIsLoadingContexts(false);
      setSearchError('');
      return;
    }

    setIsSearching(true);
    setSearchError('');

    executeSiteSearch(activeQuery, baseUrl, bootstrap.version, currentLocale)
      .then(({result, analyzed}) => {
        if (seq !== searchSeqRef.current) {
          return;
        }
        setSearchResult(result);
        setAnalyzedQuery(analyzed);
        setIsSearching(false);
      })
      .catch((err) => {
        if (seq !== searchSeqRef.current) {
          return;
        }
        setIsSearching(false);
        setSearchError(
          err instanceof Error ? err.message : msg.errorSearchFallback,
        );
      });
  }, [
    activeQuery,
    baseUrl,
    bootstrap.version,
    currentLocale,
    msg.errorSearchFallback,
  ]);

  // 7. Sync state -> URL cleanly without polluting browser history stack
  useEffect(() => {
    if (!hydrated || typeof window === 'undefined') {
      return;
    }
    const params = new URLSearchParams();
    if (activeQuery) {
      params.set('q', activeQuery);
    }
    if (selectedCat !== 'all') {
      params.set('cat', selectedCat);
    }
    if (sectionGroup !== 'all') {
      params.set('type', sectionGroup);
    }
    if (matchScope !== 'all') {
      params.set('scope', matchScope);
    }
    if (sortMode !== 'relevance') {
      params.set('sort', sortMode);
    }
    if (page > 1) {
      params.set('page', String(page));
    }
    const qs = params.toString();
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}`;
    const currUrl = `${window.location.pathname}${window.location.search}`;
    if (nextUrl !== currUrl) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [hydrated, activeQuery, selectedCat, sectionGroup, matchScope, sortMode, page]);

  const categoryTree = meta?.categoryTree ?? [];
  const {nodeById, parentById} = useMemo(
    () => buildCategoryIndex(categoryTree),
    [categoryTree],
  );

  // 8. Facet counts (sectionGroup, matchScope, category tree)
  const {sectionGroupCounts, scopeCounts} = useMemo(() => {
    const groupCounts: Record<SectionGroupFilter, number> = {
      all: searchResult.articles.length,
      manual: 0,
      quick: 0,
      examples: 0,
      course: 0,
      ai: 0,
      release: 0,
      community: 0,
    };
    let headingCount = 0;
    let bodyCount = 0;

    for (const item of searchResult.articles) {
      groupCounts[item.doc.y] = (groupCounts[item.doc.y] || 0) + 1;
      if (item.hasTitleOrHeadingMatch) {
        headingCount += 1;
      }
      if (item.hasBodyMatch) {
        bodyCount += 1;
      }
    }
    return {
      sectionGroupCounts: groupCounts,
      scopeCounts: {
        all: searchResult.articles.length,
        heading: headingCount,
        body: bodyCount,
      },
    };
  }, [searchResult.articles]);

  const preCategoryArticles = useMemo(() => {
    return searchResult.articles.filter((item) => {
      if (sectionGroup !== 'all' && item.doc.y !== sectionGroup) {
        return false;
      }
      if (matchScope === 'heading' && !item.hasTitleOrHeadingMatch) {
        return false;
      }
      if (matchScope === 'body' && !item.hasBodyMatch) {
        return false;
      }
      return true;
    });
  }, [searchResult.articles, sectionGroup, matchScope]);

  const categoryHitCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of preCategoryArticles) {
      const path = item.doc.c;
      for (let i = 0; i < path.length; i += 1) {
        const id = path.slice(0, i + 1).join('/');
        counts.set(id, (counts.get(id) || 0) + 1);
      }
    }
    return counts;
  }, [preCategoryArticles]);

  useEffect(() => {
    if (!activeQuery) {
      return;
    }
    const next = new Set<string>();
    for (const root of categoryTree) {
      if ((categoryHitCounts.get(root.id) || 0) > 0 && root.children?.length) {
        next.add(root.id);
      }
    }
    if (selectedCat !== 'all') {
      for (const anc of getAncestorIds(selectedCat, parentById)) {
        next.add(anc);
      }
    }
    setExpandedCats(next);
  }, [activeQuery, categoryTree, categoryHitCounts, selectedCat, parentById]);

  const filteredArticles = useMemo(() => {
    let list = preCategoryArticles;
    if (selectedCat !== 'all') {
      list = list.filter((item) =>
        matchesCategoryPath(item.doc.c, selectedCat),
      );
    }
    if (sortMode === 'updated') {
      return [...list].sort((a, b) => {
        if (b.doc.u !== a.doc.u) {
          return b.doc.u.localeCompare(a.doc.u);
        }
        return b.score - a.score;
      });
    }
    return list;
  }, [preCategoryArticles, selectedCat, sortMode]);

  const totalArticles = filteredArticles.length;
  const totalPages = Math.max(1, Math.ceil(totalArticles / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const rangeStart = totalArticles === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(safePage * PAGE_SIZE, totalArticles);

  const pageArticlesBase = useMemo(
    () =>
      filteredArticles.slice(
        (safePage - 1) * PAGE_SIZE,
        safePage * PAGE_SIZE,
      ),
    [filteredArticles, safePage],
  );

  // 9. On-demand context fetch: load ONLY `docs/<id>.json` for the currently visible page
  const visibleDocIdsKey = useMemo(
    () => pageArticlesBase.map((item) => item.doc.i).join(','),
    [pageArticlesBase],
  );

  useEffect(() => {
    if (!activeQuery || !analyzedQuery || !visibleDocIdsKey) {
      setIsLoadingContexts(false);
      return undefined;
    }
    let cancelled = false;
    const docIds = visibleDocIdsKey
      .split(',')
      .map((id) => Number(id))
      .filter((id) => Number.isFinite(id));

    if (docIds.length === 0) {
      return undefined;
    }

    setIsLoadingContexts(true);
    ensureDocContextsLoaded(
      baseUrl,
      meta?.version || bootstrap.version,
      docIds,
    )
      .then((didFetch) => {
        if (cancelled) {
          return;
        }
        setIsLoadingContexts(false);
        if (didFetch) {
          setContextTick((t) => t + 1);
        }
      })
      .catch((err) => {
        console.error('[SearchPage] Failed to load on-demand contexts:', err);
        if (!cancelled) {
          setIsLoadingContexts(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    activeQuery,
    analyzedQuery,
    visibleDocIdsKey,
    baseUrl,
    meta?.version,
    bootstrap.version,
  ]);

  const pageArticles = useMemo(() => {
    void contextTick;
    if (!analyzedQuery) {
      return pageArticlesBase;
    }
    return pageArticlesBase.map((item) => {
      const {snippets, loaded} = extractSnippetsForLoadedDoc(
        item.doc,
        analyzedQuery,
      );
      if (!loaded) {
        return item;
      }
      return {
        ...item,
        snippets,
        contextLoaded: true,
      };
    });
  }, [pageArticlesBase, analyzedQuery, contextTick]);

  const paginationItems = useMemo(
    () => buildPaginationItems(safePage, totalPages),
    [safePage, totalPages],
  );

  const activeCategoryAncestors = useMemo(
    () =>
      selectedCat === 'all' ? [] : getAncestorIds(selectedCat, parentById),
    [selectedCat, parentById],
  );
  const activeAncestorSet = useMemo(
    () => new Set(activeCategoryAncestors.slice(0, -1)),
    [activeCategoryAncestors],
  );

  const hasFilters =
    selectedCat !== 'all' || sectionGroup !== 'all' || matchScope !== 'all';

  const mobileTopCategories = useMemo(
    () =>
      categoryTree.filter(
        (node) => (categoryHitCounts.get(node.id) || 0) > 0,
      ),
    [categoryTree, categoryHitCounts],
  );

  const handleApplyKeyword = useCallback((kw: string) => {
    setInputValue(kw);
    setActiveQuery(kw.trim());
    setSelectedCat('all');
    setSectionGroup('all');
    setMatchScope('all');
    setPage(1);
    setShowAllColumns(false);
    setExpandedArticles(new Set());
    inputRef.current?.focus();
  }, []);

  const handleApplyCorrection = useCallback(
    (from: string, to: string) => {
      const replaced = activeQuery.replace(
        new RegExp(escapeRegExp(from), 'gi'),
        to,
      );
      handleApplyKeyword(replaced);
    },
    [activeQuery, handleApplyKeyword],
  );

  const handleSelectCat = useCallback(
    (catId: string) => {
      setSelectedCat((prev) =>
        prev === catId && catId !== 'all' ? 'all' : catId,
      );
      if (catId !== 'all') {
        setExpandedCats((prev) => {
          const next = new Set(prev);
          for (const anc of getAncestorIds(catId, parentById)) {
            next.add(anc);
          }
          return next;
        });
      }
      setPage(1);
    },
    [parentById],
  );

  const handleToggleCatExpand = useCallback((catId: string) => {
    setExpandedCats((prev) => {
      const next = new Set(prev);
      if (next.has(catId)) {
        next.delete(catId);
      } else {
        next.add(catId);
      }
      return next;
    });
  }, []);

  const handleResetFilters = useCallback(() => {
    setSelectedCat('all');
    setSectionGroup('all');
    setMatchScope('all');
    setPage(1);
  }, []);

  const handleToggleArticleSnippets = useCallback((slug: string) => {
    setExpandedArticles((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) {
        next.delete(slug);
      } else {
        next.add(slug);
      }
      return next;
    });
  }, []);

  const handlePageChange = useCallback(
    (nextPage: number) => {
      const clamped = Math.min(Math.max(1, nextPage), totalPages);
      setPage(clamped);
      if (typeof window !== 'undefined' && resultsAnchorRef.current) {
        const rect = resultsAnchorRef.current.getBoundingClientRect();
        if (rect.top < 76) {
          window.scrollTo({
            top: Math.max(0, window.scrollY + rect.top - 76),
            behavior: 'smooth',
          });
        }
      }
    },
    [totalPages],
  );

  const handleFormSubmit = useCallback(
    (event: React.FormEvent) => {
      event.preventDefault();
      const trimmed = inputValue.trim();
      setActiveQuery(trimmed);
      setPage(1);
    },
    [inputValue],
  );

  const renderCategoryTreeNodes = (
    nodes: SearchCategoryNode[],
    depth: number,
  ): React.ReactNode => {
    const visible = nodes.filter(
      (n) => (categoryHitCounts.get(n.id) || 0) > 0 || selectedCat === n.id,
    );
    if (visible.length === 0) {
      return null;
    }
    return visible.map((node) => {
      const count = categoryHitCounts.get(node.id) || 0;
      const isActive = selectedCat === node.id;
      const isAncestor = activeAncestorSet.has(node.id);
      const visibleChildren = (node.children || []).filter(
        (c) => (categoryHitCounts.get(c.id) || 0) > 0 || selectedCat === c.id,
      );
      const hasChildren = visibleChildren.length > 0;
      const isExpanded = hasChildren && expandedCats.has(node.id);
      const isRoot = depth === 0;

      return (
        <div key={node.id} className={styles.treeBranch}>
          <div className={styles.treeRow}>
            <button
              type="button"
              title={node.label}
              aria-pressed={isActive}
              className={clsx(
                isRoot ? styles.treeItem : styles.subTreeItem,
                isAncestor && !isActive && styles.treeItemAncestor,
                isActive &&
                  (isRoot ? styles.treeItemActive : styles.subTreeItemActive),
              )}
              onClick={() => handleSelectCat(node.id)}>
              <span className={styles.treeLabel}>{node.label}</span>
              <span className={isRoot ? styles.treeCount : styles.subTreeCount}>
                {count}
              </span>
            </button>
            {hasChildren ? (
              <button
                type="button"
                className={styles.treeToggle}
                aria-expanded={isExpanded}
                aria-label={
                  isExpanded
                    ? msg.treeCollapse(node.label)
                    : msg.treeExpand(node.label)
                }
                onClick={() => handleToggleCatExpand(node.id)}>
                <ChevronDown
                  size={13.5}
                  strokeWidth={2}
                  className={clsx(
                    styles.chevron,
                    !isExpanded && styles.chevronClosed,
                  )}
                />
              </button>
            ) : (
              <span className={styles.treeToggleSpacer} aria-hidden="true" />
            )}
          </div>
          {isExpanded && (
            <div
              className={clsx(
                styles.subTreeList,
                depth >= 1 && styles.subTreeListNested,
              )}>
              {renderCategoryTreeNodes(visibleChildren, depth + 1)}
            </div>
          )}
        </div>
      );
    });
  };

  const pageTitle = activeQuery ? msg.metaTitleWithQuery(activeQuery) : msg.metaTitle;
  const visibleColumns = showAllColumns
    ? searchResult.columns
    : searchResult.columns.slice(0, DEFAULT_VISIBLE_COLUMNS);

  const {analysis} = searchResult;
  const hasAnalysisSignals =
    analysis.corrections.length > 0 ||
    analysis.synonyms.length > 0 ||
    analysis.phrases.length > 0 ||
    analysis.excludes.length > 0 ||
    analysis.concepts.length >= 3;

  const displayVersionLabel =
    bootstrap.versionLabel && bootstrap.versionLabel !== 'current'
      ? bootstrap.versionLabel
      : 'Latest';

  const exampleNatural = isEn
    ? 'gdb transaction isolation'
    : 'gdb 事务处理与嵌套事务';
  const exampleSynonym1 = isEn ? 'ORM' : 'ORM 数据库';
  const exampleSynonym2 = isEn ? 'otel' : '链路追踪';
  const exampleTypo = 'gvaldi';
  const examplePhrase = isEn ? '"Strict Routing"' : '"规范路由"';
  const exampleExclude = 'gdb -sqlite';

  const renderArticleCard = (item: SearchArticleMatch) => {
    const {
      doc,
      matchedHeadings,
      snippets,
      contextLoaded,
      totalOccurrences,
      matchedConcepts,
      totalConcepts,
    } = item;
    const isExpanded = expandedArticles.has(doc.s);
    const displayedSnippets = isExpanded
      ? snippets
      : snippets.slice(0, DEFAULT_VISIBLE_SNIPPETS);
    const hiddenSnippetCount = Math.max(
      0,
      snippets.length - DEFAULT_VISIBLE_SNIPPETS,
    );
    const terms = searchResult.highlightTerms;

    return (
      <article key={doc.s} className={styles.articleCard}>
        <div className={styles.articleMetaRow}>
          <span className={clsx(styles.catBadge, getToneClass(doc.tn))}>
            {doc.cat}
          </span>

          <nav
            className={styles.breadcrumbTrail}
            aria-label={msg.articleBreadcrumbAria}>
            {doc.c.map((seg, idx) => {
              const catId = doc.c.slice(0, idx + 1).join('/');
              return (
                <React.Fragment key={catId}>
                  {idx > 0 && (
                    <span className={styles.breadcrumbSep} aria-hidden="true">
                      /
                    </span>
                  )}
                  <button
                    type="button"
                    className={styles.breadcrumbBtn}
                    title={msg.articleFilterByCategory(seg)}
                    onClick={() => handleSelectCat(catId)}>
                    {renderHighlightedText(seg, terms)}
                  </button>
                </React.Fragment>
              );
            })}
          </nav>

          <div className={styles.articleRightMeta}>
            {totalConcepts >= 3 && (
              <span className={styles.coverageBadge}>
                {msg.articleCoverageBadge(matchedConcepts, totalConcepts)}
              </span>
            )}
            {totalOccurrences > 0 && (
              <span className={styles.hitCountBadge}>
                {msg.articleHitCount(totalOccurrences)}
              </span>
            )}
            {doc.u && (
              <time dateTime={doc.u} className={styles.articleDate}>
                {doc.u}
              </time>
            )}
          </div>
        </div>

        <h3 className={styles.articleTitle}>
          <Link to={doc.s} className={styles.articleTitleLink}>
            {renderHighlightedText(doc.t, terms)}
          </Link>
        </h3>

        {matchedHeadings.length > 0 && (
          <div
            className={styles.matchedHeadingsRow}
            aria-label={msg.articleMatchedHeadingsAria}>
            <span className={styles.matchedHeadingsLabel}>
              {msg.articleMatchedHeadingsLabel}
            </span>
            {matchedHeadings.map((h) => (
              <Link
                key={`${doc.s}#${h.id}`}
                to={h.url}
                className={styles.headingChip}>
                <Hash size={11.5} strokeWidth={2.2} aria-hidden="true" />
                <span>{renderHighlightedText(h.text, terms)}</span>
              </Link>
            ))}
          </div>
        )}

        {displayedSnippets.length > 0 ? (
          <div className={styles.snippetsPanel}>
            {displayedSnippets.map((snippet, idx) => (
              <Link
                key={`${doc.s}-${snippet.headingId}-${idx}`}
                to={snippet.url}
                className={styles.snippetItem}>
                <div className={styles.snippetSectionRow}>
                  <span className={styles.snippetSectionTag}>
                    {snippet.heading ? (
                      <>
                        <Hash size={11.5} strokeWidth={2.2} aria-hidden="true" />
                        <span>{renderHighlightedText(snippet.heading, terms)}</span>
                      </>
                    ) : (
                      <>
                        <FileText size={11.5} strokeWidth={2.1} aria-hidden="true" />
                        <span>{msg.snippetIntroLabel}</span>
                      </>
                    )}
                  </span>
                  <span className={styles.snippetJumpHint}>
                    {snippet.isHeadingMatch
                      ? msg.snippetJumpToHeading
                      : msg.snippetJumpToKeyword}
                    <ArrowRight
                      size={11.5}
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </span>
                </div>
                <p className={styles.snippetText}>
                  {renderHighlightedText(snippet.text, terms)}
                </p>
              </Link>
            ))}

            {hiddenSnippetCount > 0 && (
              <button
                type="button"
                className={styles.expandSnippetsBtn}
                onClick={() => handleToggleArticleSnippets(doc.s)}>
                {isExpanded
                  ? msg.snippetCollapseMore
                  : msg.snippetExpandMore(hiddenSnippetCount)}
              </button>
            )}
          </div>
        ) : (
          doc.d && (
            <div className={styles.snippetsPanel}>
              <Link
                to={
                  terms.length > 0
                    ? buildSearchJumpUrl({
                        slug: doc.s,
                        focusTerm: terms[0],
                        highlightTerms: terms,
                      })
                    : doc.s
                }
                className={styles.snippetItem}>
                <p className={styles.snippetText}>
                  {renderHighlightedText(doc.d, terms)}
                </p>
                {!contextLoaded && isLoadingContexts && (
                  <span className={styles.inlineContextLoading}>
                    <Loader2
                      size={11.5}
                      strokeWidth={2.2}
                      className={styles.spinIcon}
                      aria-hidden="true"
                    />
                    {msg.snippetLoadingContext}
                  </span>
                )}
              </Link>
            </div>
          )
        )}
      </article>
    );
  };

  return (
    <Layout>
      <Head>
        <title>{pageTitle}</title>
        <meta name="robots" content="noindex, follow" />
        <meta name="description" content={msg.metaDescription} />
      </Head>

      <div className={styles.page}>
        {/* 1. Top Search Hero Band */}
        <header className={styles.heroBand}>
          <div className={styles.inner}>
            <div className={styles.heroTopRow}>
              <div className={styles.heroHeading}>
                <div className={styles.eyebrow}>GoFrame Docs Search</div>
                <h1 className={styles.title}>{msg.heroTitle}</h1>
              </div>

              <div className={styles.heroStats} aria-label={msg.heroStatsAria}>
                <div className={styles.statItem}>
                  <span className={styles.statKey}>{msg.heroScopeKey}</span>
                  <span className={styles.statVal}>{displayVersionLabel}</span>
                </div>
                <div className={styles.statItem}>
                  <span className={styles.statKey}>{msg.heroScaleKey}</span>
                  <span className={styles.statVal}>
                    {msg.heroScaleVal(
                      bootstrap.stats.articleCount,
                      bootstrap.stats.columnCount,
                    )}
                  </span>
                </div>
                <div className={styles.statItem}>
                  <span className={styles.statKey}>{msg.heroEngineKey}</span>
                  <span className={styles.statVal}>{msg.heroEngineVal}</span>
                </div>
              </div>
            </div>

            <form
              className={styles.searchForm}
              role="search"
              onSubmit={handleFormSubmit}>
              <div className={styles.searchInputWrap}>
                <Search
                  size={19}
                  strokeWidth={2}
                  className={styles.searchIcon}
                  aria-hidden="true"
                />
                <input
                  ref={inputRef}
                  type="text"
                  role="searchbox"
                  inputMode="search"
                  enterKeyHint="search"
                  name="q"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onCompositionStart={() => {
                    isComposingRef.current = true;
                  }}
                  onCompositionEnd={(e) => {
                    isComposingRef.current = false;
                    const val = e.currentTarget.value;
                    setInputValue(val);
                    setActiveQuery(val.trim());
                    setPage(1);
                  }}
                  placeholder={msg.inputPlaceholder}
                  aria-label={msg.inputAriaLabel}
                  autoComplete="off"
                  spellCheck={false}
                  className={styles.searchInput}
                />

                {inputValue ? (
                  <button
                    type="button"
                    className={styles.clearBtn}
                    onClick={() => {
                      setInputValue('');
                      setActiveQuery('');
                      setPage(1);
                      inputRef.current?.focus();
                    }}
                    aria-label={msg.inputClearAria}>
                    <X size={15} strokeWidth={2.2} />
                  </button>
                ) : (
                  <kbd className={styles.shortcutKbd} aria-hidden="true">
                    /
                  </kbd>
                )}

                <button type="submit" className={styles.submitBtn}>
                  {msg.inputSubmit}
                </button>
              </div>
            </form>

            {!activeQuery && bootstrap.hotKeywords.length > 0 && (
              <div className={styles.hotRow} aria-label={msg.hotAriaLabel}>
                <span className={styles.hotLabel}>
                  <Sparkles size={13} strokeWidth={2} aria-hidden="true" />
                  <span>{msg.hotLabel}</span>
                </span>
                <div className={styles.hotPills}>
                  {bootstrap.hotKeywords.map((kw) => (
                    <button
                      key={kw}
                      type="button"
                      className={styles.hotPill}
                      onClick={() => handleApplyKeyword(kw)}>
                      {kw}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </header>

        {/* 2. Main Body */}
        <main className={styles.mainSection}>
          <div className={styles.inner}>
            {searchError ? (
              <div className={styles.errorCard} role="alert">
                <p className={styles.errorTitle}>{msg.errorTitle}</p>
                <p className={styles.errorDesc}>{searchError}</p>
                <button
                  type="button"
                  className={styles.primaryGhostBtn}
                  onClick={() => window.location.reload()}>
                  {msg.errorReloadBtn}
                </button>
              </div>
            ) : !activeQuery ? (
              <div className={styles.discoveryWrap}>
                <section className={styles.discoverySection}>
                  <div className={styles.sectionHeader}>
                    <div className={styles.sectionTitleGroup}>
                      <Layers
                        size={16}
                        strokeWidth={2}
                        className={styles.sectionIcon}
                        aria-hidden="true"
                      />
                      <h2 className={styles.sectionTitle}>
                        {msg.discoveryColumnsTitle}
                      </h2>
                    </div>
                    <Link to="/preface" className={styles.sectionActionLink}>
                      {msg.discoveryReadPreface}
                      <ArrowRight size={13.5} strokeWidth={2} aria-hidden="true" />
                    </Link>
                  </div>

                  <div className={styles.featuredColumnsGrid}>
                    {bootstrap.featuredColumns.map((col) => {
                      const parentPath =
                        col.path.length > 1
                          ? col.path.slice(0, -1).join(' / ')
                          : '';
                      return (
                        <Link
                          key={col.id}
                          to={buildColumnHref(col)}
                          className={styles.featuredColumnCard}>
                          <div className={styles.featuredColTop}>
                            <span
                              className={clsx(
                                styles.catBadge,
                                getToneClass(col.tone),
                              )}>
                              {col.shortLabel}
                            </span>
                            <span className={styles.featuredColCount}>
                              {msg.discoveryDocCount(col.docCount)}
                            </span>
                          </div>
                          {parentPath && (
                            <div className={styles.featuredColPath}>
                              {parentPath}
                            </div>
                          )}
                          <div className={styles.featuredColTitle}>
                            {col.title}
                          </div>
                          {col.description && (
                            <p className={styles.featuredColDesc}>
                              {col.description}
                            </p>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </section>

                <section
                  className={styles.tipsGrid}
                  aria-label={msg.tipsAriaLabel}>
                  <div className={styles.tipCard}>
                    <div className={styles.tipTitle}>{msg.tipsBm25Title}</div>
                    <p className={styles.tipDesc}>
                      {msg.tipsBm25Prefix}
                      <button
                        type="button"
                        className={styles.tipExampleBtn}
                        onClick={() => handleApplyKeyword(exampleNatural)}>
                        {exampleNatural}
                      </button>
                      {msg.tipsBm25Mid}
                      <button
                        type="button"
                        className={styles.tipExampleBtn}
                        onClick={() => handleApplyKeyword('ScanAndCount')}>
                        ScanAndCount
                      </button>
                      {msg.tipsBm25Suffix}
                    </p>
                  </div>

                  <div className={styles.tipCard}>
                    <div className={styles.tipTitle}>{msg.tipsSynonymTitle}</div>
                    <p className={styles.tipDesc}>
                      {msg.tipsSynonymPrefix}
                      <button
                        type="button"
                        className={styles.tipExampleBtn}
                        onClick={() => handleApplyKeyword(exampleSynonym1)}>
                        {exampleSynonym1}
                      </button>
                      {msg.tipsSynonymMid1}
                      <button
                        type="button"
                        className={styles.tipExampleBtn}
                        onClick={() => handleApplyKeyword(exampleSynonym2)}>
                        {exampleSynonym2}
                      </button>
                      {msg.tipsSynonymMid2}
                      <button
                        type="button"
                        className={styles.tipExampleBtn}
                        onClick={() => handleApplyKeyword(exampleTypo)}>
                        {exampleTypo}
                      </button>
                      {msg.tipsSynonymSuffix}
                    </p>
                  </div>

                  <div className={styles.tipCard}>
                    <div className={styles.tipTitle}>{msg.tipsSyntaxTitle}</div>
                    <p className={styles.tipDesc}>
                      {msg.tipsSyntaxPrefix}
                      <button
                        type="button"
                        className={styles.tipExampleBtn}
                        onClick={() => handleApplyKeyword(examplePhrase)}>
                        {examplePhrase}
                      </button>
                      {msg.tipsSyntaxMid}
                      <button
                        type="button"
                        className={styles.tipExampleBtn}
                        onClick={() => handleApplyKeyword(exampleExclude)}>
                        {exampleExclude}
                      </button>
                      {msg.tipsSyntaxSuffix}
                    </p>
                  </div>
                </section>
              </div>
            ) : isSearching && searchResult.articles.length === 0 ? (
              <div className={styles.loadingCard}>
                <Loader2
                  size={24}
                  strokeWidth={2}
                  className={styles.spinIcon}
                  aria-hidden="true"
                />
                <span>{msg.loadingShards}</span>
              </div>
            ) : (
              <div ref={resultsAnchorRef} className={styles.workspace}>
                <aside className={styles.sidebar} aria-label={msg.sidebarAriaLabel}>
                  <div className={styles.sidebarCard}>
                    <div className={styles.sidebarGroup}>
                      <div className={styles.sidebarGroupTitle}>
                        <FolderTree
                          size={14}
                          strokeWidth={1.9}
                          aria-hidden="true"
                        />
                        <span>{msg.sidebarCategories}</span>
                      </div>
                      <div className={styles.treeList}>
                        <div className={styles.treeRow}>
                          <button
                            type="button"
                            aria-pressed={selectedCat === 'all'}
                            className={clsx(
                              styles.treeItem,
                              selectedCat === 'all' && styles.treeItemActive,
                            )}
                            onClick={() => handleSelectCat('all')}>
                            <span className={styles.treeLabel}>
                              {msg.sidebarAllCategories}
                            </span>
                            <span className={styles.treeCount}>
                              {preCategoryArticles.length}
                            </span>
                          </button>
                          <span
                            className={styles.treeToggleSpacer}
                            aria-hidden="true"
                          />
                        </div>
                        {renderCategoryTreeNodes(categoryTree, 0)}
                      </div>
                    </div>

                    <div
                      className={clsx(
                        styles.sidebarGroup,
                        styles.sidebarGroupDivider,
                      )}>
                      <div className={styles.sidebarGroupTitle}>
                        <BookOpen
                          size={14}
                          strokeWidth={1.9}
                          aria-hidden="true"
                        />
                        <span>{msg.sidebarSections}</span>
                      </div>
                      <div className={styles.treeList}>
                        {(
                          ['all', ...SECTION_GROUP_ORDER] as SectionGroupFilter[]
                        ).map((val) => {
                          const count = sectionGroupCounts[val] || 0;
                          if (val !== 'all' && count === 0 && sectionGroup !== val) {
                            return null;
                          }
                          return (
                            <button
                              key={val}
                              type="button"
                              aria-pressed={sectionGroup === val}
                              className={clsx(
                                styles.treeItem,
                                sectionGroup === val && styles.treeItemActive,
                                count === 0 &&
                                  sectionGroup !== val &&
                                  styles.treeItemEmpty,
                              )}
                              onClick={() => {
                                setSectionGroup(val);
                                setPage(1);
                              }}>
                              <span className={styles.treeLabel}>
                                {getSectionGroupLabel(val, msg)}
                              </span>
                              <span className={styles.treeCount}>{count}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div
                      className={clsx(
                        styles.sidebarGroup,
                        styles.sidebarGroupDivider,
                      )}>
                      <div className={styles.sidebarGroupTitle}>
                        <Filter
                          size={14}
                          strokeWidth={1.9}
                          aria-hidden="true"
                        />
                        <span>{msg.sidebarMatchScope}</span>
                      </div>
                      <div className={styles.treeList}>
                        {(
                          [
                            ['all', msg.scopeAll, scopeCounts.all],
                            ['heading', msg.scopeHeading, scopeCounts.heading],
                            ['body', msg.scopeBody, scopeCounts.body],
                          ] as const
                        ).map(([val, label, count]) => (
                          <button
                            key={val}
                            type="button"
                            aria-pressed={matchScope === val}
                            className={clsx(
                              styles.treeItem,
                              matchScope === val && styles.treeItemActive,
                              count === 0 &&
                                matchScope !== val &&
                                styles.treeItemEmpty,
                            )}
                            onClick={() => {
                              setMatchScope(val);
                              setPage(1);
                            }}>
                            <span className={styles.treeLabel}>{label}</span>
                            <span className={styles.treeCount}>{count}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </aside>

                <div className={styles.resultsCol}>
                  <div className={styles.summaryBar}>
                    <div className={styles.summaryTopRow}>
                      <div className={styles.summaryLeft}>
                        <span className={styles.summaryText}>
                          {isEn ? (
                            <>
                              Query <strong>&ldquo;{activeQuery}&rdquo;</strong>:{' '}
                              <strong>{searchResult.columns.length}</strong>{' '}
                              sections, <strong>{totalArticles}</strong> docs
                              {searchResult.totalContextHits > 0 && (
                                <>
                                  <span className={styles.statusSep}>·</span>
                                  <strong>{searchResult.totalContextHits}</strong>{' '}
                                  matches
                                </>
                              )}
                            </>
                          ) : (
                            <>
                              关键词 <strong>“{activeQuery}”</strong>：找到{' '}
                              <strong>{searchResult.columns.length}</strong> 个相关栏目，
                              <strong>{totalArticles}</strong> 篇文档
                              {searchResult.totalContextHits > 0 && (
                                <>
                                  <span className={styles.statusSep}>·</span>
                                  共 <strong>{searchResult.totalContextHits}</strong>{' '}
                                  处内容命中
                                </>
                              )}
                            </>
                          )}
                          {searchResult.searchTimeMs > 0 && (
                            <>
                              <span className={styles.statusSep}>·</span>
                              <span className={styles.latencyText}>
                                {searchResult.searchTimeMs} ms
                              </span>
                            </>
                          )}
                        </span>

                        {(isSearching || isLoadingContexts) && (
                          <span className={styles.corpusLoadingBadge}>
                            <Loader2
                              size={12.5}
                              strokeWidth={2.2}
                              className={styles.spinIcon}
                              aria-hidden="true"
                            />
                            <span>
                              {isSearching
                                ? msg.statusSearchingShards
                                : msg.statusLoadingContexts}
                            </span>
                          </span>
                        )}
                      </div>

                      <div className={styles.summaryRight}>
                        <div
                          className={styles.segmented}
                          role="group"
                          aria-label={msg.sortAriaLabel}>
                          <button
                            type="button"
                            className={clsx(
                              styles.segBtn,
                              sortMode === 'relevance' && styles.segBtnActive,
                            )}
                            aria-pressed={sortMode === 'relevance'}
                            onClick={() => {
                              setSortMode('relevance');
                              setPage(1);
                            }}>
                            <Sparkles
                              size={13}
                              strokeWidth={2}
                              aria-hidden="true"
                            />
                            <span>{msg.sortRelevance}</span>
                          </button>
                          <button
                            type="button"
                            className={clsx(
                              styles.segBtn,
                              sortMode === 'updated' && styles.segBtnActive,
                            )}
                            aria-pressed={sortMode === 'updated'}
                            onClick={() => {
                              setSortMode('updated');
                              setPage(1);
                            }}>
                            <Clock
                              size={13}
                              strokeWidth={2}
                              aria-hidden="true"
                            />
                            <span>{msg.sortUpdated}</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {hasAnalysisSignals && (
                      <div className={styles.analysisRow}>
                        {analysis.corrections.map((corr) => (
                          <button
                            key={`${corr.from}-${corr.to}`}
                            type="button"
                            className={styles.correctionPill}
                            title={msg.analysisApplyCorrectionTitle(corr.to)}
                            onClick={() =>
                              handleApplyCorrection(corr.from, corr.to)
                            }>
                            <Wand2
                              size={12}
                              strokeWidth={2}
                              aria-hidden="true"
                            />
                            <span>
                              {msg.analysisCorrectedLabel}
                              {corr.from} → <strong>{corr.to}</strong>
                            </span>
                          </button>
                        ))}

                        {analysis.synonyms.map((syn) => (
                          <span
                            key={syn.from}
                            className={styles.synonymPill}>
                            {msg.analysisSynonymLabel}
                            {syn.from} ↔ {syn.expanded.join(' / ')}
                          </span>
                        ))}

                        {analysis.phrases.map((ph) => (
                          <span key={ph} className={styles.syntaxPill}>
                            {msg.analysisPhraseLabel(ph)}
                          </span>
                        ))}

                        {analysis.excludes.map((ex) => (
                          <span key={ex} className={styles.excludePill}>
                            {msg.analysisExcludeLabel(ex)}
                          </span>
                        ))}

                        {analysis.concepts.length >= 3 && (
                          <span className={styles.segmentPill}>
                            {msg.analysisTokensLabel}
                            {analysis.concepts.join(' · ')}
                          </span>
                        )}
                      </div>
                    )}

                    {searchResult.usedPartialMatch && (
                      <div className={styles.fallbackNotice}>
                        {msg.noticePartialMatch}
                      </div>
                    )}

                    {hasFilters && (
                      <div className={styles.activeFiltersRow}>
                        <div className={styles.activeChips}>
                          {selectedCat !== 'all' && (
                            <button
                              type="button"
                              className={styles.activeChip}
                              onClick={() => handleSelectCat('all')}
                              title={msg.filtersRemoveCategory}>
                              <span>
                                {msg.filtersCategoryPrefix}
                                {(nodeById.get(selectedCat)?.id || selectedCat)
                                  .split('/')
                                  .join(' / ')}
                              </span>
                              <X size={11.5} strokeWidth={2.2} />
                            </button>
                          )}
                          {sectionGroup !== 'all' && (
                            <button
                              type="button"
                              className={styles.activeChip}
                              onClick={() => {
                                setSectionGroup('all');
                                setPage(1);
                              }}>
                              <span>
                                {msg.filtersSectionPrefix}
                                {getSectionGroupLabel(sectionGroup, msg)}
                              </span>
                              <X size={11.5} strokeWidth={2.2} />
                            </button>
                          )}
                          {matchScope !== 'all' && (
                            <button
                              type="button"
                              className={styles.activeChip}
                              onClick={() => {
                                setMatchScope('all');
                                setPage(1);
                              }}>
                              <span>
                                {msg.filtersScopePrefix}
                                {matchScope === 'heading'
                                  ? msg.scopeHeading
                                  : msg.scopeBody}
                              </span>
                              <X size={11.5} strokeWidth={2.2} />
                            </button>
                          )}
                        </div>
                        <button
                          type="button"
                          className={styles.resetBtn}
                          onClick={handleResetFilters}>
                          <RotateCcw
                            size={12}
                            strokeWidth={2}
                            aria-hidden="true"
                          />
                          <span>{msg.filtersReset}</span>
                        </button>
                      </div>
                    )}

                    {mobileTopCategories.length > 0 && (
                      <div className={styles.mobileFilterStrip}>
                        <button
                          type="button"
                          className={clsx(
                            styles.mobilePill,
                            selectedCat === 'all' && styles.mobilePillActive,
                          )}
                          onClick={() => handleSelectCat('all')}>
                          <span>{msg.mobileAll}</span>
                          <span className={styles.mobilePillCount}>
                            {preCategoryArticles.length}
                          </span>
                        </button>
                        {mobileTopCategories.map((node) => {
                          const count = categoryHitCounts.get(node.id) || 0;
                          const isActive =
                            selectedCat === node.id ||
                            activeCategoryAncestors[0] === node.id;
                          return (
                            <button
                              key={node.id}
                              type="button"
                              className={clsx(
                                styles.mobilePill,
                                isActive && styles.mobilePillActive,
                              )}
                              onClick={() => handleSelectCat(node.id)}>
                              <span>{node.label}</span>
                              <span className={styles.mobilePillCount}>
                                {count}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {searchResult.columns.length > 0 && (
                    <section
                      className={styles.panel}
                      aria-label={msg.columnsAriaLabel}>
                      <div className={styles.panelHeader}>
                        <div className={styles.panelTitleGroup}>
                          <FolderOpen
                            size={16}
                            strokeWidth={2}
                            className={styles.panelIcon}
                            aria-hidden="true"
                          />
                          <h2 className={styles.panelTitle}>{msg.columnsTitle}</h2>
                          <span className={styles.panelBadge}>
                            {msg.columnsBadge(searchResult.columns.length)}
                          </span>
                        </div>

                        {searchResult.columns.length >
                          DEFAULT_VISIBLE_COLUMNS && (
                          <button
                            type="button"
                            className={styles.panelToggleBtn}
                            onClick={() => setShowAllColumns((v) => !v)}>
                            {showAllColumns
                              ? msg.columnsCollapse
                              : msg.columnsExpandAll(searchResult.columns.length)}
                          </button>
                        )}
                      </div>

                      <div className={styles.columnsGrid}>
                        {visibleColumns.map(({column, matchedArticleCount}) => {
                          const isFilteredToThis = selectedCat === column.id;
                          const parentTrail =
                            column.path.length > 1
                              ? column.path.slice(0, -1).join(' / ')
                              : '';
                          return (
                            <div
                              key={column.id}
                              className={clsx(
                                styles.columnCard,
                                isFilteredToThis && styles.columnCardActive,
                              )}>
                              <div className={styles.columnCardTop}>
                                <span
                                  className={clsx(
                                    styles.catBadge,
                                    getToneClass(column.tone),
                                  )}>
                                  {msg.columnsTag}
                                </span>
                                {parentTrail && (
                                  <span
                                    className={styles.columnParentPath}
                                    title={parentTrail}>
                                    {renderHighlightedText(
                                      parentTrail,
                                      searchResult.highlightTerms,
                                    )}
                                  </span>
                                )}
                                <span className={styles.columnDocCount}>
                                  {msg.columnsTotalDocs(column.docCount)}
                                </span>
                              </div>

                              <Link
                                to={buildColumnHref(column)}
                                className={styles.columnTitleLink}>
                                {renderHighlightedText(
                                  column.title,
                                  searchResult.highlightTerms,
                                )}
                              </Link>

                              {column.description && (
                                <p className={styles.columnDesc}>
                                  {renderHighlightedText(
                                    carveDescriptionSnippet(
                                      column.description,
                                      searchResult.highlightTerms,
                                    ),
                                    searchResult.highlightTerms,
                                  )}
                                </p>
                              )}

                              <div className={styles.columnActions}>
                                <button
                                  type="button"
                                  className={clsx(
                                    styles.columnFilterBtn,
                                    isFilteredToThis &&
                                      styles.columnFilterBtnActive,
                                  )}
                                  onClick={() => handleSelectCat(column.id)}>
                                  {isFilteredToThis
                                    ? msg.columnsFiltered
                                    : matchedArticleCount > 0
                                      ? msg.columnsFilterWithHits(matchedArticleCount)
                                      : msg.columnsFilterAction}
                                </button>
                                <Link
                                  to={buildColumnHref(column)}
                                  className={styles.columnEnterLink}>
                                  {msg.columnsEnter}
                                  <ArrowRight
                                    size={12.5}
                                    strokeWidth={2}
                                    aria-hidden="true"
                                  />
                                </Link>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  <section
                    className={styles.panel}
                    aria-label={msg.articlesAriaLabel}>
                    <div className={styles.panelHeader}>
                      <div className={styles.panelTitleGroup}>
                        <FileText
                          size={16}
                          strokeWidth={2}
                          className={styles.panelIcon}
                          aria-hidden="true"
                        />
                        <h2 className={styles.panelTitle}>{msg.articlesTitle}</h2>
                        <span className={styles.panelBadge}>
                          {msg.articlesBadge(totalArticles)}
                        </span>
                      </div>

                      {totalArticles > PAGE_SIZE && (
                        <span className={styles.rangeHint}>
                          {msg.articlesRangeHint(rangeStart, rangeEnd)}
                        </span>
                      )}
                    </div>

                    {totalArticles === 0 ? (
                      <div className={styles.emptyState}>
                        <div className={styles.emptyIcon} aria-hidden="true">
                          <Search size={24} strokeWidth={1.6} />
                        </div>
                        <div className={styles.emptyTitle}>
                          {msg.emptyTitle(activeQuery)}
                        </div>
                        <p className={styles.emptyDesc}>
                          {hasFilters ? msg.emptyDescFiltered : msg.emptyDescDefault}
                        </p>
                        {hasFilters ? (
                          <button
                            type="button"
                            className={styles.primaryGhostBtn}
                            onClick={handleResetFilters}>
                            {msg.emptyResetBtn}
                          </button>
                        ) : (
                          bootstrap.hotKeywords.length > 0 && (
                            <div className={styles.emptyHotPills}>
                              {bootstrap.hotKeywords.slice(0, 8).map((kw) => (
                                <button
                                  key={kw}
                                  type="button"
                                  className={styles.hotPill}
                                  onClick={() => handleApplyKeyword(kw)}>
                                  {kw}
                                </button>
                              ))}
                            </div>
                          )
                        )}
                      </div>
                    ) : (
                      <>
                        <div className={styles.articleList}>
                          {pageArticles.map(renderArticleCard)}
                        </div>

                        {totalPages > 1 && (
                          <nav
                            className={styles.paginationBar}
                            aria-label={msg.paginationAriaLabel}>
                            <div className={styles.paginationInfo}>
                              {isEn ? (
                                <>
                                  Page <strong>{safePage}</strong> / {totalPages}
                                  <span className={styles.statusSep}>·</span>
                                  {totalArticles} docs total
                                </>
                              ) : (
                                <>
                                  第 <strong>{safePage}</strong> / {totalPages} 页
                                  <span className={styles.statusSep}>·</span>共{' '}
                                  {totalArticles} 篇
                                </>
                              )}
                            </div>

                            <div className={styles.paginationControls}>
                              <button
                                type="button"
                                className={styles.pageNavBtn}
                                disabled={safePage <= 1}
                                onClick={() => handlePageChange(safePage - 1)}
                                aria-label={msg.paginationPrev}>
                                <ChevronLeft
                                  size={15}
                                  strokeWidth={2}
                                  aria-hidden="true"
                                />
                                <span>{msg.paginationPrev}</span>
                              </button>

                              <div className={styles.pageNumbers}>
                                {paginationItems.map((item) => {
                                  if (typeof item !== 'number') {
                                    return (
                                      <span
                                        key={item}
                                        className={styles.pageEllipsis}
                                        aria-hidden="true">
                                        …
                                      </span>
                                    );
                                  }
                                  const isCurrent = item === safePage;
                                  return (
                                    <button
                                      key={item}
                                      type="button"
                                      className={clsx(
                                        styles.pageNumBtn,
                                        isCurrent && styles.pageNumBtnActive,
                                      )}
                                      aria-current={
                                        isCurrent ? 'page' : undefined
                                      }
                                      onClick={() => handlePageChange(item)}>
                                      {item}
                                    </button>
                                  );
                                })}
                              </div>

                              <button
                                type="button"
                                className={styles.pageNavBtn}
                                disabled={safePage >= totalPages}
                                onClick={() => handlePageChange(safePage + 1)}
                                aria-label={msg.paginationNext}>
                                <span>{msg.paginationNext}</span>
                                <ChevronRight
                                  size={15}
                                  strokeWidth={2}
                                  aria-hidden="true"
                                />
                              </button>
                            </div>
                          </nav>
                        )}
                      </>
                    )}
                  </section>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </Layout>
  );
}
