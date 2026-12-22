const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const {
  isCategoryListMarkdown,
  loadArticleDates,
  resolveArticleDates,
} = require('./article-dates');
const {
  buildSearchBootstrap,
  buildSearchPayload,
} = require('./site-search-builder');

const SITE_URL = 'https://goframe.org';
const SCHEMA_VERSION = '1.0';
const SOURCE_REPO = 'https://github.com/gogf/gf';
const DOCS_REPO = 'https://github.com/gogf/gf-site';
const SKILLS_REPO = 'https://github.com/gogf/skills';
const PKG_GO_DEV = 'https://pkg.go.dev/github.com/gogf/gf/v2';

const LOCALE_CONFIG = {
  'zh-Hans': {
    id: 'zh-Hans',
    htmlLang: 'zh-Hans',
    prefix: '',
    origin: SITE_URL,
    siteTitle: 'GoFrame',
    siteDescription:
      'GoFrame 是一款模块化、高性能、企业级的 Go 语言开发框架，提供完整的工程规范、丰富的核心组件（ORM、Web Server、微服务、OpenTelemetry 可观测性、CLI 代码生成）与开箱即用的基础库。',
    authorName: 'GoFrame Team',
    authorUrl: SOURCE_REPO,
    altLocale: {
      id: 'en',
      label: 'English Documentation Index',
      url: `${SITE_URL}/en`,
      llmsTxt: `${SITE_URL}/en/llms.txt`,
      searchIndex: `${SITE_URL}/en/search-index.json`,
    },
    copy: {
      summary:
        'GoFrame 是 Go 语言的模块化企业级应用开发框架（github.com/gogf/gf/v2）。本文件是当前最新版本文档的 AI 入口索引，AI Agent 可按多级栏目轻量索引或章节目录直接获取对应纯净 Markdown 原文。',
      endpointsHeading: '机器可读入口 (Machine-Readable Endpoints)',
      searchIndexLabel: '全站搜索索引 (JSON)',
      searchIndexDesc: (count) =>
        `包含当前最新版本全部 ${count} 篇公开文档的 URL、Markdown 链接、分类、H2/H3 章节大纲、关键词、估算 Token 与更新时间（schemaVersion: ${SCHEMA_VERSION}）`,
      feedDesc: '覆盖当前最新版本全部公开技术文档、实战教程与版本发布记录',
      skillsLabel: 'GoFrame Agent Skills 仓库',
      skillsDesc:
        '专为 Claude Code / Cursor / Codex / Copilot 等 AI 编辑器定制的 GoFrame 技能集（`npx skills add github.com/gogf/skills`）',
      mdConvention:
        '约定：当前版本任意公开文档页面 URL 追加 `.md` 即可获取对应的纯净 Markdown 原文（例如 `https://goframe.org/quick/install.md`）。',
      columnConvention: (count) =>
        `栏目轻量索引：全站共生成 ${count} 个层级栏目轻量索引（\`<column-slug>.llms.txt\`，含文档摘要、核心章节大纲与 Token 估算，例如 \`https://goframe.org/docs/core/gdb.llms.txt\`），适合按需精准检索。`,
      columnIndexesHeading: '按栏目划分的轻量索引 (Column Indexes)',
      columnIndexesIntro: (count) =>
        `以下列出核心栏目入口，全站共 ${count} 个多级栏目均提供独立的轻量 \`.llms.txt\` 索引（不含全文正文，可在任意栏目 \`.llms.txt\` 中继续下钻子栏目，或在 \`search-index.json\` 的 \`site.columnIndexes\` 中查看完整清单）：`,
      sectionColumnPointer: (title, url) => `> 栏目轻量索引：[${title}](${url})`,
      startHeading: '从这里开始 (Start Here)',
      startOrder:
        '推荐阅读顺序：前言 → 快速开始 → 核心组件（g / gdb） → WEB 服务开发（规范路由） → CLI 代码生成。使用 AI 辅助生成代码前建议先阅读 GoFrame Skills。',
      optionalHeading: 'Optional',
      tutorialsHeading: '实战教程 (Tutorials)',
      communityHeading: '社区文章与交流 (Community)',
      releaseHeading: '版本发布记录 (Release Notes)',
      externalHeading: '外部资源 (External Resources)',
      dirNavHeading: '目录导航',
      docsCount: (n) => `${n} 篇`,
      external: [
        ['官方网站', SITE_URL],
        ['英文文档站', `${SITE_URL}/en`],
        ['英文 LLMs.txt', `${SITE_URL}/en/llms.txt`],
        ['框架源码仓库', SOURCE_REPO],
        ['Go 包文档 (pkg.go.dev)', PKG_GO_DEV],
        ['GoFrame Skills 仓库', SKILLS_REPO],
        ['文档源码仓库', DOCS_REPO],
      ],
    },
  },
  en: {
    id: 'en',
    htmlLang: 'en-US',
    prefix: '/en',
    origin: `${SITE_URL}/en`,
    siteTitle: 'GoFrame',
    siteDescription:
      'GoFrame is a modular, high-performance, enterprise-grade Go application framework offering comprehensive engineering conventions, core components (ORM, Web Server, Microservices, OpenTelemetry Observability, CLI codegen), and standalone utility libraries.',
    authorName: 'GoFrame Team',
    authorUrl: SOURCE_REPO,
    altLocale: {
      id: 'zh-Hans',
      label: '中文文档索引 (Chinese Documentation Index)',
      url: SITE_URL,
      llmsTxt: `${SITE_URL}/llms.txt`,
      searchIndex: `${SITE_URL}/search-index.json`,
    },
    copy: {
      summary:
        'GoFrame is a modular enterprise application framework for Go (`github.com/gogf/gf/v2`). This file is the AI entry index for the latest documentation version. AI agents can navigate lightweight per-section `.llms.txt` indexes or fetch individual clean Markdown pages directly.',
      endpointsHeading: 'Machine-Readable Endpoints',
      searchIndexLabel: 'Full-Site Search Index (JSON)',
      searchIndexDesc: (count) =>
        `Metadata for all ${count} latest public docs including URL, Markdown URL, category, H2/H3 heading outline, keywords, estimated tokens, and timestamps (schemaVersion: ${SCHEMA_VERSION})`,
      feedDesc:
        'Covers all latest public technical docs, tutorials, community articles, and release notes',
      skillsLabel: 'GoFrame Agent Skills Repository',
      skillsDesc:
        'Official Agent Skills for Claude Code, Cursor, Codex, Copilot, and more (`npx skills add github.com/gogf/skills`)',
      mdConvention:
        'Convention: Append `.md` to any latest public doc URL to retrieve its clean Markdown source (e.g. `https://goframe.org/en/quick/install.md`).',
      columnConvention: (count) =>
        `Section Indexes: ${count} hierarchical lightweight section indexes (\`<column-slug>.llms.txt\` with summaries, heading outlines, and token estimates, e.g. \`https://goframe.org/en/docs/core/gdb.llms.txt\`) for focused retrieval.`,
      columnIndexesHeading: 'Section Indexes (.llms.txt)',
      columnIndexesIntro: (count) =>
        `Core section entry points below — all ${count} nested documentation sections publish their own lightweight \`.llms.txt\` index (metadata & outlines only, linking to child sections and listed completely in \`search-index.json\` under \`site.columnIndexes\`):`,
      sectionColumnPointer: (title, url) => `> Section Index: [${title}](${url})`,
      startHeading: 'Start Here',
      startOrder:
        'Suggested order: Preface -> Quick Start -> Core Components (g / gdb) -> Web Server (Strict Routing) -> CLI Codegen. Read GoFrame Skills before generating code.',
      optionalHeading: 'Optional',
      tutorialsHeading: 'Tutorials',
      communityHeading: 'Community Articles & Discussions',
      releaseHeading: 'Release Notes',
      externalHeading: 'External Resources',
      dirNavHeading: 'Directory Index',
      docsCount: (n) => `${n} docs`,
      external: [
        ['Official Website', SITE_URL],
        ['Chinese LLMs.txt', `${SITE_URL}/llms.txt`],
        ['Source Repository', SOURCE_REPO],
        ['Go Package Docs (pkg.go.dev)', PKG_GO_DEV],
        ['GoFrame Skills', SKILLS_REPO],
        ['Documentation Source', DOCS_REPO],
      ],
    },
  },
};

const START_SLUGS = [
  '/preface',
  '/quick/install',
  '/quick/hello-world',
  '/docs/core/g',
  '/docs/core/gdb',
  '/docs/web/router-registering-strict-router',
  '/docs/cli/gen',
  '/ai/goframe-skills',
];

const CORE_SECTIONS = [
  {
    id: 'quick-start',
    titles: {'zh-Hans': '快速开始', en: 'Quick Start'},
    dirs: ['quick/preface', 'quick/快速开始'],
  },
  {
    id: 'scaffold',
    titles: {'zh-Hans': '项目脚手架', en: 'Project Scaffold'},
    dirs: ['quick/项目脚手架'],
  },
  {
    id: 'core',
    titles: {'zh-Hans': '核心组件', en: 'Core Components'},
    dirs: ['docs/核心组件'],
    groupBySubdir: true,
  },
  {
    id: 'web',
    titles: {'zh-Hans': 'WEB 服务开发', en: 'Web Server'},
    dirs: ['docs/WEB服务开发'],
    groupBySubdir: true,
  },
  {
    id: 'microservice',
    titles: {'zh-Hans': '微服务开发', en: 'Microservices'},
    dirs: ['docs/微服务开发'],
  },
  {
    id: 'observability',
    titles: {'zh-Hans': '服务可观测性', en: 'Observability'},
    dirs: ['docs/服务可观测性'],
  },
  {
    id: 'components',
    titles: {'zh-Hans': '组件列表', en: 'Components'},
    dirs: ['docs/组件列表'],
    groupBySubdir: true,
  },
  {
    id: 'design',
    titles: {'zh-Hans': '框架设计', en: 'Framework Design'},
    dirs: ['docs/框架设计'],
  },
  {
    id: 'cli',
    titles: {'zh-Hans': '开发工具', en: 'Development Tools'},
    dirs: ['docs/开发工具'],
  },
  {
    id: 'deployment',
    titles: {'zh-Hans': '项目部署', en: 'Deployment'},
    dirs: ['docs/项目部署'],
  },
  {
    id: 'ai',
    titles: {'zh-Hans': 'AI 辅助开发', en: 'AI Assisted Development'},
    dirs: ['ai'],
  },
  {
    id: 'examples',
    titles: {'zh-Hans': '示例项目', en: 'Examples'},
    dirs: ['examples'],
    groupBySubdir: true,
  },
  {
    id: 'other',
    titles: {'zh-Hans': '其他资料', en: 'References'},
    dirs: ['docs/其他资料'],
  },
  {
    id: 'faq',
    titles: {'zh-Hans': '常见问题', en: 'FAQ'},
    files: ['docs/常见问题-FAQ.md'],
  },
];

const SUBDIR_EN_LABELS = {
  数据库ORM: 'Database ORM',
  数据校验: 'Data Validation',
  日志组件: 'Logging',
  类型转换: 'Type Conversion',
  配置管理: 'Configuration',
  错误处理: 'Error Handling',
  模板引擎: 'Template Engine',
  缓存管理: 'Caching',
  命令管理: 'Command Line',
  资源管理: 'Resource Management',
  I18N国际化: 'I18N',
  数据结构: 'Data Structures',
  系统相关: 'OS & System',
  编码解码: 'Encoding & Decoding',
  文本处理: 'Text Processing',
  网络组件: 'Networking',
  'NoSQL Redis': 'NoSQL Redis',
  加密解密: 'Cryptography',
  实用工具: 'Utilities',
  单元测试: 'Unit Testing',
  功能调试: 'Debugging',
  错误管理: 'Error Management',
  数据管理: 'Data Management',
  I18N组件: 'I18N Component',
  高级特性: 'Advanced Features',
  路由管理: 'Routing',
  请求输入: 'Request Input',
  HTTPClient: 'HTTPClient',
  接口文档: 'API Documentation',
  Session: 'Session',
  数据返回: 'Response Output',
  分页管理: 'Pagination',
  服务配置: 'Server Configuration',
};

/**
 * Top-level / grouped directories that do not have a same-name landing doc.
 * Explicit stable slugs ensure every single public doc resolves to a column
 * and gets a clean lightweight `<slug>.llms.txt` index in both locales.
 */
