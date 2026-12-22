const crypto = require('crypto');
const path = require('path');
const GithubSlugger = require('github-slugger');
const {buildRuntimeSearchLexicon} = require('./search-lexicon');

let jiebaLib = null;
try {
  // eslint-disable-next-line global-require
  jiebaLib = require('@node-rs/jieba');
} catch {
  jiebaLib = null;
}

const SEARCH_SHARD_COUNT = 64;
const MAX_CODE_BLOCK_CHARS = 2500;

const HOT_KEYWORDS_BY_LOCALE = {
  'zh-Hans': [
    'gdb',
    'ghttp',
    '规范路由',
    'gvalid',
    'gf gen dao',
    'gcfg',
    'glog',
    'gerror',
    'OpenTelemetry',
    '微服务',
    '中间件',
    '事务处理',
  ],
  en: [
    'gdb',
    'ghttp',
    'Strict Routing',
    'gvalid',
    'gf gen dao',
    'gcfg',
    'glog',
    'gerror',
    'OpenTelemetry',
    'Microservice',
    'Middleware',
    'Transaction',
  ],
};

// Preferred featured column slugs (stable across both zh-Hans and en locales)
const FEATURED_COLUMN_SLUGS = [
  '/quick',
  '/docs/core',
  '/docs/core/gdb',
  '/docs/web',
  '/docs/core/gvalid',
  '/docs/core/gcfg',
  '/docs/microservice',
  '/docs/obs',
  '/docs/cli',
  '/docs/components',
  '/ai',
  '/examples',
];

const STOPWORDS = new Set([
  // Chinese high-frequency grammatical & conversational question words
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
  // English stopwords
  'the', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'for', 'on', 'with', 'as',
  'by', 'at', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'it', 'its',
  'this', 'that', 'these', 'those', 'from', 'not', 'no', 'can', 'could', 'will',
  'would', 'should', 'has', 'have', 'had', 'do', 'does', 'did', 'if', 'then',
  'else', 'when', 'where', 'which', 'who', 'what', 'why', 'how', 'all', 'any',
  'each', 'more', 'most', 'some', 'such', 'only', 'into', 'out', 'up', 'down',
  'over', 'under', 'use', 'used', 'using', 'via', 'about',
]);

