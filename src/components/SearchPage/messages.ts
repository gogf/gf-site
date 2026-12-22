export interface SearchPageMessages {
  sectionAll: string;
  sectionManual: string;
  sectionQuick: string;
  sectionExamples: string;
  sectionCourse: string;
  sectionAi: string;
  sectionRelease: string;
  sectionCommunity: string;
  errorLoadIndexFallback: string;
  errorSearchFallback: string;
  errorTitle: string;
  errorReloadBtn: string;
  treeCollapse: (label: string) => string;
  treeExpand: (label: string) => string;
  metaTitleWithQuery: (query: string) => string;
  metaTitle: string;
  metaDescription: string;
  articleBreadcrumbAria: string;
  articleFilterByCategory: (name: string) => string;
  articleCoverageBadge: (matched: number, total: number) => string;
  articleHitCount: (count: number) => string;
  articleMatchedHeadingsAria: string;
  articleMatchedHeadingsLabel: string;
  snippetIntroLabel: string;
  snippetJumpToHeading: string;
  snippetJumpToKeyword: string;
  snippetCollapseMore: string;
  snippetExpandMore: (count: number) => string;
  snippetLoadingContext: string;
  heroTitle: string;
  heroStatsAria: string;
  heroScopeKey: string;
  heroScaleKey: string;
  heroScaleVal: (docs: number, cols: number) => string;
  heroEngineKey: string;
  heroEngineVal: string;
  inputPlaceholder: string;
  inputAriaLabel: string;
  inputClearAria: string;
  inputSubmit: string;
  hotAriaLabel: string;
  hotLabel: string;
  discoveryColumnsTitle: string;
  discoveryReadPreface: string;
  discoveryDocCount: (count: number) => string;
  tipsAriaLabel: string;
  tipsBm25Title: string;
  tipsBm25Prefix: string;
  tipsBm25Mid: string;
  tipsBm25Suffix: string;
  tipsSynonymTitle: string;
  tipsSynonymPrefix: string;
  tipsSynonymMid1: string;
  tipsSynonymMid2: string;
  tipsSynonymSuffix: string;
  tipsSyntaxTitle: string;
  tipsSyntaxPrefix: string;
  tipsSyntaxMid: string;
  tipsSyntaxSuffix: string;
  loadingShards: string;
  sidebarAriaLabel: string;
  sidebarCategories: string;
  sidebarAllCategories: string;
  sidebarSections: string;
  sidebarMatchScope: string;
  scopeAll: string;
  scopeHeading: string;
  scopeBody: string;
  statusSearchingShards: string;
  statusLoadingContexts: string;
  sortAriaLabel: string;
  sortRelevance: string;
  sortUpdated: string;
  analysisApplyCorrectionTitle: (to: string) => string;
  analysisCorrectedLabel: string;
  analysisSynonymLabel: string;
  analysisPhraseLabel: (phrase: string) => string;
  analysisExcludeLabel: (term: string) => string;
  analysisTokensLabel: string;
  noticePartialMatch: string;
  filtersRemoveCategory: string;
  filtersCategoryPrefix: string;
  filtersSectionPrefix: string;
  filtersScopePrefix: string;
  filtersReset: string;
  mobileAll: string;
  columnsAriaLabel: string;
  columnsTitle: string;
  columnsBadge: (count: number) => string;
  columnsCollapse: string;
  columnsExpandAll: (count: number) => string;
  columnsTag: string;
  columnsTotalDocs: (count: number) => string;
  columnsFiltered: string;
  columnsFilterWithHits: (count: number) => string;
  columnsFilterAction: string;
  columnsEnter: string;
  articlesAriaLabel: string;
  articlesTitle: string;
  articlesBadge: (count: number) => string;
  articlesRangeHint: (start: number, end: number) => string;
  emptyTitle: (query: string) => string;
  emptyDescFiltered: string;
  emptyDescDefault: string;
  emptyResetBtn: string;
  paginationAriaLabel: string;
  paginationPrev: string;
  paginationNext: string;
}