const EXTRA_COLUMN_LLMS_DEFS = [
  {
    dirRel: 'docs',
    slug: '/docs',
    titles: {'zh-Hans': '开发手册', en: 'Documentation'},
    shortLabels: {'zh-Hans': '开发手册', en: 'Documentation'},
    descriptions: {
      'zh-Hans':
        'GoFrame 核心开发手册，涵盖核心组件、WEB 服务开发、微服务开发、服务可观测性、组件列表、框架设计、CLI 开发工具、项目部署与 FAQ',
      en: 'GoFrame developer handbook covering core components, Web server, microservices, observability, utility libraries, framework design, CLI tools, deployment, and FAQ',
    },
    sortPos: 1,
  },
  {
    dirRel: 'quick',
    slug: '/quick-start',
    titles: {'zh-Hans': '快速开始与脚手架', en: 'Getting Started & Scaffold'},
    shortLabels: {'zh-Hans': '快速开始与脚手架', en: 'Getting Started'},
    descriptions: {
      'zh-Hans':
        '涵盖框架简介、安装运行、Hello World 快速体验与官方工程脚手架目录结构规范',
      en: 'Framework preface, installation, Hello World quickstart, and official project scaffolding conventions',
    },
    sortPos: 0,
  },
  {
    dirRel: 'examples',
    slug: '/examples',
    titles: {'zh-Hans': '功能示例', en: 'Examples'},
    shortLabels: {'zh-Hans': '功能示例', en: 'Examples'},
    descriptions: {
      'zh-Hans':
        '涵盖 HTTP Server、gRPC、数据库 ORM、Redis、配置中心、服务注册发现、负载均衡、可观测性与工程最佳实践示例',
      en: 'Official runnable examples for HTTP Server, gRPC, ORM, Redis, config centers, registries, load balancers, observability, and best practices',
    },
    sortPos: 2,
  },
  {
    dirRel: 'course',
    slug: '/course',
    titles: {'zh-Hans': '社区教程', en: 'Community Tutorials'},
    shortLabels: {'zh-Hans': '社区教程', en: 'Tutorials'},
    descriptions: {
      'zh-Hans': '整合 GoFrame 视频入门教程、星辰英语本与比邻英语本微服务实战教程',
      en: 'Curated GoFrame video tutorials, StarBook starter project, and ProximaBook microservices tutorial',
    },
    sortPos: 3,
  },
  {
    dirRel: 'release',
    slug: '/release',
    titles: {'zh-Hans': '版本发布记录', en: 'Release Notes'},
    shortLabels: {'zh-Hans': '版本发布记录', en: 'Release Notes'},
    descriptions: {
      'zh-Hans': '涵盖 GoFrame 各主/次版本发布说明、兼容性保证、升级指南与 Go 语言版本记录',
      en: 'GoFrame version release notes, compatibility guarantees, upgrade guides, and Go release records',
    },
    sortPos: 4,
  },
  {
    dirRel: 'release/v2.10.x',
    slug: '/release/v2.10.x',
    titles: {'zh-Hans': 'v2.10.x 发布记录', en: 'v2.10.x Release Notes'},
    shortLabels: {'zh-Hans': 'v2.10.x', en: 'v2.10.x'},
    descriptions: {
      'zh-Hans': 'GoFrame v2.10.x 系列版本更新日志与新特性说明',
      en: 'Release notes and changelogs for the GoFrame v2.10.x series',
    },
    sortPos: -2.5,
  },
  {
    dirRel: 'community',
    slug: '/community',
    titles: {'zh-Hans': '社区交流', en: 'Community'},
    shortLabels: {'zh-Hans': '社区交流', en: 'Community'},
    descriptions: {
      'zh-Hans': '涵盖 GoFrame 社区交流群、社区实践投稿文章与开源赞助支持方式',
      en: 'GoFrame community channels, contributed engineering articles, and ways to support the project',
    },
    sortPos: 5,
  },
];