const PURE_CJK_RE = /^[\u3400-\u9fff\uf900-\ufaff]+$/;
const ASCII_STEM_ELIGIBLE_RE = /^[a-z]{4,}$/;
const TECH_COMPOUND_RE =
  /(?:\/[a-z0-9._-]+){2,}|[a-z][a-z0-9]*(?:[._-][a-z0-9]+)+|[a-z0-9]+(?:\+\+|#)/gi;
const CAMEL_IDENTIFIER_RE =
  /\b(?:[a-z][a-z0-9]*[A-Z][A-Za-z0-9]*|[A-Z]{2,}[a-z][A-Za-z0-9]*|[A-Z][a-z0-9]+[A-Z][A-Za-z0-9]*)\b/g;
const VERSIONED_ALPHA_RE = /^([a-z]{2,})v\d+(?:\.\d+)?$/;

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

function ensureJiebaInitialized(customDomainWords) {
  if (!jiebaLib || globalThis.__gfSiteJiebaDictLoaded) {
    return;
  }
  globalThis.__gfSiteJiebaDictLoaded = true;
  const words = Array.isArray(customDomainWords)
    ? customDomainWords
    : buildRuntimeSearchLexicon([]).domainWords;
  if (words.length === 0) {
    return;
  }
  try {
    const dictText = `${words.map((w) => `${w} 10000 n`).join('\n')}\n`;
    jiebaLib.loadDict(Buffer.from(dictText, 'utf8'));
  } catch {
    // Already loaded in this process (e.g. dev hot reload); safe to continue
  }
}

function fnv1aShard(term, shardCount = SEARCH_SHARD_COUNT) {
  let h = 2166136261;
  for (let i = 0; i < term.length; i += 1) {
    h ^= term.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % shardCount;
}

/**
 * Lightweight, deterministic English suffix stemmer shared with the browser
 * query analyzer so inflections match without mangling GoFrame/Go proper nouns.
 */
function stemEnglishToken(token) {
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

/**
 * Split CamelCase / PascalCase Go identifiers (e.g. `ScanAndCount`,
 * `MiddlewareHandlerResponse`, `OmitEmpty`) into lowercase sub-tokens so both
 * exact identifier lookups and keyword queries match reliably.
 */
function splitCamelCaseIdentifier(identifier) {
  const spaced = identifier
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2');
  return spaced
    .split(/\s+/)
    .map((p) => p.toLowerCase())
    .filter((p) => p.length >= 2 && !STOPWORDS.has(p));
}

function tokenizeForIndex(text, localeId = 'zh-Hans') {
  const tokens = [];
  if (!text) {
    return tokens;
  }
  const isEnglish = localeId === 'en';
  if (!isEnglish) {
    ensureJiebaInitialized();
  }

  // 1. Extract compound technical identifiers (`g.DB`, `ghttp.Request`, `/docs/core`, `deleted_at`, `c++`)
  for (const m of text.matchAll(TECH_COMPOUND_RE)) {
    const raw = m[0].toLowerCase();
    if (raw.length >= 2 && raw.length <= 48) {
      tokens.push(raw);
    }
  }

  // 2. Extract CamelCase / PascalCase Go symbol sub-tokens before lowercasing
  for (const m of text.matchAll(CAMEL_IDENTIFIER_RE)) {
    const ident = m[0];
    if (ident.length > 48) {
      continue;
    }
    const subParts = splitCamelCaseIdentifier(ident);
    if (subParts.length >= 2) {
      for (const sp of subParts) {
        tokens.push(sp);
        const spStem = stemEnglishToken(sp);
        if (spStem !== sp && !STOPWORDS.has(spStem)) {
          tokens.push(spStem);
        }
      }
    }
  }

  // 3. Primary segmentation (Jieba search mode for Chinese; fast delimiter split for English)
  let segments;
  if (!isEnglish && jiebaLib) {
    segments = jiebaLib.cutForSearch(text, true);
  } else {
    segments = text.split(
      /[\s,.;:!?()[\]{}<>'"/\\|`~=*+\-，。；：！？（）【】《》、""'']+/,
    );
  }

  for (const rawSeg of segments) {
    const t = rawSeg.trim().toLowerCase();
    if (!t || t.length > 40) {
      continue;
    }
    if (STOPWORDS.has(t)) {
      continue;
    }
    if (/^[\p{P}\p{S}\s]+$/u.test(t)) {
      continue;
    }
    if (/^\d+$/.test(t) && t.length !== 4) {
      continue;
    }
    if (t.length === 1) {
      continue;
    }

    tokens.push(t);

    // Emit base prefix for versioned tech tokens (e.g. openapiv3 -> openapi, sqlite3 -> sqlite)
    const verMatch = VERSIONED_ALPHA_RE.exec(t);
    if (verMatch && verMatch[1].length >= 2 && !STOPWORDS.has(verMatch[1])) {
      tokens.push(verMatch[1]);
    }

    // Emit English stem alongside exact form
    const stem = stemEnglishToken(t);
    if (stem !== t && !STOPWORDS.has(stem)) {
      tokens.push(stem);
    }

    // Emit overlapping 2-char CJK bigrams for 3+ char pure Chinese terms
    if (!isEnglish && t.length >= 3 && PURE_CJK_RE.test(t)) {
      for (let i = 0; i < t.length - 1; i += 1) {
        const bg = t.slice(i, i + 2);
        if (!STOPWORDS.has(bg)) {
          tokens.push(bg);
        }
      }
    }
  }

  return tokens;
}

function decodeBasicEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function cleanHeadingDisplay(raw, stripNowrapWrappersInLine) {
  let text = String(raw || '').trim();
  text = text.replace(/\s*\{#[^}]+\}\s*$/, '');
  if (typeof stripNowrapWrappersInLine === 'function') {
    text = stripNowrapWrappersInLine(text);
  }
  text = text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/[*_~]/g, '')
    .replace(/\\([\\`*_{}[\]()#+\-.!|])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  return decodeBasicEntities(text);
}

function extractExplicitAnchor(raw) {
  const m = /\s*\{#([^}\s]+)\}\s*$/.exec(String(raw || ''));
  return m ? m[1].trim() : '';
}

function cleanProseLines(lines, stripNowrapWrappersInLine) {
  const out = [];
  for (const rawLine of lines) {
    let line = rawLine;
    if (
      /^\s*import\s+.+\s+from\s+['"](?:@theme\/|@site\/|@docusaurus\/)[^'"]+['"];?\s*$/.test(
        line,
      )
    ) {
      continue;
    }
    if (
      /^\s*<(?:DocCardList|Tabs|TabItem|AdBanner)\b[^>]*\/?>\s*$/.test(line) ||
      /^\s*<\/(?:DocCardList|Tabs|TabItem|AdBanner)>\s*$/.test(line)
    ) {
      continue;
    }
    line = line.replace(/<!--[\s\S]*?-->/g, ' ');
    const adm = /^\s*:::[a-zA-Z0-9_-]*(?:\[([^\]]*)\])?\s*(.*)$/.exec(line);
    if (adm) {
      const title = (adm[1] || adm[2] || '').trim();
      if (title) {
        out.push(title);
      }
      continue;
    }
    if (/^\s*\|?\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(line)) {
      continue;
    }
    if (typeof stripNowrapWrappersInLine === 'function') {
      line = stripNowrapWrappersInLine(line);
    }
    if (/^\s*\|.+\|\s*$/.test(line)) {
      line = line
        .replace(/^\s*\|\s*/, '')
        .replace(/\s*\|\s*$/, '')
        .replace(/\s*\|\s*/g, ' · ');
    }
    line = line.replace(/!\[[^\]]*\]\((?:<[^>]+>|[^)\s]+)(?:\s+"[^"]*")?\)/g, ' ');
    line = line.replace(
      /(?<!!)\[([^\]]+)\]\((?:<[^>]+>|[^)\s]+)(?:\s+"[^"]*")?\)/g,
      '$1',
    );
    line = line.replace(/<[^>]+>/g, ' ');
    line = line
      .replace(/^\s*>\s?/g, '')
      .replace(/^\s*[-*+]\s+/, '')
      .replace(/^\s*\d+\.\s+/, '');
    line = line
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/~~([^~]+)~~/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/(^|\s)\*([^*\n]+)\*(?=\s|[，。！？、；：,.!?;:]|$)/g, '$1$2')
      .replace(/\\([\\`*_{}[\]()#+\-.!|])/g, '$1');

    line = decodeBasicEntities(line).replace(/\s+/g, ' ').trim();
    if (line) {
      out.push(line);
    }
  }
  return out.join(' ').replace(/\s+/g, ' ').trim();
}

function cleanCodeBlock(lines) {
  const kept = [];
  for (const raw of lines) {
    const line = raw
      .replace(/[┌┐└┘├┤┬┴┼─│═║╔╗╚╝╠╣╦╩╬]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!line) {
      continue;
    }
    kept.push(line);
  }
  const joined = kept.join(' ').replace(/\s+/g, ' ').trim();
  if (joined.length <= MAX_CODE_BLOCK_CHARS) {
    return joined;
  }
  return joined.slice(0, MAX_CODE_BLOCK_CHARS).trimEnd();
}

function extractSearchSections(rawBody, stripNowrapWrappersInLine) {
  const source = String(rawBody || '').replace(/<!--[\s\S]*?-->/g, '');
  const lines = source.split(/\r?\n/);
  const slugger = new GithubSlugger();

  const sections = [];
  let currentHeading = '';
  let currentId = '';
  let proseBuf = [];
  let parts = [];

  let fence = null;
  let codeBuf = [];
  let skipFence = false;

  const flushProse = () => {
    if (proseBuf.length === 0) {
      return;
    }
    const cleaned = cleanProseLines(proseBuf, stripNowrapWrappersInLine);
    if (cleaned) {
      parts.push(cleaned);
    }
    proseBuf = [];
  };

  const flushSection = () => {
    flushProse();
    const text = parts.join(' ').replace(/\s+/g, ' ').trim();
    if (currentHeading || text) {
      sections.push([currentHeading, currentId, text]);
    }
    parts = [];
  };

  for (const line of lines) {
    const fenceMatch = /^\s*(`{3,}|~{3,})(.*)$/.exec(line);
    if (fenceMatch) {
      const marker = fenceMatch[1][0];
      const len = fenceMatch[1].length;
      if (!fence) {
        flushProse();
        fence = {marker, len};
        const lang = (fenceMatch[2] || '').trim().toLowerCase();
        skipFence = lang.startsWith('mermaid');
        codeBuf = [];
      } else if (fence.marker === marker && len >= fence.len) {
        if (!skipFence && codeBuf.length > 0) {
          const cleanedCode = cleanCodeBlock(codeBuf);
          if (cleanedCode) {
            parts.push(cleanedCode);
          }
        }
        fence = null;
        codeBuf = [];
        skipFence = false;
      } else {
        codeBuf.push(line);
      }
      continue;
    }

    if (fence) {
      if (!skipFence) {
        codeBuf.push(line);
      }
      continue;
    }

    const hm = /^(#{1,4})\s+(.+?)\s*#*$/.exec(line);
    if (hm) {
      const level = hm[1].length;
      const rawHeading = hm[2];
      const explicitId = extractExplicitAnchor(rawHeading);
      const display = cleanHeadingDisplay(rawHeading, stripNowrapWrappersInLine);
      if (!display) {
        continue;
      }
      if (level === 1) {
        continue;
      }
      flushSection();
      currentHeading = display;
      currentId = explicitId || slugger.slug(display);
      continue;
    }

    proseBuf.push(line);
  }

  flushSection();
  return sections;
}

function extractPlainExcerpt(doc, maxLen = 160, stripNowrapWrappersInLine = null) {
  const rawDesc = String(doc?.description || '').trim();
  const cleanText = (str) =>
    decodeBasicEntities(
      String(str || '')
        .replace(/`([^`]+)`/g, '$1')
        .replace(/<[^>]+>/g, ' ')
        .replace(/[*_~]/g, '')
        .replace(/\s+/g, ' ')
        .trim(),
    );

  const desc = cleanText(rawDesc);
  if (desc && desc.length >= 16) {
    return desc.length <= maxLen ? desc : `${desc.slice(0, maxLen).trimEnd()}…`;
  }

  const sections = extractSearchSections(doc?.rawBody || '', stripNowrapWrappersInLine);
  for (const sec of sections) {
    const t = cleanText(sec[2]);
    if (t) {
      return t.length <= maxLen ? t : `${t.slice(0, maxLen).trimEnd()}…`;
    }
  }
  return desc;
}

function classifyDocSectionGroup(relDocPath) {
  const p = String(relDocPath || '');
  if (p.startsWith('quick/')) {
    return 'quick';
  }
  if (p.startsWith('examples/')) {
    return 'examples';
  }
  if (p.startsWith('course/')) {
    return 'course';
  }
  if (p.startsWith('ai/')) {
    return 'ai';
  }
  if (p.startsWith('release/')) {
    return 'release';
  }
  if (p.startsWith('community/')) {
    return 'community';
  }
  return 'manual';
}

function resolveDocTone(relDocPath) {
  const p = String(relDocPath || '');
  if (p.startsWith('quick/') || p.startsWith('docs/核心组件/')) {
    return 'core';
  }
  if (
    p.startsWith('docs/WEB服务开发/') ||
    p.startsWith('docs/微服务开发/') ||
    p.startsWith('docs/服务可观测性/')
  ) {
    return 'web';
  }
  if (p.startsWith('ai/')) {
    return 'ai';
  }
  if (p.startsWith('examples/') || p.startsWith('course/')) {
    return 'example';
  }
  if (p.startsWith('release/')) {
    return 'release';
  }
  if (p.startsWith('community/')) {
    return 'community';
  }
  return 'component';
}

function resolveColumnTone(dirRel) {
  return resolveDocTone(`${dirRel || ''}/`);
}

function buildColumnsAndTree({
  searchableDocs,
  columnGeoState,
  localeId,
  stripNowrapWrappersInLine,
}) {
  const geoByCatId = new Map();
  const geoByDir = columnGeoState?.colByDir || new Map();
  const geoOrderMap = new Map();

  const geoCols = columnGeoState?.columns || [];
  for (let idx = 0; idx < geoCols.length; idx += 1) {
    const col = geoCols[idx];
    geoOrderMap.set(col.id, idx);
    if (Array.isArray(col.categoryPath) && col.categoryPath.length > 0) {
      const catId = col.categoryPath.join('/');
      if (!geoByCatId.has(catId)) {
        geoByCatId.set(catId, col);
      }
    }
  }

  const rootMap = new Map();
  const flatById = new Map();

  for (let dIdx = 0; dIdx < searchableDocs.length; dIdx += 1) {
    const doc = searchableDocs[dIdx];
    const pathLabels =
      Array.isArray(doc.categoryPath) && doc.categoryPath.length > 0
        ? doc.categoryPath
        : [doc.section || (localeId === 'en' ? 'Documentation' : '文档')];

    // Find nearest column geo entry for this doc's directory hierarchy
    const docDir = path.posix.dirname(doc.relDocPath || '');
    const ancestorGeos = [];
    let curDir = docDir;
    while (curDir && curDir !== '.') {
      const g = geoByDir.get(curDir);
      if (g) {
        ancestorGeos.unshift(g);
      }
      const nextDir = path.posix.dirname(curDir);
      if (nextDir === curDir) {
        break;
      }
      curDir = nextDir;
    }

    let levelMap = rootMap;
    for (let i = 0; i < pathLabels.length; i += 1) {
      const label = pathLabels[i];
      const id = pathLabels.slice(0, i + 1).join('/');
      const subPath = pathLabels.slice(0, i + 1);

      let geo = geoByCatId.get(id) || null;
      if (!geo) {
        const lowerLabel = label.toLowerCase();
        geo =
          ancestorGeos.find(
            (g) =>
              g.shortLabel.toLowerCase() === lowerLabel ||
              g.title.toLowerCase() === lowerLabel,
          ) || null;
      }

      const sortOrder = geo
        ? geoOrderMap.get(geo.id) ?? 10000 + dIdx
        : 10000 + dIdx;

      let node = levelMap.get(id);
      if (!node) {
        node = {
          id,
          label,
          sortOrder,
          count: 0,
          childrenMap: new Map(),
        };
        levelMap.set(id, node);
      } else if (sortOrder < node.sortOrder) {
        node.sortOrder = sortOrder;
      }
      node.count += 1;

      if (!flatById.has(id)) {
        const title = geo?.title || label;
        const shortLabel = geo?.shortLabel || label;
        const description =
          geo?.description ||
          (geo?.landingDoc
            ? extractPlainExcerpt(geo.landingDoc, 130, stripNowrapWrappersInLine)
            : '');
        const href =
          geo?.landingPermalink || geo?.firstDocPermalink || doc.permalink || null;
        const slug = geo?.slug || null;
        const tone = geo
          ? resolveColumnTone(geo.dirRel)
          : resolveDocTone(doc.relDocPath);

        flatById.set(id, {
          id,
          slug,
          title,
          shortLabel,
          description,
          path: subPath,
          href,
          docCount: 0,
          tone,
          sortOrder,
        });
      }
      flatById.get(id).docCount += 1;

      levelMap = node.childrenMap;
    }
  }

  function serializeTree(levelMap) {
    return [...levelMap.values()]
      .sort(
        (a, b) =>
          a.sortOrder - b.sortOrder || a.label.localeCompare(b.label, localeId),
      )
      .map((node) => {
        const children = serializeTree(node.childrenMap);
        return {
          id: node.id,
          label: node.label,
          count: node.count,
          ...(children.length > 0 ? {children} : {}),
        };
      });
  }

  const categoryTree = serializeTree(rootMap);
  const columns = [...flatById.values()]
    .filter((c) => c.docCount > 0)
    .sort(
      (a, b) =>
        a.sortOrder - b.sortOrder || a.title.localeCompare(b.title, localeId),
    )
    .map(({sortOrder: _so, slug: _sl, ...rest}) => rest);

  return {
    columns,
    columnsWithSlug: [...flatById.values()].filter((c) => c.docCount > 0),
    categoryTree,
  };
}

function buildFeaturedColumns(columnsWithSlug, columnGeoState, localeId, stripNowrapWrappersInLine) {
  const bySlug = new Map();
  for (const col of columnsWithSlug) {
    if (col.slug && !bySlug.has(col.slug)) {
      bySlug.set(col.slug, col);
    }
  }
  const geoById = columnGeoState?.colById || new Map();

  const picked = [];
  const seenIds = new Set();
  const seenHrefs = new Set();

  for (const slug of FEATURED_COLUMN_SLUGS) {
    const matched = bySlug.get(slug);
    if (
      matched &&
      !seenIds.has(matched.id) &&
      (!matched.href || !seenHrefs.has(matched.href))
    ) {
      seenIds.add(matched.id);
      if (matched.href) {
        seenHrefs.add(matched.href);
      }
      const {sortOrder: _so, slug: _sl, ...publicCol} = matched;
      picked.push(publicCol);
      continue;
    }
    // Fall back to direct columnGeo entry when categoryPath hierarchy merges a slug differently
    const geo = geoById.get(slug);
    if (geo && geo.docCount > 0) {
      const catId = (geo.categoryPath || [geo.shortLabel]).join('/');
      const href = geo.landingPermalink || geo.firstDocPermalink || null;
      if (!seenIds.has(catId) && (!href || !seenHrefs.has(href))) {
        seenIds.add(catId);
        if (href) {
          seenHrefs.add(href);
        }
        picked.push({
          id: catId,
          title: geo.title,
          shortLabel: geo.shortLabel,
          description:
            geo.description ||
            (geo.landingDoc
              ? extractPlainExcerpt(geo.landingDoc, 130, stripNowrapWrappersInLine)
              : ''),
          path: geo.categoryPath || [geo.shortLabel],
          href,
          docCount: geo.docCount,
          tone: resolveColumnTone(geo.dirRel),
        });
      }
    }
  }

  // Fill up to 12 with top-level columns if needed
  for (const col of columnsWithSlug) {
    if (picked.length >= 12) {
      break;
    }
    if (
      col.path.length === 1 &&
      !seenIds.has(col.id) &&
      (!col.href || !seenHrefs.has(col.href))
    ) {
      seenIds.add(col.id);
      if (col.href) {
        seenHrefs.add(col.href);
      }
      const {sortOrder: _so, slug: _sl, ...publicCol} = col;
      picked.push(publicCol);
    }
  }

  // Ensure deterministic ordering when fallback items exist
  void localeId;
  return picked.slice(0, 12);
}

function computeSearchVersion(searchableDocs, lexicon, localeId, versionLabel) {
  const hash = crypto.createHash('md5');
  hash.update(`gf-bm25f-v1|${localeId}|${versionLabel}\n`);
  const activeLexicon = lexicon || buildRuntimeSearchLexicon(searchableDocs);
  hash.update(activeLexicon.domainWords.join(' '));
  hash.update('\0');
  hash.update(JSON.stringify(activeLexicon.synonymGroups));
  hash.update('\n');
  for (const doc of searchableDocs) {
    hash.update(doc.permalink);
    hash.update('\0');
    hash.update(doc.title || '');
    hash.update('\0');
    hash.update(doc.updatedAt || '');
    hash.update('\0');
    hash.update(String((doc.rawBody || '').length));
    hash.update('\n');
  }
  return hash.digest('hex').slice(0, 10);
}

function selectSearchableDocs(collectedDocs) {
  return (collectedDocs || []).filter((doc) => !doc.isCategoryIndex);
}

function buildSearchBootstrap({
  collectedDocs,
  columnGeoState,
  localeId = 'zh-Hans',
  versionLabel = 'current',
  stripNowrapWrappersInLine,
}) {
  const searchableDocs = selectSearchableDocs(collectedDocs);
  const lexicon = buildRuntimeSearchLexicon(collectedDocs);
  const version = computeSearchVersion(
    searchableDocs,
    lexicon,
    localeId,
    versionLabel,
  );
  const {columns, columnsWithSlug} = buildColumnsAndTree({
    searchableDocs,
    columnGeoState,
    localeId,
    stripNowrapWrappersInLine,
  });

  const hotKeywords =
    HOT_KEYWORDS_BY_LOCALE[localeId] || HOT_KEYWORDS_BY_LOCALE['zh-Hans'];

  return {
    version,
    locale: localeId,
    versionLabel,
    shardCount: SEARCH_SHARD_COUNT,
    stats: {
      articleCount: searchableDocs.length,
      columnCount: columns.length,
    },
    hotKeywords,
    featuredColumns: buildFeaturedColumns(
      columnsWithSlug,
      columnGeoState,
      localeId,
      stripNowrapWrappersInLine,
    ),
  };
}

/**
 * Build full BM25F sharded inverted index + compact vocabulary + per-document
 * cleaned section JSON payloads for zero-full-download on-demand retrieval.
 */
function buildSearchPayload({
  collectedDocs,
  columnGeoState,
  localeId = 'zh-Hans',
  versionLabel = 'current',
  stripNowrapWrappersInLine,
  shardCount = SEARCH_SHARD_COUNT,
}) {
  const searchableDocs = selectSearchableDocs(collectedDocs);
  const lexicon = buildRuntimeSearchLexicon(collectedDocs);
  if (localeId !== 'en') {
    ensureJiebaInitialized(lexicon.domainWords);
  }
  const version = computeSearchVersion(
    searchableDocs,
    lexicon,
    localeId,
    versionLabel,
  );
  const {columns, categoryTree} = buildColumnsAndTree({
    searchableDocs,
    columnGeoState,
    localeId,
    stripNowrapWrappersInLine,
  });

  const metaDocs = [];
  const docSections = []; // docSections[docId] = Array<[heading, headingId, plainText]>

  // term -> Map<docId, [titleTF, headingTF, metaTF, bodyTF, sectionMask]>
  const inverted = new Map();
  const importantTerms = new Set();

  let sumTitleLen = 0;
  let sumHeadingLen = 0;
  let sumMetaLen = 0;
  let sumBodyLen = 0;

  const recordFieldTokens = (
    docId,
    tokens,
    slot,
    sectionBit = 0,
    isImportant = false,
  ) => {
    for (let k = 0; k < tokens.length; k += 1) {
      const term = tokens[k];
      let docMap = inverted.get(term);
      if (!docMap) {
        docMap = new Map();
        inverted.set(term, docMap);
      }
      let entry = docMap.get(docId);
      if (!entry) {
        entry = [0, 0, 0, 0, 0];
        docMap.set(docId, entry);
      }
      entry[slot] += 1;
      if (sectionBit !== 0) {
        entry[4] = (entry[4] | sectionBit) >>> 0;
      }
      if (isImportant) {
        importantTerms.add(term);
      }
    }
  };

  for (let i = 0; i < searchableDocs.length; i += 1) {
    const doc = searchableDocs[i];
    const sectionGroup = classifyDocSectionGroup(doc.relDocPath);
    const tone = resolveDocTone(doc.relDocPath);
    const categoryPath =
      Array.isArray(doc.categoryPath) && doc.categoryPath.length > 0
        ? doc.categoryPath
        : [doc.section || (localeId === 'en' ? 'Documentation' : '文档')];

    const sections = extractSearchSections(
      doc.rawBody,
      stripNowrapWrappersInLine,
    );
    const headings = sections
      .filter((sec) => sec[0])
      .map((sec) => [sec[0], sec[1]]);
    const excerpt = extractPlainExcerpt(doc, 160, stripNowrapWrappersInLine);

    // Tokenize all 4 BM25F fields
    const titleTokens = tokenizeForIndex(doc.title, localeId);
    const metaText = `${categoryPath.join(' ')} ${(doc.keywords || []).join(' ')} ${excerpt}`;
    const metaTokens = tokenizeForIndex(metaText, localeId);

    recordFieldTokens(i, titleTokens, 0, 0, true);
    recordFieldTokens(i, metaTokens, 2, 0, true);

    let headingLen = 0;
    let bodyLen = 0;
    for (let sIdx = 0; sIdx < sections.length; sIdx += 1) {
      const [hText, _hId, bodyText] = sections[sIdx];
      // Fold section index into 31-bit bitmask for O(1) same-section proximity check
      const secBit = (1 << (sIdx % 31)) >>> 0;
      if (hText) {
        const hTokens = tokenizeForIndex(hText, localeId);
        headingLen += hTokens.length;
        recordFieldTokens(i, hTokens, 1, secBit, true);
      }
      if (bodyText) {
        const bTokens = tokenizeForIndex(bodyText, localeId);
        bodyLen += bTokens.length;
        recordFieldTokens(i, bTokens, 3, secBit, false);
      }
    }

    const titleLen = Math.max(1, titleTokens.length);
    const normHeadingLen = Math.max(1, headingLen);
    const normMetaLen = Math.max(1, metaTokens.length);
    const normBodyLen = Math.max(1, bodyLen);

    sumTitleLen += titleLen;
    sumHeadingLen += normHeadingLen;
    sumMetaLen += normMetaLen;
    sumBodyLen += normBodyLen;

    metaDocs.push({
      i,
      s: doc.permalink,
      y: sectionGroup,
      t: doc.title,
      d: excerpt,
      c: categoryPath,
      cat: categoryPath[0] || doc.section || '',
      sub: categoryPath[1] || '',
      tn: tone,
      k: Array.isArray(doc.keywords) ? doc.keywords : [],
      h: headings,
      u: doc.updatedAt || doc.publishedAt || '',
      p: doc.publishedAt || '',
      dl: [titleLen, normHeadingLen, normMetaLen, normBodyLen],
    });

    docSections.push(sections);
  }

  const totalDocs = Math.max(1, metaDocs.length);
  const avgDl = [
    Number((sumTitleLen / totalDocs).toFixed(2)),
    Number((sumHeadingLen / totalDocs).toFixed(2)),
    Number((sumMetaLen / totalDocs).toFixed(2)),
    Number((sumBodyLen / totalDocs).toFixed(2)),
  ];

  // Partition postings into `shardCount` deterministic FNV-1a buckets
  const postingsShards = Array.from({length: shardCount}, () => ({}));
  const cjkVocab = [];
  const asciiVocab = [];
  const CJK_VOCAB_RE = /^[\u3400-\u9fff\uf900-\ufaff]{2,8}$/;
  const ASCII_VOCAB_RE = /^[a-z0-9/][a-z0-9_./+-]{1,24}$/;

  for (const [term, docMap] of inverted.entries()) {
    const shardIdx = fnv1aShard(term, shardCount);
    const flat = [];
    for (const [docId, entry] of docMap.entries()) {
      flat.push(docId, entry[0], entry[1], entry[2], entry[3], entry[4]);
    }
    postingsShards[shardIdx][term] = flat;

    const df = docMap.size;
    const isImp = importantTerms.has(term);
    if (localeId !== 'en' && CJK_VOCAB_RE.test(term) && (df >= 2 || isImp)) {
      cjkVocab.push(term);
    } else if (
      ASCII_VOCAB_RE.test(term) &&
      !/^[0-9a-f]{8,}$/.test(term) &&
      !/^\d+$/.test(term) &&
      (df >= 2 || isImp)
    ) {
      asciiVocab.push(term);
    }
  }

  cjkVocab.sort();
  asciiVocab.sort();

  return {
    version,
    meta: {
      version,
      locale: localeId,
      versionLabel,
      shardCount,
      avgDl,
      columns,
      categoryTree,
      docs: metaDocs,
    },
    vocab: {
      version,
      c: cjkVocab.join(' '),
      a: asciiVocab.join(' '),
    },
    postingsShards,
    docSections,
  };
}

module.exports = {
  SEARCH_SHARD_COUNT,
  HOT_KEYWORDS_BY_LOCALE,
  fnv1aShard,
  stemEnglishToken,
  splitCamelCaseIdentifier,
  tokenizeForIndex,
  extractSearchSections,
  extractPlainExcerpt,
  buildSearchBootstrap,
  buildSearchPayload,
};