const ZH_MESSAGES: SearchPageMessages = {
  sectionAll: '全部板块',
  sectionManual: '开发手册',
  sectionQuick: '快速开始',
  sectionExamples: '功能示例',
  sectionCourse: '实战教程',
  sectionAi: 'AI Coding',
  sectionRelease: '发布记录',
  sectionCommunity: '社区交流',
  errorLoadIndexFallback: '搜索索引加载失败，请稍后重试',
  errorSearchFallback: '检索失败，请稍后重试',
  errorTitle: '搜索引擎索引加载失败',
  errorReloadBtn: '刷新页面重试',
  treeCollapse: (label) => `收起 ${label} 子栏目`,
  treeExpand: (label) => `展开 ${label} 子栏目`,
  metaTitleWithQuery: (query) => `搜索“${query}” | GoFrame`,
  metaTitle: '全站搜索 | GoFrame',
  metaDescription:
    'GoFrame 官方文档全站搜索引擎：基于分片倒排索引与 BM25F 相关性排序，支持中英文分词、Go API 标识符拆分、同义词扩展、拼写容错与按需正文上下文提取。',
  articleBreadcrumbAria: '所属栏目路径',
  articleFilterByCategory: (name) => `仅筛选“${name}”栏目`,
  articleCoverageBadge: (matched, total) => `匹配 ${matched}/${total} 词`,
  articleHitCount: (count) => `命中 ${count} 处`,
  articleMatchedHeadingsAria: '命中章节',
  articleMatchedHeadingsLabel: '命中章节',
  snippetIntroLabel: '正文导语',
  snippetJumpToHeading: '直达章节',
  snippetJumpToKeyword: '定位关键字',
  snippetCollapseMore: '收起更多上下文',
  snippetExpandMore: (count) => `展开另外 ${count} 处关键字上下文`,
  snippetLoadingContext: '正在按需提取正文上下文…',
  heroTitle: '全站搜索',
  heroStatsAria: '搜索引擎规格',
  heroScopeKey: '文档版本',
  heroScaleKey: '索引规模',
  heroScaleVal: (docs, cols) => `${docs} 篇 · ${cols} 栏目`,
  heroEngineKey: '检索引擎',
  heroEngineVal: 'BM25F 分片倒排 · 按需拉取正文',
  inputPlaceholder:
    '输入组件名、API 或自然语言短句（如 gdb 事务处理、ghttp.Request、"规范路由"、gf gen dao、gdb -sqlite）…',
  inputAriaLabel: '搜索 GoFrame 全站栏目、文档与正文内容',
  inputClearAria: '清空搜索关键字',
  inputSubmit: '搜索',
  hotAriaLabel: '热门搜索关键词',
  hotLabel: '热门检索',
  discoveryColumnsTitle: '按栏目浏览核心文档',
  discoveryReadPreface: '阅读框架前言',
  discoveryDocCount: (count) => `${count} 篇`,
  tipsAriaLabel: '搜索引擎能力说明',
  tipsBm25Title: '自然语言分词与 Go API 识别',
  tipsBm25Prefix: '直接输入问题短句或 API 符号（如 ',
  tipsBm25Mid: '、',
  tipsBm25Suffix: '），支持驼峰子词拆分、BM25F 与同节共现排序。',
  tipsSynonymTitle: '同义词扩展与拼写容错',
  tipsSynonymPrefix: '支持 GoFrame 组件别名互通（如 ',
  tipsSynonymMid1: '、',
  tipsSynonymMid2: '）及英文拼写容错（如 ',
  tipsSynonymSuffix: '）。',
  tipsSyntaxTitle: '高级检索语法与按需定位',
  tipsSyntaxPrefix: '支持 ',
  tipsSyntaxMid: ' 精确短语与 ',
  tipsSyntaxSuffix: ' 排除词；点击命中上下文直达正文位置并高亮所有匹配。',
  loadingShards: '正在按需检索倒排分片…',
  sidebarAriaLabel: '搜索结果筛选栏',
  sidebarCategories: '命中栏目分布',
  sidebarAllCategories: '全部命中栏目',
  sidebarSections: '内容板块',
  sidebarMatchScope: '命中位置',
  scopeAll: '全部位置',
  scopeHeading: '标题或章节命中',
  scopeBody: '正文上下文命中',
  statusSearchingShards: '检索倒排分片…',
  statusLoadingContexts: '按需提取本页正文上下文…',
  sortAriaLabel: '排序方式',
  sortRelevance: 'BM25F 相关度',
  sortUpdated: '最近更新',
  analysisApplyCorrectionTitle: (to) => `点击替换为“${to}”`,
  analysisCorrectedLabel: '已容错纠错：',
  analysisSynonymLabel: '同义词扩展：',
  analysisPhraseLabel: (phrase) => `精确短语：“${phrase}”`,
  analysisExcludeLabel: (term) => `已排除：-${term}`,
  analysisTokensLabel: '分词：',
  noticePartialMatch:
    '未找到同时包含全部检索词的文档，以下按 BM25F 相关性展示高覆盖度的相近结果。',
  filtersRemoveCategory: '移除栏目筛选',
  filtersCategoryPrefix: '栏目：',
  filtersSectionPrefix: '板块：',
  filtersScopePrefix: '位置：',
  filtersReset: '重置筛选',
  mobileAll: '全部',
  columnsAriaLabel: '搜索出的相关栏目',
  columnsTitle: '匹配栏目',
  columnsBadge: (count) => `${count} 个`,
  columnsCollapse: '收起部分栏目',
  columnsExpandAll: (count) => `展开全部 ${count} 个栏目`,
  columnsTag: '栏目',
  columnsTotalDocs: (count) => `共 ${count} 篇`,
  columnsFiltered: '✓ 已筛选此栏目',
  columnsFilterWithHits: (count) => `仅看此栏目 (${count} 篇命中)`,
  columnsFilterAction: '筛选此栏目',
  columnsEnter: '进入栏目',
  articlesAriaLabel: '匹配文档与关键字上下文',
  articlesTitle: '匹配文档与关键字上下文',
  articlesBadge: (count) => `${count} 篇`,
  articlesRangeHint: (start, end) => `当前显示第 ${start}–${end} 篇`,
  emptyTitle: (query) => `未找到与“${query}”匹配的文档`,
  emptyDescFiltered:
    '当前启用了栏目或板块筛选条件，尝试重置筛选后查看全站匹配结果。',
  emptyDescDefault:
    '可以尝试减少限定词、去掉引号或排除条件，或点击下方热门主题探索。',
  emptyResetBtn: '重置筛选条件',
  paginationAriaLabel: '搜索结果分页导航',
  paginationPrev: '上一页',
  paginationNext: '下一页',
};