function cleanColumnLabel(raw) {
  return String(raw || '')
    .replace(/[(（]\s*🔥[^)）]*🔥\s*[)）]/g, '')
    .replace(/[🔥🌟]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function toPosix(filePath) {
  return filePath.split(path.sep).join('/').normalize('NFC');
}

function normalizePermalink(permalink) {
  if (!permalink) {
    return '/';
  }
  const clean = permalink.trim();
  return clean.length > 1 && clean.endsWith('/') ? clean.slice(0, -1) : clean;
}

function stripLocalePrefix(permalink, localePrefix) {
  const norm = normalizePermalink(permalink);
  if (!localePrefix) {
    return norm;
  }
  if (norm === localePrefix) {
    return '/';
  }
  if (norm.startsWith(`${localePrefix}/`)) {
    return norm.slice(localePrefix.length);
  }
  return norm;
}

function extractRelDocPath(relSource) {
  return relSource.replace(
    /^(?:i18n\/[^/]+\/docusaurus-plugin-content-docs\/current|docs)\//,
    '',
  );
}

function parseLeadingNumber(segment) {
  const m = /^(\d+)/.exec(segment);
  return m ? Number(m[1]) : Number.POSITIVE_INFINITY;
}

function compareSegments(a, b, localeId) {
  if (a === b) {
    return 0;
  }
  const aNum = parseLeadingNumber(a);
  const bNum = parseLeadingNumber(b);
  if (aNum !== bNum) {
    return aNum - bNum;
  }
  return a.localeCompare(b, localeId);
}

function compareDocsOrder(a, b, localeId) {
  const aDir = path.posix.dirname(a.relDocPath);
  const bDir = path.posix.dirname(b.relDocPath);
  if (aDir === bDir) {
    const aPos = Number.isFinite(a.sidebarPosition)
      ? a.sidebarPosition
      : Number.POSITIVE_INFINITY;
    const bPos = Number.isFinite(b.sidebarPosition)
      ? b.sidebarPosition
      : Number.POSITIVE_INFINITY;
    if (aPos !== bPos) {
      return aPos - bPos;
    }
    return compareSegments(
      path.posix.basename(a.relDocPath),
      path.posix.basename(b.relDocPath),
      localeId,
    );
  }
  const aParts = a.relDocPath.split('/');
  const bParts = b.relDocPath.split('/');
  const len = Math.min(aParts.length, bParts.length);
  for (let i = 0; i < len; i += 1) {
    if (aParts[i] === bParts[i]) {
      continue;
    }
    return compareSegments(aParts[i], bParts[i], localeId);
  }
  return aParts.length - bParts.length;
}

function stripFrontMatter(raw) {
  const normalized = raw.replace(/^\uFEFF/, '');
  if (!normalized.startsWith('---')) {
    return normalized;
  }
  const end = normalized.indexOf('\n---', 3);
  if (end === -1) {
    return normalized;
  }
  return normalized.slice(end + 4).replace(/^\r?\n/, '');
}

function normalizeKeywords(raw) {
  if (!raw) {
    return [];
  }
  if (Array.isArray(raw)) {
    return raw.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof raw === 'string') {
    return raw
      .split(/[,，]/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

function oneLine(text, max = 120) {
  const clean = String(text || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (clean.length <= max) {
    return clean;
  }
  const slice = clean.slice(0, max - 1);
  // Only backtrack to a space if we cut in the middle of an ASCII word.
  const trimmed =
    /[A-Za-z0-9]$/.test(slice) && /[A-Za-z0-9]/.test(clean[max - 1] || '')
      ? slice.replace(/\s+[A-Za-z0-9_./-]+$/, '')
      : slice;
  return `${(trimmed || slice).trimEnd()}…`;
}

function escapeLinkText(text) {
  return String(text || '').replace(/[\[\]]/g, '');
}

function estimateTokens(text) {
  let cjk = 0;
  let other = 0;
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (
      (code >= 0x4e00 && code <= 0x9fff) ||
      (code >= 0x3000 && code <= 0x303f) ||
      (code >= 0xff00 && code <= 0xffef)
    ) {
      cjk += 1;
    } else if (!/\s/.test(text[i])) {
      other += 1;
    }
  }
  return Math.max(1, Math.round(cjk * 0.65 + other * 0.28));
}

function decodeHtmlEntities(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function yamlScalar(value) {
  const str = String(value ?? '')
    .replace(/\r?\n/g, ' ')
    .trim();
  return JSON.stringify(str);
}

function formatDateRfc3339(day) {
  if (!day) {
    return new Date().toISOString();
  }
  return `${day}T00:00:00+08:00`;
}

function encodeUrlPath(rawPath) {
  return rawPath
    .split('/')
    .map((segment) => {
      if (!segment) {
        return '';
      }
      try {
        return encodeURIComponent(decodeURIComponent(segment));
      } catch {
        return encodeURIComponent(segment);
      }
    })
    .join('/');
}

function extractAttr(tag, attrName) {
  const re = new RegExp(
    `\\b${attrName}=(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`,
    'i',
  );
  const m = re.exec(tag);
  if (!m) {
    return undefined;
  }
  return decodeHtmlEntities(m[1] ?? m[2] ?? m[3] ?? '');
}

function extractMarkdownHtmlSlice(html) {
  const start = html.indexOf('theme-doc-markdown markdown');
  if (start === -1) {
    return '';
  }
  let end = html.indexOf('<footer', start);
  if (end === -1) {
    end = html.indexOf('</article>', start);
  }
  if (end === -1) {
    end = html.length;
  }
  return html.slice(start, end);
}

function extractHtmlRelativeImages(markdownHtml, localePrefix) {
  const relImages = [];
  const assetPrefix = `${localePrefix}/assets/images/`;
  for (const m of markdownHtml.matchAll(/<img\b[^>]*>/gi)) {
    const src = extractAttr(m[0], 'src');
    if (!src) {
      continue;
    }
    if (
      src.startsWith(assetPrefix) ||
      src.startsWith('/assets/images/') ||
      src.startsWith('data:image/')
    ) {
      relImages.push(src);
    }
  }
  return relImages;
}

function extractHtmlHeadings(markdownHtml) {
  const headings = [];
  const re = /<h([23])\b([^>]*)>([\s\S]*?)<\/h\1>/gi;
  for (const m of markdownHtml.matchAll(re)) {
    const level = Number(m[1]);
    const attrs = m[2];
    const rawId = extractAttr(attrs, 'id');
    const id = rawId ? rawId.replace(/\uFFFD/g, '') : undefined;
    if (!id) {
      continue;
    }
    const inner = m[3]
      .replace(
        /<a\b[^>]*class=(?:"[^"]*hash-link[^"]*"|hash-link)[^>]*>[\s\S]*?<\/a>/gi,
        '',
      )
      .replace(/<[^>]+>/g, '')
      .replace(/[\u200b\uFFFD]/g, '');
    const text = decodeHtmlEntities(inner).replace(/\s+/g, ' ').trim();
    if (!text) {
      continue;
    }
    headings.push({level, id, text});
  }
  return headings;
}

function extractMarkdownHeadingsFallback(body) {
  const headings = [];
  let fence = null;
  for (const line of body.split(/\r?\n/)) {
    const fenceMatch = /^\s*(`{3,}|~{3,})/.exec(line);
    if (fenceMatch) {
      const marker = fenceMatch[1][0];
      const len = fenceMatch[1].length;
      if (!fence) {
        fence = {marker, len};
      } else if (fence.marker === marker && len >= fence.len) {
        fence = null;
      }
      continue;
    }
    if (fence) {
      continue;
    }
    const hm = /^(#{2,3})\s+(.+?)\s*#*$/.exec(line);
    if (!hm) {
      continue;
    }
    const text = hm[2].replace(/`([^`]+)`/g, '$1').trim();
    const id = text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s-]/gu, '')
      .replace(/\s+/g, '-');
    headings.push({level: hm[1].length, id, text});
  }
  return headings;
}

function detectMermaid(body) {
  let fence = null;
  for (const line of body.split(/\r?\n/)) {
    const fenceMatch = /^\s*(`{3,}|~{3,})(.*)$/.exec(line);
    if (fenceMatch) {
      const marker = fenceMatch[1][0];
      const len = fenceMatch[1].length;
      if (!fence) {
        fence = {marker, len};
        if (/^\s*mermaid\b/i.test(fenceMatch[2])) {
          return true;
        }
      } else if (fence.marker === marker && len >= fence.len) {
        fence = null;
      }
    }
  }
  return false;
}

function bodyStartsWithH1(body) {
  let fence = null;
  for (const line of body.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) {
      continue;
    }
    const fenceMatch = /^\s*(`{3,}|~{3,})/.exec(line);
    if (fenceMatch) {
      const marker = fenceMatch[1][0];
      const len = fenceMatch[1].length;
      if (!fence) {
        fence = {marker, len};
      } else if (fence.marker === marker && len >= fence.len) {
        fence = null;
      }
      continue;
    }
    if (fence) {
      continue;
    }
    if (/^#\s+/.test(trimmed)) {
      return true;
    }
    return false;
  }
  return false;
}

/**
 * Strip HTML comments (<!-- ... -->) strictly outside fenced code blocks,
 * properly handling comments that themselves contain fenced code examples.
 */
function stripHtmlCommentsOutsideFences(rawBody) {
  const out = [];
  let fence = null;
  let inComment = false;

  for (const line of rawBody.split(/\r?\n/)) {
    if (inComment) {
      const endIdx = line.indexOf('-->');
      if (endIdx !== -1) {
        inComment = false;
        const after = line.slice(endIdx + 3);
        if (after.trim()) {
          out.push(after);
        }
      }
      continue;
    }

    const fenceMatch = /^\s*(`{3,}|~{3,})/.exec(line);
    if (fenceMatch) {
      const marker = fenceMatch[1][0];
      const len = fenceMatch[1].length;
      if (!fence) {
        fence = {marker, len};
      } else if (fence.marker === marker && len >= fence.len) {
        fence = null;
      }
      out.push(line);
      continue;
    }

    if (fence) {
      out.push(line);
      continue;
    }

    // Remove single-line HTML comments first
    let cleaned = line.replace(/<!--[\s\S]*?-->/g, '');
    const openIdx = cleaned.indexOf('<!--');
    if (openIdx !== -1) {
      const before = cleaned.slice(0, openIdx);
      if (before.trim()) {
        out.push(before);
      }
      inComment = true;
      continue;
    }
    out.push(cleaned);
  }

  return out.join('\n');
}

function buildAssetImageIndex(outDir, localePrefix) {
  const imgDir = path.join(outDir, 'assets', 'images');
  const byHash = new Map();
  const byStem = new Map();
  if (!fs.existsSync(imgDir)) {
    return {byHash, byStem};
  }
  for (const fileName of fs.readdirSync(imgDir)) {
    const ext = path.extname(fileName);
    const base = path.basename(fileName, ext);
    const relUrl = `${localePrefix}/assets/images/${fileName}`;
    const hashMatch = /^(.*)-([0-9a-f]{8,32})$/i.exec(base);
    if (hashMatch) {
      byHash.set(`${hashMatch[2].toLowerCase()}${ext.toLowerCase()}`, relUrl);
    }
    const stem = (hashMatch ? hashMatch[1] : base).toLowerCase();
    if (!byStem.has(stem)) {
      byStem.set(stem, []);
    }
    byStem.get(stem).push(relUrl);
  }
  return {byHash, byStem};
}

function canonicalizeAssetImageSrc(
  rawSrc,
  assetImageIndex,
  outDir,
  localePrefix,
) {
  const cleaned = rawSrc.replace(/\uFFFD/g, '');
  let decoded = cleaned;
  try {
    decoded = decodeURIComponent(cleaned);
  } catch {
    // keep cleaned
  }
  const strippedLocale =
    localePrefix && decoded.startsWith(`${localePrefix}/`)
      ? decoded.slice(localePrefix.length)
      : decoded;
  const relFile = strippedLocale.replace(/^\/+/, '');
  if (fs.existsSync(path.join(outDir, relFile))) {
    return `${localePrefix}/${relFile}`;
  }
  const ext = path.extname(decoded).toLowerCase();
  const base = path.basename(decoded, path.extname(decoded));
  const hashMatch = /-([0-9a-f]{8,32})$/i.exec(base);
  if (hashMatch) {
    const exact = assetImageIndex.byHash.get(
      `${hashMatch[1].toLowerCase()}${ext}`,
    );
    if (exact) {
      return exact;
    }
  }
  return cleaned;
}

function emitInlinedImageToBuild(doc, decodedRelPath, outDir, siteDir, localePrefix) {
  const candidatePaths = [
    path.resolve(path.dirname(doc.absSource), decodedRelPath),
    // In `en` locale, shared images sometimes reside alongside the zh-Hans doc
    path.resolve(
      siteDir,
      'docs',
      path.posix.dirname(doc.relDocPath),
      decodedRelPath,
    ),
  ];
  const absImg = candidatePaths.find(
    (p) => fs.existsSync(p) && fs.statSync(p).isFile(),
  );
  if (!absImg) {
    return null;
  }
  const buf = fs.readFileSync(absImg);
  const hash = crypto.createHash('md5').update(buf).digest('hex').slice(0, 16);
  const ext = path.extname(absImg) || '.png';
  const rawStem = path.basename(absImg, ext);
  const safeStem =
    rawStem
      .replace(/[^a-zA-Z0-9_-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '') || 'image';
  const fileName = `${safeStem}-${hash}${ext}`;
  const outPath = path.join(outDir, 'assets', 'images', fileName);
  if (!fs.existsSync(outPath)) {
    fs.mkdirSync(path.dirname(outPath), {recursive: true});
    fs.writeFileSync(outPath, buf);
  }
  return `${localePrefix}/assets/images/${fileName}`;
}

function expandDocCardList(doc, allDocs, localeCfg) {
  const dir = path.posix.dirname(doc.relDocPath);
  const prefix = dir === '.' ? '' : `${dir}/`;
  const descendants = allDocs.filter(
    (other) =>
      other.relDocPath !== doc.relDocPath &&
      (prefix ? other.relDocPath.startsWith(prefix) : true),
  );
  if (descendants.length === 0) {
    return '';
  }

  const directFiles = [];
  const subDirs = new Map();

  for (const item of descendants) {
    const rest = prefix ? item.relDocPath.slice(prefix.length) : item.relDocPath;
    const slashIdx = rest.indexOf('/');
    if (slashIdx === -1) {
      directFiles.push(item);
    } else {
      const subDirName = rest.slice(0, slashIdx);
      if (!subDirs.has(subDirName)) {
        subDirs.set(subDirName, []);
      }
      subDirs.get(subDirName).push(item);
    }
  }

  const entries = [];
  for (const fileDoc of directFiles) {
    entries.push({
      sortPos: Number.isFinite(fileDoc.sidebarPosition)
        ? fileDoc.sidebarPosition
        : Number.POSITIVE_INFINITY,
      sortKey: path.posix.basename(fileDoc.relDocPath),
      type: 'doc',
      doc: fileDoc,
    });
  }
  for (const [subDirName, items] of subDirs.entries()) {
    const sortedItems = [...items].sort((a, b) =>
      compareDocsOrder(a, b, localeCfg.id),
    );
    const subPrefix = `${prefix}${subDirName}`;
    const hub = sortedItems.find(
      (item) =>
        path.posix.dirname(item.relDocPath) === subPrefix &&
        path.posix.basename(item.relDocPath, path.extname(item.relDocPath)) ===
          subDirName,
    );
    const minPos = hub && Number.isFinite(hub.sidebarPosition)
      ? hub.sidebarPosition
      : Math.min(
          ...sortedItems.map((i) =>
            Number.isFinite(i.sidebarPosition)
              ? i.sidebarPosition
              : Number.POSITIVE_INFINITY,
          ),
        );
    entries.push({
      sortPos: minPos,
      sortKey: subDirName,
      type: 'dir',
      name:
        hub?.title ||
        (localeCfg.id === 'en' ? SUBDIR_EN_LABELS[subDirName] || subDirName : subDirName),
      hub,
      items: sortedItems,
    });
  }

  entries.sort((a, b) => {
    if (a.sortPos !== b.sortPos) {
      return a.sortPos - b.sortPos;
    }
    return compareSegments(a.sortKey, b.sortKey, localeCfg.id);
  });

  const lines = [`## ${localeCfg.copy.dirNavHeading}`, ''];
  const sep = localeCfg.id === 'en' ? ': ' : '：';

  for (const entry of entries) {
    if (entry.type === 'doc') {
      const desc = entry.doc.description
        ? `${sep}${oneLine(entry.doc.description, 120)}`
        : '';
      lines.push(
        `- [${escapeLinkText(entry.doc.title)}](${entry.doc.markdownUrl})${desc}`,
      );
      continue;
    }

    const leafCount = entry.items.filter((x) => !x.isCategoryIndex).length;
    if (entry.hub) {
      const desc = entry.hub.description
        ? `${sep}${oneLine(entry.hub.description, 120)}`
        : '';
      lines.push(
        `- **[${escapeLinkText(entry.name)}](${entry.hub.markdownUrl})** (${localeCfg.copy.docsCount(leafCount)})${desc}`,
      );
    } else {
      lines.push(`### ${entry.name}`, '');
      for (const child of entry.items.filter((x) => !x.isCategoryIndex)) {
        const desc = child.description
          ? `${sep}${oneLine(child.description, 120)}`
          : '';
        lines.push(
          `- [${escapeLinkText(child.title)}](${child.markdownUrl})${desc}`,
        );
      }
      lines.push('');
    }
  }

  return lines.join('\n').trim();
}

function stripNowrapWrappersInLine(line) {
  let cur = line;
  let prev;
  // Inline code spans match first and are kept verbatim so docs mentioning
  // `<NW>` or `<span style={{whiteSpace: 'nowrap'}}>` inside backticks stay intact.
  const tokenRe =
    /(`+)(?!`)[^\n]*?\1|<NW(\s+[^>]*)?>((?:(?!<\/?NW\b)[\s\S])*?)<\/NW>|<span\s+(?:style=\{\{\s*whiteSpace:\s*['"]nowrap['"]\s*\}\}|className=["'][^"']*\bmd-nowrap\b[^"']*["'])\s*>((?:(?!<\/?span\b)[\s\S])*?)<\/span>/g;
  const singleStrongRe = /^\s*<strong>((?:(?!<\/?strong\b)[\s\S])*)<\/strong>\s*$/i;

  do {
    prev = cur;
    cur = cur.replace(
      tokenRe,
      (match, codeTicks, nwAttrs, nwInner, spanInner) => {
        if (codeTicks) {
          return match;
        }
        if (nwInner !== undefined) {
          const isBold = /\b(?:b|bold)(?:\s*=\s*\{\s*true\s*\})?(?=[\s/>]|$)/.test(
            nwAttrs || '',
          );
          return isBold ? `**${nwInner}**` : nwInner;
        }
        const strongMatch = singleStrongRe.exec(spanInner);
        return strongMatch ? `**${strongMatch[1]}**` : spanInner;
      },
    );
  } while (cur !== prev);

  return cur;
}

function cleanMarkdownBody({
  doc,
  rawBody,
  allDocs,
  absPathToDoc,
  relDocPathToDoc,
  htmlRelativeImages,
  assetImageIndex,
  outDir,
  siteDir,
  localeCfg,
}) {
  const withoutComments = stripHtmlCommentsOutsideFences(rawBody);
  const lines = withoutComments.split(/\r?\n/);
  const outputLines = [];
  let fence = null;
  let assetImgCursor = 0;

  const resolveImageUrl = (rawTarget) => {
    const unwrapped = rawTarget.trim().replace(/^<|>$/g, '').trim();
    if (/^https?:\/\//i.test(unwrapped)) {
      return unwrapped;
    }
    if (unwrapped.startsWith('pathname://')) {
      const stripped = unwrapped.slice('pathname://'.length);
      return `${SITE_URL}${encodeUrlPath(stripped.startsWith('/') ? stripped : `/${stripped}`)}`;
    }
    if (unwrapped.startsWith('/')) {
      return `${SITE_URL}${encodeUrlPath(unwrapped)}`;
    }
    let decoded = unwrapped;
    try {
      decoded = decodeURIComponent(unwrapped);
    } catch {
      // keep raw
    }

    if (assetImgCursor < htmlRelativeImages.length) {
      const resolvedSrc = htmlRelativeImages[assetImgCursor];
      assetImgCursor += 1;
      if (
        resolvedSrc.startsWith('/assets/images/') ||
        (localeCfg.prefix &&
          resolvedSrc.startsWith(`${localeCfg.prefix}/assets/images/`))
      ) {
        const canonical = canonicalizeAssetImageSrc(
          resolvedSrc,
          assetImageIndex,
          outDir,
          localeCfg.prefix,
        );
        return `${SITE_URL}${encodeUrlPath(canonical)}`;
      }
      if (resolvedSrc.startsWith('data:image/')) {
        const emitted = emitInlinedImageToBuild(
          doc,
          decoded,
          outDir,
          siteDir,
          localeCfg.prefix,
        );
        if (emitted) {
          return `${SITE_URL}${encodeUrlPath(emitted)}`;
        }
      }
    }

    const emittedDirect = emitInlinedImageToBuild(
      doc,
      decoded,
      outDir,
      siteDir,
      localeCfg.prefix,
    );
    if (emittedDirect) {
      return `${SITE_URL}${encodeUrlPath(emittedDirect)}`;
    }
    const baseNoExt = path
      .basename(decoded, path.extname(decoded))
      .toLowerCase();
    const candidates = assetImageIndex.byStem.get(baseNoExt);
    if (candidates && candidates.length > 0) {
      return `${SITE_URL}${encodeUrlPath(candidates[0])}`;
    }
    return unwrapped;
  };

  const resolveLinkUrl = (rawTarget) => {
    const trimmed = rawTarget.trim();
    const unwrapped = trimmed.replace(/^<|>$/g, '').trim();
    if (
      !unwrapped ||
      unwrapped.startsWith('#') ||
      /^(https?:|mailto:|tel:)/i.test(unwrapped)
    ) {
      return rawTarget;
    }
    if (unwrapped.startsWith('/')) {
      if (
        unwrapped.startsWith('/attachments/') ||
        unwrapped.startsWith('/img/') ||
        unwrapped.startsWith('/markdown/') ||
        (localeCfg.prefix && unwrapped.startsWith(`${localeCfg.prefix}/`))
      ) {
        return `${SITE_URL}${unwrapped}`;
      }
      return `${localeCfg.origin}${unwrapped}`;
    }

    const hashIdx = unwrapped.indexOf('#');
    const pathPart = hashIdx >= 0 ? unwrapped.slice(0, hashIdx) : unwrapped;
    const hashPart = hashIdx >= 0 ? unwrapped.slice(hashIdx) : '';
    if (/\.mdx?$/i.test(pathPart)) {
      let decodedPath = pathPart;
      try {
        decodedPath = decodeURIComponent(pathPart);
      } catch {
        // keep raw
      }
      const absTarget = toPosix(
        path.resolve(path.dirname(doc.absSource), decodedPath),
      );
      const targetDoc =
        absPathToDoc.get(absTarget) ||
        relDocPathToDoc.get(
          path.posix.normalize(
            path.posix.join(path.posix.dirname(doc.relDocPath), decodedPath),
          ),
        );
      if (targetDoc) {
        return `${targetDoc.url}${hashPart}`;
      }
    }
    return rawTarget;
  };

  for (const line of lines) {
    const fenceMatch = /^\s*(`{3,}|~{3,})/.exec(line);
    if (fenceMatch) {
      const marker = fenceMatch[1][0];
      const len = fenceMatch[1].length;
      if (!fence) {
        fence = {marker, len};
      } else if (fence.marker === marker && len >= fence.len) {
        fence = null;
      }
      outputLines.push(line);
      continue;
    }

    if (fence) {
      outputLines.push(line);
      continue;
    }

    // Strip top-level MDX imports outside code fences
    if (
      /^\s*import\s+.+\s+from\s+['"](?:@theme\/|@site\/|@docusaurus\/)[^'"]+['"];?\s*$/.test(
        line,
      )
    ) {
      continue;
    }

    // Expand <DocCardList />
    if (
      /^\s*<DocCardList(?:\s[^<>]*)?(?:\s*\/>|>\s*<\/DocCardList>)\s*$/.test(
        line,
      )
    ) {
      const expanded = expandDocCardList(doc, allDocs, localeCfg);
      if (expanded) {
        outputLines.push(expanded);
      }
      continue;
    }

    // Convert <Tabs> / <TabItem> wrappers cleanly to Markdown labels
    if (/^\s*<\/?Tabs\b[^>]*>\s*$/.test(line) || /^\s*<\/TabItem>\s*$/.test(line)) {
      continue;
    }
    const tabItemMatch = /^\s*<TabItem\b([^>]*)>\s*$/.exec(line);
    if (tabItemMatch) {
      const label =
        extractAttr(tabItemMatch[1], 'label') ||
        extractAttr(tabItemMatch[1], 'value') ||
        '';
      if (label) {
        outputLines.push('', `**${label}**`, '');
      }
      continue;
    }

    // Unwrap MDX nowrap tags (`<NW>`, `<NW b>`, `<span style={{whiteSpace: 'nowrap'}}>`)
    // outside inline code spans so standalone Markdown stays clean for LLMs.
    let transformed = stripNowrapWrappersInLine(line);

    // Convert standalone/inline HTML <img ...> tags to standard Markdown images
    transformed = transformed.replace(/<img\b[^>]*\/?>/gi, (imgTag) => {
      const src = extractAttr(imgTag, 'src');
      if (!src) {
        return '';
      }
      const alt = extractAttr(imgTag, 'alt') || '';
      const resolved = resolveImageUrl(src);
      return `![${alt}](${resolved})`;
    });

    // Rewrite Markdown images (outside code fences)
    transformed = transformed.replace(
      /!\[([^\]]*)\]\((<[^>]+>|[^)\s]+)(\s+"[^"]*")?\)/g,
      (_match, alt, target, titlePart) => {
        const resolved = resolveImageUrl(target);
        return `![${alt}](${resolved}${titlePart || ''})`;
      },
    );

    // Rewrite internal Markdown links (outside code fences, skipping images)
    transformed = transformed.replace(
      /(?<!!)\[([^\]]+)\]\((<[^>]+>|[^)\s]+)(\s+"[^"]*")?\)/g,
      (_match, text, target, titlePart) => {
        const resolved = resolveLinkUrl(target);
        return `[${text}](${resolved}${titlePart || ''})`;
      },
    );

    outputLines.push(transformed);
  }

  return outputLines
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function buildStandaloneMarkdown(doc, cleanBody) {
  const fmLines = [
    '---',
    `title: ${yamlScalar(doc.title)}`,
    `url: ${yamlScalar(doc.url)}`,
    `markdown_url: ${yamlScalar(doc.markdownUrl)}`,
    `locale: ${yamlScalar(doc.locale)}`,
    `version: ${yamlScalar(doc.version)}`,
    `section: ${yamlScalar(doc.section)}`,
    `category: ${yamlScalar(doc.categoryPath.join(' / '))}`,
  ];
  if (doc.publishedAt) {
    fmLines.push(`published: ${yamlScalar(doc.publishedAt)}`);
  }
  if (doc.updatedAt) {
    fmLines.push(`updated: ${yamlScalar(doc.updatedAt)}`);
  }
  if (doc.description) {
    fmLines.push(`description: ${yamlScalar(doc.description)}`);
  }
  if (doc.keywords.length > 0) {
    fmLines.push(
      `keywords: [${doc.keywords.map((kw) => yamlScalar(kw)).join(', ')}]`,
    );
  }
  fmLines.push('---');

  const bodyParts = [fmLines.join('\n'), ''];
  if (!bodyStartsWithH1(cleanBody)) {
    bodyParts.push(`# ${doc.title}`, '');
  }
  bodyParts.push(cleanBody, '');
  return bodyParts.join('\n');
}

function matchesSection(doc, section) {
  if ((section.files || []).includes(doc.relDocPath)) {
    return true;
  }
  for (const dir of section.dirs || []) {
    if (doc.relDocPath === `${dir}.md` || doc.relDocPath.startsWith(`${dir}/`)) {
      return true;
    }
  }
  return false;
}

function compareColumnsOrder(a, b, localeId) {
  const aPos = Number.isFinite(a.sortPos)
    ? a.sortPos
    : Number.POSITIVE_INFINITY;
  const bPos = Number.isFinite(b.sortPos)
    ? b.sortPos
    : Number.POSITIVE_INFINITY;
  if (aPos !== bPos) {
    return aPos - bPos;
  }
  const aParts = a.dirRel.split('/');
  const bParts = b.dirRel.split('/');
  const len = Math.min(aParts.length, bParts.length);
  for (let i = 0; i < len; i += 1) {
    if (aParts[i] === bParts[i]) {
      continue;
    }
    return compareSegments(aParts[i], bParts[i], localeId);
  }
  return aParts.length - bParts.length;
}

function isColumnLandingCandidate(doc) {
  if (!doc || !doc.relDocPath) {
    return false;
  }
  const dirRel = path.posix.dirname(doc.relDocPath);
  if (!dirRel || dirRel === '.') {
    return false;
  }
  if (doc.isCategoryIndex) {
    return true;
  }
  if (/<DocCardList\b/.test(doc.rawBody || '')) {
    return true;
  }
  const dirBase = path.posix.basename(dirRel);
  const fileStem = path.posix.basename(
    doc.relDocPath,
    path.posix.extname(doc.relDocPath),
  );
  if (fileStem === dirBase || fileStem === 'index' || fileStem === 'README') {
    return true;
  }
  if (dirRel === 'course' && doc.slug === '/course') {
    return true;
  }
  return false;
}

function collectColumnGeoEntries(docsList, localeCfg) {
  const byDir = new Map();
  const bySlug = new Map();

  // 1. Auto-discover all directories that own a landing doc AND have child docs
  for (const doc of docsList) {
    if (!isColumnLandingCandidate(doc)) {
      continue;
    }
    const dirRel = path.posix.dirname(doc.relDocPath);
    if (!dirRel || dirRel === '.' || byDir.has(dirRel)) {
      continue;
    }
    const prefix = `${dirRel}/`;
    const hasChildArticles = docsList.some(
      (other) =>
        other.relDocPath !== doc.relDocPath &&
        other.relDocPath.startsWith(prefix) &&
        !other.isCategoryIndex,
    );
    if (!hasChildArticles) {
      continue;
    }
    const slug = normalizePermalink(doc.slug);
    if (bySlug.has(slug)) {
      continue;
    }
    const cleanTitle = cleanColumnLabel(doc.title) || doc.title;
    const llmsPath = `${localeCfg.prefix}${slug}.llms.txt`;
    const col = {
      id: slug,
      slug,
      dirRel,
      title: cleanTitle,
      rawTitle: doc.title,
      shortLabel: cleanTitle,
      description: doc.description || '',
      llmsPath,
      llmsUrl: `${SITE_URL}${llmsPath}`,
      landingPermalink: doc.permalink,
      landingUrl: doc.url,
      landingDoc: doc,
      hasOwnPage: true,
      isPureCategoryIndex: doc.isCategoryIndex,
      sortPos: Number.isFinite(doc.sidebarPosition)
        ? doc.sidebarPosition
        : Number.POSITIVE_INFINITY,
    };
    byDir.set(dirRel, col);
    bySlug.set(slug, col);
  }

  // 2. Merge explicit top-level / grouped directories without a landing page
  for (const def of EXTRA_COLUMN_LLMS_DEFS) {
    const dirRel = toPosix(def.dirRel);
    if (byDir.has(dirRel)) {
      continue;
    }
    const slug = normalizePermalink(def.slug);
    if (bySlug.has(slug)) {
      continue;
    }
    const prefix = `${dirRel}/`;
    const hasChildArticles = docsList.some(
      (d) => d.relDocPath.startsWith(prefix) && !d.isCategoryIndex,
    );
    if (!hasChildArticles) {
      continue;
    }
    const title = def.titles[localeCfg.id] || def.titles['zh-Hans'];
    const shortLabel =
      def.shortLabels?.[localeCfg.id] || title;
    const description =
      def.descriptions?.[localeCfg.id] || def.descriptions?.['zh-Hans'] || '';
    const llmsPath = `${localeCfg.prefix}${slug}.llms.txt`;
    const col = {
      id: slug,
      slug,
      dirRel,
      title,
      rawTitle: title,
      shortLabel,
      description,
      llmsPath,
      llmsUrl: `${SITE_URL}${llmsPath}`,
      landingPermalink: null,
      landingUrl: null,
      landingDoc: null,
      hasOwnPage: false,
      isPureCategoryIndex: false,
      sortPos: Number.isFinite(def.sortPos)
        ? def.sortPos
        : Number.POSITIVE_INFINITY,
    };
    byDir.set(dirRel, col);
    bySlug.set(slug, col);
  }

  const columns = [...byDir.values()].sort((a, b) =>
    compareColumnsOrder(a, b, localeCfg.id),
  );
  const colById = new Map(columns.map((c) => [c.id, c]));

  // 3. Link parent/child hierarchy & attach substantive descendant articles
  for (const col of columns) {
    col.childIds = [];
    let cur = path.posix.dirname(col.dirRel);
    let parentId = null;
    while (cur && cur !== '.') {
      const parentCol = byDir.get(cur);
      if (parentCol) {
        parentId = parentCol.id;
        break;
      }
      const next = path.posix.dirname(cur);
      if (next === cur) {
        break;
      }
      cur = next;
    }
    col.parentId = parentId;

    const prefix = `${col.dirRel}/`;
    col.articles = docsList.filter(
      (d) =>
        d.relDocPath.startsWith(prefix) &&
        !d.isCategoryIndex &&
        d.permalink !== col.landingPermalink,
    );
    col.docCount = col.articles.length;

    let latestUpdated = null;
    for (const art of col.articles) {
      const d = art.updatedAt || art.publishedAt;
      if (d && (!latestUpdated || d > latestUpdated)) {
        latestUpdated = d;
      }
    }
    if (!latestUpdated && col.landingDoc) {
      latestUpdated =
        col.landingDoc.updatedAt || col.landingDoc.publishedAt || null;
    }
    col.latestUpdated = latestUpdated;
    col.firstDocPermalink =
      col.articles[0]?.permalink || col.landingPermalink || null;
  }

  for (const col of columns) {
    if (col.parentId && colById.has(col.parentId)) {
      colById.get(col.parentId).childIds.push(col.id);
    }
  }
  for (const col of columns) {
    col.childIds.sort((aId, bId) =>
      compareColumnsOrder(colById.get(aId), colById.get(bId), localeCfg.id),
    );
  }

  // Build localized categoryPath from ancestor column titles
  for (const col of columns) {
    const chain = [];
    let cursor = col;
    const visited = new Set();
    while (cursor && !visited.has(cursor.id)) {
      visited.add(cursor.id);
      chain.unshift(cursor.shortLabel);
      cursor = cursor.parentId ? colById.get(cursor.parentId) : null;
    }
    col.categoryPath = chain;
  }

  return {columns, colById, colByDir: byDir};
}

function buildColumnGeoGlobalData(columnGeoState) {
  const {columns, colByDir} = columnGeoState;
  const columnsById = {};
  const dirToColumnId = {};
  const permalinkToColumnId = {};
  const cardByParentAndLabel = {};

  for (const col of columns) {
    columnsById[col.id] = {
      id: col.id,
      slug: col.slug,
      title: col.title,
      shortLabel: col.shortLabel,
      description: col.description || '',
      llmsPath: col.llmsPath,
      landingPermalink: col.landingPermalink,
      parentId: col.parentId,
      childIds: col.childIds,
      docCount: col.docCount,
      hasOwnPage: col.hasOwnPage,
      dirRel: col.dirRel,
    };
    dirToColumnId[col.dirRel] = col.id;
    if (col.landingPermalink) {
      permalinkToColumnId[col.landingPermalink] = col.id;
    }
    const immediateParentDir = path.posix.dirname(col.dirRel);
    const parentCol =
      immediateParentDir && immediateParentDir !== '.'
        ? colByDir.get(immediateParentDir)
        : null;
    if (parentCol) {
      const dirLabel = path.posix.basename(col.dirRel);
      const labels = new Set([dirLabel, col.shortLabel, col.title, col.rawTitle]);
      for (const lbl of labels) {
        if (lbl) {
          cardByParentAndLabel[`${parentCol.id}::${lbl}`] = col.id;
        }
      }
    }
  }

  return {
    columnsById,
    dirToColumnId,
    permalinkToColumnId,
    cardByParentAndLabel,
  };
}

function resolveDocNearestColumnId(doc, colByDir) {
  if (!doc || !doc.relDocPath) {
    return null;
  }
  let cur = path.posix.dirname(doc.relDocPath);
  while (cur && cur !== '.') {
    const col = colByDir.get(cur);
    if (col) {
      return col.id;
    }
    const next = path.posix.dirname(cur);
    if (next === cur) {
      break;
    }
    cur = next;
  }
  return null;
}

function resolveRelativeSubdirLabel(colDirRel, relSubDir, colByDir, localeId) {
  const parts = relSubDir.split('/').filter(Boolean);
  const labels = [];
  let accum = colDirRel;
  for (const seg of parts) {
    accum = `${accum}/${seg}`;
    const matchedCol = colByDir.get(accum);
    if (matchedCol) {
      labels.push(matchedCol.shortLabel);
    } else if (localeId === 'en') {
      labels.push(SUBDIR_EN_LABELS[seg] || seg);
    } else {
      labels.push(seg);
    }
  }
  return labels.join(' / ');
}

function buildColumnLlmsTxt(
  col,
  {colById, colByDir, getDocStats, localeCfg, versionLabel},
) {
  const isEn = localeCfg.id === 'en';
  const sep = isEn ? ': ' : '：';
  const stats = col.articles.map((doc) => ({doc, ...getDocStats(doc)}));
  const totalTokens = stats.reduce((sum, s) => sum + s.estimatedTokens, 0);
  const parentCol = col.parentId ? colById.get(col.parentId) : null;
  const childCols = col.childIds.map((id) => colById.get(id)).filter(Boolean);

  const lines = [`# ${localeCfg.siteTitle} — ${col.title}`, ''];
  if (col.description) {
    lines.push(`> ${oneLine(col.description, 260)}`, '');
  }

  lines.push(
    isEn ? '## Section Metadata' : '## 栏目元信息 (Column Metadata)',
    '',
  );
  lines.push(
    `${isEn ? '- Section Path: ' : '- 栏目路径：'}${col.categoryPath.join(' / ')}`,
  );
  if (col.landingUrl) {
    lines.push(
      `${isEn ? '- Section Page: ' : '- 栏目主页：'}${col.landingUrl}`,
    );
    if (!col.isPureCategoryIndex && col.landingDoc) {
      lines.push(
        `${isEn ? '- Section Overview (Markdown): ' : '- 栏目导读 (Markdown)：'}${col.landingDoc.markdownUrl}`,
      );
    }
  }
  lines.push(
    `${isEn ? '- Docs Version: ' : '- 文档版本：'}${versionLabel}`,
  );
  const updatedSuffix = col.latestUpdated
    ? isEn
      ? `, last updated: ${col.latestUpdated}`
      : `，最近更新：${col.latestUpdated}`
    : '';
  lines.push(
    isEn
      ? `- Documents: ${col.docCount} docs (~${totalTokens.toLocaleString('en-US')} tokens${updatedSuffix})`
      : `- 收录文档：${col.docCount} 篇（总计约 ${totalTokens.toLocaleString('en-US')} tokens${updatedSuffix}）`,
  );
  if (parentCol) {
    lines.push(
      isEn
        ? `- Parent Section Index: [${escapeLinkText(parentCol.title)}](${parentCol.llmsUrl})`
        : `- 上级栏目索引：[${escapeLinkText(parentCol.title)}](${parentCol.llmsUrl})`,
    );
  }
  lines.push(
    `${isEn ? '- Site Index: ' : '- 全站总索引：'}${localeCfg.origin}/llms.txt`,
  );
  lines.push(
    isEn
      ? '- Reading Protocol: This file is a lightweight section index (without full document bodies). AI agents should first pick 1-3 relevant docs using the summaries and heading outlines below, then fetch their `.md` URLs on demand.'
      : '- 阅读协议：本文件为轻量级栏目导航索引（不含文档全文）。建议 AI Agent 先根据下方文档摘要与核心章节大纲筛选 1~3 篇最相关文档，再直接拉取对应的 `.md` 原文链接。',
  );
  lines.push('');

  if (childCols.length > 0) {
    lines.push(
      isEn ? '## Sub-Section Indexes' : '## 子栏目索引 (Sub-Column Indexes)',
      '',
    );
    for (const child of childCols) {
      const childTokens = child.articles.reduce(
        (sum, d) => sum + getDocStats(d).estimatedTokens,
        0,
      );
      const desc = child.description
        ? `${sep}${oneLine(child.description, 140)}`
        : '';
      lines.push(
        isEn
          ? `- [${escapeLinkText(child.title)}](${child.llmsUrl}) (${child.docCount} docs, ~${childTokens.toLocaleString('en-US')} tokens)${desc}`
          : `- [${escapeLinkText(child.title)}](${child.llmsUrl})（${child.docCount} 篇，约 ${childTokens.toLocaleString('en-US')} tokens）${desc}`,
      );
    }
    lines.push('');
  }

  lines.push(isEn ? '## Documents' : '## 收录文档 (Documents)', '');

  // Group articles by relative subdirectory path inside this column
  const colPrefix = `${col.dirRel}/`;
  const groups = new Map();
  for (const entry of stats) {
    const relInside = entry.doc.relDocPath.slice(colPrefix.length);
    const subDir = path.posix.dirname(relInside);
    const groupKey = subDir === '.' ? '' : subDir;
    if (!groups.has(groupKey)) {
      groups.set(groupKey, []);
    }
    groups.get(groupKey).push(entry);
  }

  const groupSortPos = (key) => {
    if (key === '') {
      return -Infinity;
    }
    const subCol = colByDir.get(`${col.dirRel}/${key}`);
    if (subCol && Number.isFinite(subCol.sortPos)) {
      return subCol.sortPos;
    }
    const items = groups.get(key) || [];
    let minPos = Number.POSITIVE_INFINITY;
    for (const it of items) {
      if (Number.isFinite(it.doc.sidebarPosition) && it.doc.sidebarPosition < minPos) {
        minPos = it.doc.sidebarPosition;
      }
    }
    return minPos;
  };

  const orderedKeys = [...groups.keys()].sort((a, b) => {
    if (a === '') {
      return -1;
    }
    if (b === '') {
      return 1;
    }
    const aPos = groupSortPos(a);
    const bPos = groupSortPos(b);
    if (aPos !== bPos) {
      return aPos - bPos;
    }
    const aParts = a.split('/');
    const bParts = b.split('/');
    const len = Math.min(aParts.length, bParts.length);
    for (let i = 0; i < len; i += 1) {
      if (aParts[i] === bParts[i]) {
        continue;
      }
      return compareSegments(aParts[i], bParts[i], localeCfg.id);
    }
    return aParts.length - bParts.length;
  });

  const hasNamedGroups = orderedKeys.some((k) => k !== '');
  for (const key of orderedKeys) {
    if (hasNamedGroups) {
      const headingLabel =
        key === ''
          ? isEn
            ? 'Direct Documents'
            : '本栏目直属文档'
          : resolveRelativeSubdirLabel(col.dirRel, key, colByDir, localeCfg.id);
      lines.push(`### ${headingLabel}`, '');
    }

    for (const {doc, headings, estimatedTokens} of groups.get(key)) {
      const metaBits = [];
      const day = doc.updatedAt || doc.publishedAt;
      if (day) {
        metaBits.push(isEn ? `updated: ${day}` : `更新：${day}`);
      }
      metaBits.push(
        isEn
          ? `~${estimatedTokens.toLocaleString('en-US')} tokens`
          : `约 ${estimatedTokens.toLocaleString('en-US')} tokens`,
      );
      lines.push(
        isEn
          ? `- [${escapeLinkText(doc.title)}](${doc.markdownUrl}) (${metaBits.join(', ')})`
          : `- [${escapeLinkText(doc.title)}](${doc.markdownUrl})（${metaBits.join('，')}）`,
      );
      if (doc.description) {
        lines.push(
          `  - ${isEn ? 'Summary: ' : '摘要：'}${oneLine(doc.description, 180)}`,
        );
      }
      const h2List = headings
        .filter((h) => h.level === 2)
        .map((h) => h.text)
        .filter(Boolean);
      const outlineSource =
        h2List.length > 0
          ? h2List
          : headings.map((h) => h.text).filter(Boolean);
      if (outlineSource.length > 0) {
        const capped = outlineSource.slice(0, 6);
        const more =
          outlineSource.length > 6 ? (isEn ? ' ...' : ' 等') : '';
        lines.push(
          `  - ${isEn ? 'Sections: ' : '核心章节：'}${capped.join(' | ')}${more}`,
        );
      }
      if (doc.keywords && doc.keywords.length > 0) {
        lines.push(
          `  - ${isEn ? 'Keywords: ' : '关键词：'}${doc.keywords.slice(0, 8).join(', ')}`,
        );
      }
    }
    lines.push('');
  }

  return `${lines.join('\n').trim()}\n`;
}

function buildLlmsTxt({
  allDocs,
  docsBySlug,
  columnGeoState,
  columnIndexSummaries,
  localeCfg,
}) {
  const c = localeCfg.copy;
  const isEn = localeCfg.id === 'en';
  const sep = isEn ? ': ' : '：';
  const colByDir = columnGeoState?.colByDir || new Map();
  const colSummaryById = new Map(
    (columnIndexSummaries || []).map((item) => [item.id, item]),
  );

  const lines = [
    `# ${localeCfg.siteTitle} (goframe.org)`,
    '',
    `> ${c.summary}`,
    '',
    `## ${c.endpointsHeading}`,
    '',
    `- [${c.searchIndexLabel}](${localeCfg.origin}/search-index.json): ${c.searchIndexDesc(allDocs.length)}`,
    `- [Atom Feed](${localeCfg.origin}/feed.xml) / [JSON Feed](${localeCfg.origin}/feed.json): ${c.feedDesc}`,
    `- [${localeCfg.altLocale.label}](${localeCfg.altLocale.llmsTxt})`,
    `- [${c.skillsLabel}](${SKILLS_REPO}): ${c.skillsDesc}`,
    `- ${c.mdConvention}`,
  ];
  if (columnIndexSummaries && columnIndexSummaries.length > 0) {
    lines.push(`- ${c.columnConvention(columnIndexSummaries.length)}`);
  }
  lines.push('');

  // Lightweight per-column indexes (top-level sections + core sub-columns in tree order)
  if (columnGeoState && columnIndexSummaries && columnIndexSummaries.length > 0) {
    const rootOrder = [
      '/quick-start',
      '/docs',
      '/ai',
      '/examples',
      '/course',
      '/release',
      '/community',
    ];
    const rootRank = (id) => {
      const idx = rootOrder.indexOf(id);
      return idx === -1 ? rootOrder.length : idx;
    };
    const rootColumns = columnGeoState.columns
      .filter((col) => col.parentId === null)
      .sort((a, b) => {
        const diff = rootRank(a.id) - rootRank(b.id);
        return diff !== 0 ? diff : compareColumnsOrder(a, b, localeCfg.id);
      });
    const formatColumnEntry = (col, indent = '') => {
      const sum = colSummaryById.get(col.id);
      const tokensStr = sum
        ? isEn
          ? `~${sum.estimatedTokens.toLocaleString('en-US')} tokens`
          : `约 ${sum.estimatedTokens.toLocaleString('en-US')} tokens`
        : '';
      const metaStr = tokensStr
        ? isEn
          ? ` (${c.docsCount(col.docCount)}, ${tokensStr})`
          : `（${c.docsCount(col.docCount)}，${tokensStr}）`
        : isEn
          ? ` (${c.docsCount(col.docCount)})`
          : `（${c.docsCount(col.docCount)}）`;
      const desc = col.description
        ? `${sep}${oneLine(col.description, 100)}`
        : '';
      return `${indent}- [${escapeLinkText(col.title)}](${col.llmsUrl})${metaStr}${desc}`;
    };

    if (rootColumns.length > 0) {
      lines.push(
        `## ${c.columnIndexesHeading}`,
        '',
        `> ${c.columnIndexesIntro(columnIndexSummaries.length)}`,
        '',
      );
      const expandChildrenFor = new Set(['/quick-start', '/docs', '/examples']);
      for (const rootCol of rootColumns) {
        lines.push(formatColumnEntry(rootCol));
        if (expandChildrenFor.has(rootCol.id)) {
          for (const childId of rootCol.childIds) {
            const childCol = columnGeoState.colById.get(childId);
            if (childCol) {
              lines.push(formatColumnEntry(childCol, '  '));
            }
          }
        }
      }
      lines.push('');
    }
  }

  const formatDocLine = (doc) => {
    const desc = doc.description ? `${sep}${oneLine(doc.description, 110)}` : '';
    return `- [${escapeLinkText(doc.title)}](${doc.markdownUrl})${desc}`;
  };

  // Start Here curated entry points
  lines.push(`## ${c.startHeading}`, '');
  for (const slug of START_SLUGS) {
    const doc = docsBySlug.get(slug);
    if (doc) {
      lines.push(formatDocLine(doc));
    }
  }
  lines.push('', c.startOrder, '');

  const placedIds = new Set();

  // Core documentation sections
  for (const section of CORE_SECTIONS) {
    const sectionDocs = allDocs.filter(
      (d) => !d.isCategoryIndex && matchesSection(d, section),
    );
    if (sectionDocs.length === 0) {
      continue;
    }
    lines.push(`## ${section.titles[localeCfg.id]}`, '');
    let sectionCol = null;
    for (const dir of section.dirs || []) {
      if (colByDir.has(dir)) {
        sectionCol = colByDir.get(dir);
        break;
      }
    }
    if (!sectionCol && section.id === 'ai') {
      sectionCol = colByDir.get('ai/ai-coding') || null;
    }
    if (sectionCol) {
      lines.push(
        c.sectionColumnPointer(escapeLinkText(sectionCol.title), sectionCol.llmsUrl),
        '',
      );
    }
    if (section.groupBySubdir) {
      const rootDir = section.dirs[0];
      const prefix = `${rootDir}/`;
      const groups = new Map();
      for (const doc of sectionDocs) {
        placedIds.add(doc.id);
        const rest = doc.relDocPath.startsWith(prefix)
          ? doc.relDocPath.slice(prefix.length)
          : doc.relDocPath;
        const slashIdx = rest.indexOf('/');
        const rawSub = slashIdx === -1 ? '' : rest.slice(0, slashIdx);
        const subDirFull = rawSub ? `${rootDir}/${rawSub}` : '';
        const subCol = subDirFull ? colByDir.get(subDirFull) : null;
        const subLabel = rawSub
          ? subCol?.shortLabel ||
            (localeCfg.id === 'en'
              ? SUBDIR_EN_LABELS[rawSub] || rawSub
              : rawSub)
          : localeCfg.id === 'en'
            ? 'Overview'
            : '概览';
        if (!groups.has(subLabel)) {
          groups.set(subLabel, {items: [], subCol});
        }
        groups.get(subLabel).items.push(doc);
      }
      for (const [subName, {items, subCol}] of groups.entries()) {
        lines.push(`### ${subName}`, '');
        if (subCol) {
          lines.push(
            c.sectionColumnPointer(escapeLinkText(subCol.title), subCol.llmsUrl),
            '',
          );
        }
        for (const doc of items) {
          lines.push(formatDocLine(doc));
        }
        lines.push('');
      }
    } else {
      for (const doc of sectionDocs) {
        placedIds.add(doc.id);
        lines.push(formatDocLine(doc));
      }
      lines.push('');
    }
  }

  // Optional (per llmstxt.org: tutorials, community articles, release notes, external links)
  const tutorialDocs = allDocs.filter(
    (d) => !d.isCategoryIndex && !placedIds.has(d.id) && d.relDocPath.startsWith('course/'),
  );
  const communityDocs = allDocs.filter(
    (d) =>
      !d.isCategoryIndex &&
      !placedIds.has(d.id) &&
      d.relDocPath.startsWith('community/'),
  );
  const releaseDocs = allDocs.filter(
    (d) => !d.isCategoryIndex && !placedIds.has(d.id) && d.relDocPath.startsWith('release/'),
  );
  const otherDocs = allDocs.filter(
    (d) =>
      !d.isCategoryIndex &&
      !placedIds.has(d.id) &&
      !d.relDocPath.startsWith('course/') &&
      !d.relDocPath.startsWith('community/') &&
      !d.relDocPath.startsWith('release/'),
  );

  lines.push(`## ${c.optionalHeading}`, '');
  if (tutorialDocs.length > 0) {
    lines.push(`### ${c.tutorialsHeading}`, '');
    const courseCol = colByDir.get('course');
    if (courseCol) {
      lines.push(
        c.sectionColumnPointer(escapeLinkText(courseCol.title), courseCol.llmsUrl),
        '',
      );
    }
    for (const doc of tutorialDocs) {
      lines.push(formatDocLine(doc));
    }
    lines.push('');
  }
  if (communityDocs.length > 0) {
    lines.push(`### ${c.communityHeading}`, '');
    const communityCol = colByDir.get('community');
    if (communityCol) {
      lines.push(
        c.sectionColumnPointer(
          escapeLinkText(communityCol.title),
          communityCol.llmsUrl,
        ),
        '',
      );
    }
    for (const doc of communityDocs) {
      lines.push(formatDocLine(doc));
    }
    lines.push('');
  }
  if (releaseDocs.length > 0) {
    lines.push(`### ${c.releaseHeading}`, '');
    const releaseCol = colByDir.get('release');
    if (releaseCol) {
      lines.push(
        c.sectionColumnPointer(escapeLinkText(releaseCol.title), releaseCol.llmsUrl),
        '',
      );
    }
    for (const doc of releaseDocs) {
      lines.push(formatDocLine(doc));
    }
    lines.push('');
  }
  if (otherDocs.length > 0) {
    for (const doc of otherDocs) {
      lines.push(formatDocLine(doc));
    }
    lines.push('');
  }

  lines.push(`### ${c.externalHeading}`, '');
  for (const [title, url] of c.external) {
    lines.push(`- [${title}](${url})`);
  }
  lines.push('');

  return `${lines.join('\n').trim()}\n`;
}

function buildAtomFeed(articles, generatedAt, localeCfg) {
  const recent = articles.slice(0, 60);
  const latestUpdated =
    (recent[0] &&
      formatDateRfc3339(recent[0].updatedAt || recent[0].publishedAt)) ||
    generatedAt;

  const entries = recent
    .map((doc) => {
      const updated = formatDateRfc3339(doc.updatedAt || doc.publishedAt);
      const published = formatDateRfc3339(doc.publishedAt || doc.updatedAt);
      const categories = [doc.section, ...doc.keywords.slice(0, 5)]
        .filter(Boolean)
        .map((term) => `    <category term="${escapeXml(term)}"/>`)
        .join('\n');
      return [
        '  <entry>',
        `    <id>${escapeXml(doc.url)}</id>`,
        `    <title>${escapeXml(doc.title)}</title>`,
        `    <link rel="alternate" type="text/html" href="${escapeXml(doc.url)}"/>`,
        `    <link rel="alternate" type="text/markdown" href="${escapeXml(doc.markdownUrl)}"/>`,
        `    <published>${escapeXml(published)}</published>`,
        `    <updated>${escapeXml(updated)}</updated>`,
        `    <author><name>${escapeXml(localeCfg.authorName)}</name><uri>${escapeXml(localeCfg.authorUrl)}</uri></author>`,
        `    <summary type="text">${escapeXml(doc.description || doc.title)}</summary>`,
        categories,
        '  </entry>',
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n');

  return [
    '<?xml version="1.0" encoding="utf-8"?>',
    `<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="${escapeXml(localeCfg.htmlLang)}">`,
    `  <id>${localeCfg.origin}/</id>`,
    `  <title>${escapeXml(localeCfg.siteTitle)} Documentation</title>`,
    `  <subtitle>${escapeXml(localeCfg.siteDescription)}</subtitle>`,
    `  <updated>${escapeXml(latestUpdated)}</updated>`,
    `  <link rel="self" type="application/atom+xml" href="${localeCfg.origin}/feed.xml"/>`,
    `  <link rel="alternate" type="text/html" href="${localeCfg.origin}/"/>`,
    `  <author><name>${escapeXml(localeCfg.authorName)}</name><uri>${escapeXml(localeCfg.authorUrl)}</uri></author>`,
    entries,
    '</feed>',
    '',
  ].join('\n');
}

function buildJsonFeed(articles, localeCfg) {
  return {
    version: 'https://jsonfeed.org/version/1.1',
    title: `${localeCfg.siteTitle} Documentation`,
    home_page_url: `${localeCfg.origin}/`,
    feed_url: `${localeCfg.origin}/feed.json`,
    description: localeCfg.siteDescription,
    language: localeCfg.htmlLang,
    authors: [{name: localeCfg.authorName, url: localeCfg.authorUrl}],
    items: articles.map((doc) => ({
      id: doc.url,
      url: doc.url,
      title: doc.title,
      summary: doc.description || '',
      date_published: doc.publishedAt
        ? formatDateRfc3339(doc.publishedAt)
        : undefined,
      date_modified: doc.updatedAt
        ? formatDateRfc3339(doc.updatedAt)
        : undefined,
      tags: doc.keywords.length > 0 ? doc.keywords : [doc.section],
      _goframe_markdown_url: doc.markdownUrl,
      _goframe_section: doc.section,
      _goframe_category_path: doc.categoryPath,
      _goframe_version: doc.version,
      _goframe_estimated_tokens: doc.estimatedTokens,
    })),
  };
}

function dedupeCategoryPath(segments) {
  const result = [];
  const seen = new Set();
  for (const seg of segments) {
    const clean = String(seg || '').trim();
    if (!clean) {
      continue;
    }
    const key = clean.replace(/\s+/g, '').toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(clean);
    }
  }
  return result;
}

function resolveSectionInfo(relDocPath, localeId) {
  for (const sec of CORE_SECTIONS) {
    if (matchesSection({relDocPath}, sec)) {
      const subDir = path.posix.dirname(relDocPath);
      const rawSegments = subDir === '.' ? [] : subDir.split('/').filter(Boolean);
      const sectionTitle = sec.titles[localeId];
      const normSectionZh = sec.titles['zh-Hans'].replace(/\s+/g, '');
      const normSectionEn = sec.titles.en.replace(/\s+/g, '').toLowerCase();
      const extra = [];
      for (const seg of rawSegments) {
        const normSeg = seg.replace(/\s+/g, '');
        if (
          seg === 'docs' ||
          seg === 'quick' ||
          seg === 'ai' ||
          seg === 'examples' ||
          normSeg === normSectionZh ||
          normSeg.toLowerCase() === normSectionEn
        ) {
          continue;
        }
        const label =
          seg === 'ai-coding'
            ? 'AI Coding'
            : localeId === 'en'
              ? SUBDIR_EN_LABELS[seg] || seg
              : seg;
        extra.push(label);
      }
      return {
        section: sectionTitle,
        categoryPath: dedupeCategoryPath([sectionTitle, ...extra]),
      };
    }
  }
  if (relDocPath.startsWith('course/')) {
    const label = localeId === 'en' ? 'Tutorials' : '实战教程';
    const parts = path.posix.dirname(relDocPath).split('/').slice(1).filter(Boolean);
    return {section: label, categoryPath: dedupeCategoryPath([label, ...parts])};
  }
  if (relDocPath.startsWith('community/')) {
    const label = localeId === 'en' ? 'Community' : '社区交流';
    const parts = path.posix.dirname(relDocPath).split('/').slice(1).filter(Boolean);
    return {section: label, categoryPath: dedupeCategoryPath([label, ...parts])};
  }
  if (relDocPath.startsWith('release/')) {
    const label = localeId === 'en' ? 'Release Notes' : '版本发布记录';
    const parts = path.posix.dirname(relDocPath).split('/').slice(1).filter(Boolean);
    return {section: label, categoryPath: dedupeCategoryPath([label, ...parts])};
  }
  const fallback = localeId === 'en' ? 'Documentation' : '文档';
  return {section: fallback, categoryPath: [fallback]};
}

function ensureWriteFile(targetPath, content) {
  fs.mkdirSync(path.dirname(targetPath), {recursive: true});
  fs.writeFileSync(targetPath, content, 'utf8');
}

function slugToHtmlPath(outDir, slug) {
  if (slug === '/') {
    return path.join(outDir, 'index.html');
  }
  const rel = slug.replace(/^\/+/, '');
  const flatHtml = path.join(outDir, `${rel}.html`);
  if (fs.existsSync(flatHtml)) {
    return flatHtml;
  }
  return path.join(outDir, rel, 'index.html');
}

function slugToMdPath(outDir, slug) {
  if (slug === '/') {
    return path.join(outDir, 'index.md');
  }
  const rel = slug.replace(/^\/+/, '');
  return path.join(outDir, `${rel}.md`);
}

function aiReadyPlugin(context) {
  const siteDir = context.siteDir;
  const currentLocale = context.i18n?.currentLocale || 'zh-Hans';
  const localeCfg = LOCALE_CONFIG[currentLocale] || LOCALE_CONFIG['zh-Hans'];
  let collectedDocs = [];
  let columnGeoState = null;
  let versionLabel = 'current';
  let devSearchCache = null;

  function getDevSearchPayload() {
    if (!devSearchCache && collectedDocs.length > 0) {
      const payload = buildSearchPayload({
        collectedDocs,
        columnGeoState,
        localeId: localeCfg.id,
        versionLabel,
        stripNowrapWrappersInLine,
      });
      devSearchCache = {
        metaJson: JSON.stringify(payload.meta),
        vocabJson: JSON.stringify(payload.vocab),
        postingsJson: payload.postingsShards.map((shard) =>
          JSON.stringify(shard),
        ),
        docsJson: payload.docSections.map((sec) => JSON.stringify(sec)),
      };
    }
    return devSearchCache;
  }

  function renderDevDocumentMarkdown(doc) {
    const absPathToDoc = new Map(collectedDocs.map((d) => [d.absSource, d]));
    const relDocPathToDoc = new Map(collectedDocs.map((d) => [d.relDocPath, d]));
    const buildDir = localeCfg.prefix
      ? path.join(siteDir, 'build', localeCfg.prefix.replace(/^\/+/, ''))
      : path.join(siteDir, 'build');
    const assetImageIndex = buildAssetImageIndex(buildDir, localeCfg.prefix);
    let htmlRelativeImages = [];
    const htmlPath = slugToHtmlPath(buildDir, doc.slug);
    if (fs.existsSync(htmlPath)) {
      const html = fs.readFileSync(htmlPath, 'utf8');
      htmlRelativeImages = extractHtmlRelativeImages(
        extractMarkdownHtmlSlice(html),
        localeCfg.prefix,
      );
    }
    const freshRaw = fs.existsSync(doc.absSource)
      ? stripFrontMatter(fs.readFileSync(doc.absSource, 'utf8'))
      : doc.rawBody;
    const cleanBody = cleanMarkdownBody({
      doc,
      rawBody: freshRaw,
      allDocs: collectedDocs,
      absPathToDoc,
      relDocPathToDoc,
      htmlRelativeImages,
      assetImageIndex,
      outDir: buildDir,
      siteDir,
      localeCfg,
    });
    return buildStandaloneMarkdown(doc, cleanBody);
  }

  return {
    name: 'ai-ready',

    configureWebpack(_config, isServer) {
      if (isServer || process.env.NODE_ENV !== 'development') {
        return {};
      }
      return {
        devServer: {
          setupMiddlewares: (middlewares, devServer) => {
            middlewares.unshift({
              name: 'ai-ready-dev-endpoints',
              middleware: (req, res, next) => {
                if (req.method !== 'GET' && req.method !== 'HEAD') {
                  next();
                  return;
                }
                const rawUrl = req.url || '';
                const pathnameOnly = rawUrl.split('?')[0];
                let decodedPath = pathnameOnly;
                try {
                  decodedPath = decodeURIComponent(pathnameOnly);
                } catch {
                  // keep raw
                }

                const sendText = (contentType, body) => {
                  res.statusCode = 200;
                  res.setHeader(
                    'Content-Type',
                    `${contentType}; charset=utf-8`,
                  );
                  res.setHeader('Cache-Control', 'no-store');
                  if (req.method === 'HEAD') {
                    res.end();
                  } else {
                    res.end(body);
                  }
                };

                // 1. Live single-page Markdown endpoint `GET /<permalink>.md`
                if (decodedPath.endsWith('.md')) {
                  const targetPermalink = normalizePermalink(
                    decodedPath.slice(0, -3) || '/',
                  );
                  const matched = collectedDocs.find(
                    (d) =>
                      d.permalink === targetPermalink ||
                      d.slug === targetPermalink,
                  );
                  if (matched) {
                    try {
                      sendText(
                        'text/markdown',
                        renderDevDocumentMarkdown(matched),
                      );
                      return;
                    } catch (err) {
                      console.error(
                        `[ai-ready] Dev markdown render failed for ${decodedPath}:`,
                        err,
                      );
                    }
                  }
                }

                // 1.5 Live per-column GEO lightweight index `GET /<slug>.llms.txt`
                if (decodedPath.endsWith('.llms.txt') && columnGeoState) {
                  const withoutSuffix =
                    decodedPath.slice(0, -'.llms.txt'.length) || '/';
                  const targetSlug = stripLocalePrefix(
                    withoutSuffix,
                    localeCfg.prefix,
                  );
                  const matchedCol = columnGeoState.colById.get(targetSlug);
                  if (matchedCol) {
                    try {
                      const body = buildColumnLlmsTxt(matchedCol, {
                        colById: columnGeoState.colById,
                        colByDir: columnGeoState.colByDir,
                        getDocStats: (doc) => ({
                          headings: extractMarkdownHeadingsFallback(doc.rawBody),
                          estimatedTokens: estimateTokens(doc.rawBody),
                        }),
                        localeCfg,
                        versionLabel,
                      });
                      sendText('text/plain', body);
                      return;
                    } catch (err) {
                      console.error(
                        `[ai-ready] Dev column llms render failed for ${decodedPath}:`,
                        err,
                      );
                    }
                  }
                }

                // 1.75 Live site search engine endpoints (`meta.json`, `vocab.json`, `postings-<id>.json`, `docs/<id>.json`)
                const searchDataPrefix = `${localeCfg.prefix}/search-data/`;
                if (decodedPath.startsWith(searchDataPrefix)) {
                  const subPath = decodedPath.slice(searchDataPrefix.length);
                  const cache = getDevSearchPayload();
                  if (cache) {
                    if (subPath === 'meta.json') {
                      sendText('application/json', cache.metaJson);
                      return;
                    }
                    if (subPath === 'vocab.json') {
                      sendText('application/json', cache.vocabJson);
                      return;
                    }
                    const shardMatch = /^postings-(\d+)\.json$/.exec(subPath);
                    if (shardMatch) {
                      const idx = Number(shardMatch[1]);
                      if (
                        Number.isInteger(idx) &&
                        idx >= 0 &&
                        idx < cache.postingsJson.length
                      ) {
                        sendText('application/json', cache.postingsJson[idx]);
                        return;
                      }
                    }
                    const docMatch = /^docs\/(\d+)\.json$/.exec(subPath);
                    if (docMatch) {
                      const idx = Number(docMatch[1]);
                      if (
                        Number.isInteger(idx) &&
                        idx >= 0 &&
                        idx < cache.docsJson.length
                      ) {
                        sendText('application/json', cache.docsJson[idx]);
                        return;
                      }
                    }
                  }
                }

                // 2. Serve built static AI index files from build/ if available
                const buildBacked = {
                  [`${localeCfg.prefix}/llms.txt`]: 'text/plain',
                  [`${localeCfg.prefix}/search-index.json`]: 'application/json',
                  [`${localeCfg.prefix}/feed.xml`]: 'application/atom+xml',
                  [`${localeCfg.prefix}/feed.json`]: 'application/feed+json',
                };
                if (buildBacked[decodedPath]) {
                  const diskPath = path.join(
                    siteDir,
                    'build',
                    decodedPath.replace(/^\/+/, ''),
                  );
                  if (fs.existsSync(diskPath)) {
                    sendText(
                      buildBacked[decodedPath],
                      fs.readFileSync(diskPath, 'utf8'),
                    );
                    return;
                  }
                }

                next();
              },
            });
            try {
              const evalSourceMapMiddleware = require('react-dev-utils/evalSourceMapMiddleware');
              middlewares.unshift(evalSourceMapMiddleware(devServer));
            } catch {
              // optional
            }
            return middlewares;
          },
        },
      };
    },

    getPathsToWatch() {
      return [
        path.join(siteDir, 'plugins/ai-ready.js'),
        path.join(siteDir, 'plugins/site-search-builder.js'),
        path.join(siteDir, 'plugins/search-lexicon.js'),
        path.join(siteDir, 'src/data/search-lexicon.json'),
      ];
    },

    async allContentLoaded({allContent, actions}) {
      const gitDates = loadArticleDates(siteDir);
      const docsPluginData =
        allContent['docusaurus-plugin-content-docs']?.default;

      // Only index the latest (`current`) version for AI Agent endpoints;
      // historical versions stay browsable in HTML without polluting AI context.
      const loadedVersions = docsPluginData?.loadedVersions || [];
      const currentVersion =
        loadedVersions.find((v) => v.versionName === 'current') ||
        loadedVersions.find((v) => v.isLast) ||
        loadedVersions[0];

      if (!currentVersion || !Array.isArray(currentVersion.docs)) {
        collectedDocs = [];
        return;
      }

      versionLabel = currentVersion.label || 'current';
      const records = [];
      const seenPermalinks = new Set();

      for (const doc of currentVersion.docs) {
        if (doc.draft || doc.unlisted) {
          continue;
        }
        const relSource = toPosix(doc.source.replace(/^@site\//, ''));
        const absSource = toPosix(path.resolve(siteDir, relSource));
        if (!fs.existsSync(absSource)) {
          continue;
        }
        const permalink = normalizePermalink(doc.permalink);
        if (seenPermalinks.has(permalink)) {
          continue;
        }
        seenPermalinks.add(permalink);

        const slug = stripLocalePrefix(permalink, localeCfg.prefix);
        const relDocPath = extractRelDocPath(relSource);
        const rawFile = fs.readFileSync(absSource, 'utf8');
        const rawBody = stripFrontMatter(rawFile);
        const fm = doc.frontMatter || {};
        const resolvedDates = resolveArticleDates(
          gitDates[relSource],
          fm,
          doc.lastUpdatedAt,
        );
        const {section, categoryPath} = resolveSectionInfo(
          relDocPath,
          localeCfg.id,
        );

        const rec = {
          id: slug.replace(/^\/+/, ''),
          slug,
          permalink,
          type: 'doc',
          locale: localeCfg.id,
          version: versionLabel,
          title: doc.title,
          description: (doc.description || fm.description || '').trim(),
          url: `${SITE_URL}${permalink}`,
          markdownUrl: `${SITE_URL}${permalink}.md`,
          relSource,
          relDocPath,
          absSource,
          sidebarPosition:
            typeof doc.sidebarPosition === 'number'
              ? doc.sidebarPosition
              : typeof fm.sidebar_position === 'number'
                ? fm.sidebar_position
                : undefined,
          section,
          categoryPath,
          keywords: normalizeKeywords(fm.keywords),
          publishedAt: resolvedDates.published || null,
          updatedAt: resolvedDates.updated || resolvedDates.published || null,
          isCategoryIndex: isCategoryListMarkdown(rawFile),
          hasMermaid: detectMermaid(rawBody),
          rawBody,
        };
        records.push(rec);
      }

      records.sort((a, b) => compareDocsOrder(a, b, localeCfg.id));
      collectedDocs = records;
      devSearchCache = null;

      const articlesOnly = collectedDocs.filter((d) => !d.isCategoryIndex);
      const sectionCounts = {};
      for (const doc of articlesOnly) {
        sectionCounts[doc.section] = (sectionCounts[doc.section] || 0) + 1;
      }
      const recentArticles = [...articlesOnly]
        .sort((a, b) => {
          const da = a.updatedAt || a.publishedAt || '';
          const db = b.updatedAt || b.publishedAt || '';
          if (db !== da) {
            return db.localeCompare(da);
          }
          return a.title.localeCompare(b.title, localeCfg.id);
        })
        .slice(0, 12)
        .map((d) => ({
          title: d.title,
          permalink: d.permalink,
          markdownUrl: d.markdownUrl,
          description: d.description,
          section: d.section,
          publishedAt: d.publishedAt,
          updatedAt: d.updatedAt,
        }));

      columnGeoState = collectColumnGeoEntries(collectedDocs, localeCfg);
      const columnGeo = buildColumnGeoGlobalData(columnGeoState);

      const searchBootstrap = buildSearchBootstrap({
        collectedDocs,
        columnGeoState,
        localeId: localeCfg.id,
        versionLabel,
        stripNowrapWrappersInLine,
      });
      const searchBootstrapPath = await actions.createData(
        'search-bootstrap.json',
        JSON.stringify(searchBootstrap),
      );
      const baseUrl = context.baseUrl || '/';
      const searchRoutePath = baseUrl.endsWith('/')
        ? `${baseUrl}search`
        : `${baseUrl}/search`;
      actions.addRoute({
        path: searchRoutePath,
        component: '@site/src/components/SearchPage',
        modules: {
          searchBootstrap: searchBootstrapPath,
        },
        exact: true,
      });

      actions.setGlobalData({
        locale: localeCfg.id,
        version: versionLabel,
        totalDocuments: collectedDocs.length,
        totalArticles: articlesOnly.length,
        sectionCounts,
        recentArticles,
        columnGeo,
      });
    },

    async postBuild({outDir}) {
      if (collectedDocs.length === 0) {
        return;
      }

      const generatedAt = new Date().toISOString();
      const assetImageIndex = buildAssetImageIndex(outDir, localeCfg.prefix);
      const absPathToDoc = new Map();
      const relDocPathToDoc = new Map();
      const docsBySlug = new Map();

      for (const doc of collectedDocs) {
        absPathToDoc.set(doc.absSource, doc);
        relDocPathToDoc.set(doc.relDocPath, doc);
        docsBySlug.set(doc.slug, doc);
      }

      // 1. Clean Markdown & emit per-page `<slug>.md`
      for (const doc of collectedDocs) {
        const htmlPath = slugToHtmlPath(outDir, doc.slug);
        let htmlRelativeImages = [];
        let headings = [];
        if (fs.existsSync(htmlPath)) {
          const html = fs.readFileSync(htmlPath, 'utf8');
          const mdHtml = extractMarkdownHtmlSlice(html);
          htmlRelativeImages = extractHtmlRelativeImages(
            mdHtml,
            localeCfg.prefix,
          );
          headings = extractHtmlHeadings(mdHtml);
        }

        const cleanBody = cleanMarkdownBody({
          doc,
          rawBody: doc.rawBody,
          allDocs: collectedDocs,
          absPathToDoc,
          relDocPathToDoc,
          htmlRelativeImages,
          assetImageIndex,
          outDir,
          siteDir,
          localeCfg,
        });

        doc.cleanBody = cleanBody;
        doc.headings =
          headings.length > 0
            ? headings
            : extractMarkdownHeadingsFallback(cleanBody);
        doc.charCount = cleanBody.length;
        doc.estimatedTokens = estimateTokens(cleanBody);

        const standaloneMd = buildStandaloneMarkdown(doc, cleanBody);
        ensureWriteFile(slugToMdPath(outDir, doc.slug), standaloneMd);
      }

      // 2. Emit per-column lightweight GEO indexes `<slug>.llms.txt`
      if (!columnGeoState) {
        columnGeoState = collectColumnGeoEntries(collectedDocs, localeCfg);
      }
      const columnIndexSummaries = [];
      for (const col of columnGeoState.columns) {
        const content = buildColumnLlmsTxt(col, {
          colById: columnGeoState.colById,
          colByDir: columnGeoState.colByDir,
          getDocStats: (doc) => ({
            headings: doc.headings || [],
            estimatedTokens:
              doc.estimatedTokens || estimateTokens(doc.cleanBody || doc.rawBody),
          }),
          localeCfg,
          versionLabel,
        });
        const relOut = `${col.slug.replace(/^\/+/, '')}.llms.txt`;
        ensureWriteFile(path.join(outDir, relOut), content);
        const totalTokens = col.articles.reduce(
          (sum, d) => sum + (d.estimatedTokens || 0),
          0,
        );
        columnIndexSummaries.push({
          id: col.id,
          title: col.title,
          shortLabel: col.shortLabel,
          description: col.description,
          url: col.llmsUrl,
          landingUrl: col.landingUrl,
          parentId: col.parentId,
          childIds: col.childIds,
          docCount: col.docCount,
          estimatedTokens: totalTokens,
          bytes: Buffer.byteLength(content, 'utf8'),
        });
      }

      // 3. Emit `llms.txt` (includes core column index directory & per-section `.llms.txt` pointers)
      const llmsTxt = buildLlmsTxt({
        allDocs: collectedDocs,
        docsBySlug,
        columnGeoState,
        columnIndexSummaries,
        localeCfg,
      });
      ensureWriteFile(path.join(outDir, 'llms.txt'), llmsTxt);

      // 4. Emit `search-index.json` (v1.0 contract for Agents & future MCP/Skill)
      const searchIndex = {
        schemaVersion: SCHEMA_VERSION,
        site: {
          title: localeCfg.siteTitle,
          url: localeCfg.origin,
          locale: localeCfg.id,
          language: localeCfg.htmlLang,
          version: versionLabel,
          llmsTxt: `${localeCfg.origin}/llms.txt`,
          alternateLocales: {
            [localeCfg.altLocale.id]: {
              url: localeCfg.altLocale.url,
              llmsTxt: localeCfg.altLocale.llmsTxt,
              searchIndex: localeCfg.altLocale.searchIndex,
            },
          },
          feeds: {
            atom: `${localeCfg.origin}/feed.xml`,
            json: `${localeCfg.origin}/feed.json`,
          },
          sourceRepo: SOURCE_REPO,
          skillsRepo: SKILLS_REPO,
          columnIndexes: columnIndexSummaries,
          generatedAt,
          totalDocuments: collectedDocs.length,
        },
        documents: collectedDocs.map((doc) => {
          const nearestColId = resolveDocNearestColumnId(
            doc,
            columnGeoState.colByDir,
          );
          const nearestCol = nearestColId
            ? columnGeoState.colById.get(nearestColId)
            : null;
          return {
            id: doc.id,
            slug: doc.slug,
            type: doc.type,
            locale: doc.locale,
            version: doc.version,
            title: doc.title,
            description: doc.description,
            url: doc.url,
            markdownUrl: doc.markdownUrl,
            section: doc.section,
            categoryPath: doc.categoryPath,
            columnLlmsUrl: nearestCol ? nearestCol.llmsUrl : null,
            keywords: doc.keywords,
            headings: doc.headings,
            publishedAt: doc.publishedAt,
            updatedAt: doc.updatedAt,
            charCount: doc.charCount,
            estimatedTokens: doc.estimatedTokens,
            hasMermaid: doc.hasMermaid,
            isCategoryIndex: doc.isCategoryIndex,
          };
        }),
      };
      ensureWriteFile(
        path.join(outDir, 'search-index.json'),
        `${JSON.stringify(searchIndex, null, 2)}\n`,
      );

      // 5. Emit `feed.xml` (Atom 1.0) & `feed.json` (JSON Feed 1.1)
      const sortedArticles = collectedDocs
        .filter((doc) => !doc.isCategoryIndex)
        .sort((a, b) => {
          const da = a.updatedAt || a.publishedAt || '';
          const db = b.updatedAt || b.publishedAt || '';
          if (db !== da) {
            return db.localeCompare(da);
          }
          return a.title.localeCompare(b.title, localeCfg.id);
        });

      ensureWriteFile(
        path.join(outDir, 'feed.xml'),
        buildAtomFeed(sortedArticles, generatedAt, localeCfg),
      );
      ensureWriteFile(
        path.join(outDir, 'feed.json'),
        `${JSON.stringify(buildJsonFeed(sortedArticles, localeCfg), null, 2)}\n`,
      );

      // 6. Emit BM25F sharded site search index & on-demand per-doc contexts under `search-data/`
      const searchPayload = buildSearchPayload({
        collectedDocs,
        columnGeoState,
        localeId: localeCfg.id,
        versionLabel,
        stripNowrapWrappersInLine,
      });
      ensureWriteFile(
        path.join(outDir, 'search-data', 'meta.json'),
        JSON.stringify(searchPayload.meta),
      );
      ensureWriteFile(
        path.join(outDir, 'search-data', 'vocab.json'),
        JSON.stringify(searchPayload.vocab),
      );
      for (let i = 0; i < searchPayload.postingsShards.length; i += 1) {
        ensureWriteFile(
          path.join(outDir, 'search-data', `postings-${i}.json`),
          JSON.stringify(searchPayload.postingsShards[i]),
        );
      }
      for (let i = 0; i < searchPayload.docSections.length; i += 1) {
        ensureWriteFile(
          path.join(outDir, 'search-data', 'docs', `${i}.json`),
          JSON.stringify(searchPayload.docSections[i]),
        );
      }

      console.log(
        `[ai-ready:${localeCfg.id}] Generated ${collectedDocs.length} .md files, ${columnIndexSummaries.length} column .llms.txt indexes, ${localeCfg.prefix}/llms.txt, ${localeCfg.prefix}/search-index.json, ${localeCfg.prefix}/search-data (${searchPayload.postingsShards.length} BM25F shards + ${searchPayload.docSections.length} per-doc contexts), ${localeCfg.prefix}/feed.xml, and ${localeCfg.prefix}/feed.json.`,
      );
    },
  };
}

module.exports = aiReadyPlugin;