const EN_MESSAGES: SearchPageMessages = {
  sectionAll: 'All Sections',
  sectionManual: 'Manual',
  sectionQuick: 'Quick Start',
  sectionExamples: 'Examples',
  sectionCourse: 'Tutorials',
  sectionAi: 'AI Coding',
  sectionRelease: 'Releases',
  sectionCommunity: 'Community',
  errorLoadIndexFallback: 'Failed to load search index. Please try again later.',
  errorSearchFallback: 'Search failed. Please try again later.',
  errorTitle: 'Failed to load search index',
  errorReloadBtn: 'Reload Page',
  treeCollapse: (label) => `Collapse ${label} subsections`,
  treeExpand: (label) => `Expand ${label} subsections`,
  metaTitleWithQuery: (query) => `Search "${query}" | GoFrame`,
  metaTitle: 'Site Search | GoFrame',
  metaDescription:
    'GoFrame official documentation search engine powered by BM25F sharded inverted index, Go API symbol splitting, synonym expansion, typo tolerance, and on-demand context snippets.',
  articleBreadcrumbAria: 'Section breadcrumb',
  articleFilterByCategory: (name) => `Filter by "${name}"`,
  articleCoverageBadge: (matched, total) => `${matched}/${total} terms`,
  articleHitCount: (count) => `${count} hits`,
  articleMatchedHeadingsAria: 'Matched sections',
  articleMatchedHeadingsLabel: 'Matched Sections',
  snippetIntroLabel: 'Introduction',
  snippetJumpToHeading: 'Jump to section',
  snippetJumpToKeyword: 'Locate match',
  snippetCollapseMore: 'Collapse extra snippets',
  snippetExpandMore: (count) => `Show ${count} more context snippets`,
  snippetLoadingContext: 'Loading document context on demand...',
  heroTitle: 'Site Search',
  heroStatsAria: 'Search engine stats',
  heroScopeKey: 'Docs Version',
  heroScaleKey: 'Index Scale',
  heroScaleVal: (docs, cols) => `${docs} docs · ${cols} sections`,
  heroEngineKey: 'Engine',
  heroEngineVal: 'BM25F Sharded Index · On-Demand Context',
  inputPlaceholder:
    'Search components, Go APIs, or phrases (e.g. gdb transaction, ghttp.Request, "Strict Routing", gf gen dao, gdb -sqlite)...',
  inputAriaLabel: 'Search GoFrame documentation sections, titles, and content',
  inputClearAria: 'Clear search query',
  inputSubmit: 'Search',
  hotAriaLabel: 'Popular searches',
  hotLabel: 'Popular',
  discoveryColumnsTitle: 'Browse Core Documentation Sections',
  discoveryReadPreface: 'Read Framework Preface',
  discoveryDocCount: (count) => `${count} docs`,
  tipsAriaLabel: 'Search capabilities',
  tipsBm25Title: 'BM25F Ranking & Go API Splitting',
  tipsBm25Prefix: 'Search natural queries or Go symbols (e.g. ',
  tipsBm25Mid: ', ',
  tipsBm25Suffix:
    ') with CamelCase splitting, BM25F scoring, and same-section proximity boost.',
  tipsSynonymTitle: 'Synonym Expansion & Typo Tolerance',
  tipsSynonymPrefix: 'Supports component aliases (e.g. ',
  tipsSynonymMid1: ', ',
  tipsSynonymMid2: ') and automatic fuzzy typo correction (e.g. ',
  tipsSynonymSuffix: ').',
  tipsSyntaxTitle: 'Advanced Syntax & In-Page Locator',
  tipsSyntaxPrefix: 'Use ',
  tipsSyntaxMid: ' for exact phrases and ',
  tipsSyntaxSuffix:
    ' to exclude terms; click any snippet to jump directly to the highlighted match.',
  loadingShards: 'Querying sharded inverted index...',
  sidebarAriaLabel: 'Search result filters',
  sidebarCategories: 'Matched Sections',
  sidebarAllCategories: 'All Sections',
  sidebarSections: 'Content Area',
  sidebarMatchScope: 'Match Scope',
  scopeAll: 'All Matches',
  scopeHeading: 'Title or Headings',
  scopeBody: 'Body Content',
  statusSearchingShards: 'Searching shards...',
  statusLoadingContexts: 'Loading page contexts...',
  sortAriaLabel: 'Sort order',
  sortRelevance: 'BM25F Relevance',
  sortUpdated: 'Recently Updated',
  analysisApplyCorrectionTitle: (to) => `Click to replace with "${to}"`,
  analysisCorrectedLabel: 'Auto-corrected: ',
  analysisSynonymLabel: 'Synonyms: ',
  analysisPhraseLabel: (phrase) => `Exact phrase: "${phrase}"`,
  analysisExcludeLabel: (term) => `Excluded: -${term}`,
  analysisTokensLabel: 'Terms: ',
  noticePartialMatch:
    'No single document contains every search term. Showing the highest-coverage matches ranked by BM25F.',
  filtersRemoveCategory: 'Remove section filter',
  filtersCategoryPrefix: 'Section: ',
  filtersSectionPrefix: 'Area: ',
  filtersScopePrefix: 'Scope: ',
  filtersReset: 'Reset filters',
  mobileAll: 'All',
  columnsAriaLabel: 'Matched sections',
  columnsTitle: 'Matched Sections',
  columnsBadge: (count) => `${count}`,
  columnsCollapse: 'Show fewer',
  columnsExpandAll: (count) => `Show all ${count} sections`,
  columnsTag: 'Section',
  columnsTotalDocs: (count) => `${count} docs`,
  columnsFiltered: '✓ Filtered',
  columnsFilterWithHits: (count) => `Filter (${count} hits)`,
  columnsFilterAction: 'Filter section',
  columnsEnter: 'Open',
  articlesAriaLabel: 'Matched documents and snippets',
  articlesTitle: 'Matched Documents & Context',
  articlesBadge: (count) => `${count} docs`,
  articlesRangeHint: (start, end) => `Showing ${start}–${end}`,
  emptyTitle: (query) => `No documents matched "${query}"`,
  emptyDescFiltered:
    'Active section or area filters may be hiding results. Try resetting filters to search all docs.',
  emptyDescDefault:
    'Try fewer keywords, remove quotes or exclusions, or pick a popular topic below.',
  emptyResetBtn: 'Reset Filters',
  paginationAriaLabel: 'Search results pagination',
  paginationPrev: 'Previous',
  paginationNext: 'Next',
};

export function getSearchPageMessages(isEn: boolean): SearchPageMessages {
  return isEn ? EN_MESSAGES : ZH_MESSAGES;
}
