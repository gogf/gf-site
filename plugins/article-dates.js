const {execFileSync} = require('child_process');
const fs = require('fs');
const path = require('path');

const COMMIT_LINE = /^---([0-9a-f]{7,40})\t(\d{4}-\d{2}-\d{2}T[^\t]*)\t(.*)$/;

const EN_DOCS_PREFIX = 'i18n/en/docusaurus-plugin-content-docs/current/';

function shanghaiDay(isoOrMs) {
  const date =
    typeof isoOrMs === 'number' ? new Date(isoOrMs) : new Date(isoOrMs);
  if (Number.isNaN(date.getTime())) {
    return undefined;
  }
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function toPosix(filePath) {
  return filePath.split(path.sep).join('/').normalize('NFC');
}

function isArticlePath(filePath) {
  return filePath.endsWith('.md') || filePath.endsWith('.mdx');
}

function dayFromFrontMatter(value) {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime())
      ? undefined
      : value.toISOString().slice(0, 10);
  }
  if (typeof value === 'string') {
    const match = /^(\d{4}-\d{2}-\d{2})/.exec(value.trim());
    return match ? match[1] : undefined;
  }
  return undefined;
}

function parseFrontMatterMeta(content) {
  const normalized = content.replace(/^\uFEFF/, '');
  if (!normalized.startsWith('---')) {
    return {};
  }
  const end = normalized.indexOf('\n---', 3);
  if (end === -1) {
    return {};
  }
  const fm = normalized.slice(3, end);
  const dateMatch = /^date:\s*["']?(\d{4}-\d{2}-\d{2})/m.exec(fm);
  const lastUpdateMatch =
    /^last_update:\s*\r?\n(?:[ \t]+[^\r\n]+\r?\n)*?[ \t]+date:\s*["']?(\d{4}-\d{2}-\d{2})/m.exec(
      fm,
    );
  const slugMatch = /^slug:\s*["']?([^"'\r\n]+)["']?/m.exec(fm);
  const draftMatch = /^draft:\s*(true|false)\s*$/m.exec(fm);
  const unlistedMatch = /^unlisted:\s*(true|false)\s*$/m.exec(fm);
  return {
    date: dateMatch ? dateMatch[1] : undefined,
    lastUpdate: lastUpdateMatch ? lastUpdateMatch[1] : undefined,
    slug: slugMatch ? slugMatch[1].trim() : undefined,
    draft: draftMatch ? draftMatch[1] === 'true' : false,
    unlisted: unlistedMatch ? unlistedMatch[1] === 'true' : false,
  };
}

/**
 * `git log --name-status` is newest-first. Renames are followed so a moved
 * article keeps the dates of its earlier path. A pure rename (R100) does not
 * count as a content edit.
 */
function parseGitLog(output) {
  const dates = {};
  const ids = {};
  let current;

  function fileId(filePath) {
    return ids[filePath] || filePath;
  }

  function touch(filePath) {
    if (!current || !isArticlePath(filePath)) {
      return;
    }
    const normalized = filePath.normalize('NFC');
    const id = fileId(normalized);
    ids[normalized] = id;
    const existing = dates[id];
    if (!existing) {
      dates[id] = {
        updated: current.day,
        published: current.day,
      };
      return;
    }
    existing.published = current.day;
  }

  function linkRename(oldPath, newPath) {
    if (!isArticlePath(oldPath) && !isArticlePath(newPath)) {
      return;
    }
    const normOld = oldPath.normalize('NFC');
    const normNew = newPath.normalize('NFC');
    const id = fileId(normNew);
    ids[normNew] = id;
    ids[normOld] = id;
  }

  for (const rawLine of output.split('\n')) {
    const line = rawLine.replace(/\r$/, '');
    if (!line) {
      continue;
    }
    const commit = COMMIT_LINE.exec(line);
    if (commit) {
      const day = shanghaiDay(commit[2]);
      current = day ? {hash: commit[1], day} : undefined;
      continue;
    }
    if (!current) {
      continue;
    }
    const tab = line.indexOf('\t');
    if (tab <= 0) {
      continue;
    }
    const status = line.slice(0, tab);
    const rest = line.slice(tab + 1);
    const code = status[0];
    if (code === 'R' || code === 'C') {
      const split = rest.indexOf('\t');
      if (split === -1) {
        continue;
      }
      const oldPath = rest.slice(0, split);
      const newPath = rest.slice(split + 1);
      const identical = status.slice(1) === '100';
      if (code === 'C') {
        touch(newPath);
        continue;
      }
      if (!identical) {
        touch(newPath);
      }
      linkRename(oldPath, newPath);
      continue;
    }
    if (code === 'M' || code === 'A' || code === 'T') {
      touch(rest);
    }
  }

  return dates;
}

function stripFrontMatter(content) {
  const normalized = content.replace(/^\uFEFF/, '');
  if (!normalized.startsWith('---')) {
    return normalized;
  }
  const end = normalized.indexOf('\n---', 3);
  if (end === -1) {
    return normalized;
  }
  return normalized.slice(end + 4).replace(/^\r?\n/, '');
}

/**
 * A category landing is only a DocCardList (with optional heading/imports).
 * Pages with real explanatory prose plus a DocCardList keep full article schema.
 */
function isCategoryListMarkdown(content) {
  const body = stripFrontMatter(content).replace(/\r\n/g, '\n').trim();
  const withoutImport = body.replace(
    /^import\s+DocCardList\s+from\s+['"]@theme\/DocCardList['"];?[ \t]*(?:\n|$)/gm,
    '',
  );
  if (withoutImport === body && !/<DocCardList\b/.test(body)) {
    return false;
  }
  const rest = withoutImport.trim();
  if (!rest) {
    return false;
  }
  const card =
    '<DocCardList(?:\\s[^<>]*)?\\s*/>|<DocCardList(?:\\s[^<>]*)?\\s*>\\s*</DocCardList>';
  return new RegExp(`^(?:${card})(?:\\s*(?:${card}))*$`).test(rest);
}

function walkMarkdown(dir, files = []) {
  let entries;
  try {
    entries = fs.readdirSync(dir, {withFileTypes: true});
  } catch {
    return files;
  }
  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkMarkdown(full, files);
      continue;
    }
    if (entry.isFile() && /\.mdx?$/.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

function findCategoryListPages(siteDir, locale) {
  const listPages = {};
  const docsDir =
    locale === 'en'
      ? path.join(siteDir, EN_DOCS_PREFIX)
      : path.join(siteDir, 'docs');
  for (const file of walkMarkdown(docsDir, [])) {
    const content = fs.readFileSync(file, 'utf8');
    if (!isCategoryListMarkdown(content)) {
      continue;
    }
    const rel = toPosix(path.relative(siteDir, file));
    listPages[rel] = true;
  }
  return listPages;
}

let cachedSiteDir;
let cachedGitDates;

function loadArticleDates(siteDir) {
  if (cachedSiteDir === siteDir && cachedGitDates) {
    return cachedGitDates;
  }
  try {
    const output = execFileSync(
      'git',
      [
        '-c',
        'core.quotepath=false',
        'log',
        '--name-status',
        '--pretty=format:---%H%x09%cI%x09%s',
        '--',
        'docs',
        'i18n/en/docusaurus-plugin-content-docs/current',
      ],
      {
        cwd: siteDir,
        encoding: 'utf8',
        maxBuffer: 128 * 1024 * 1024,
      },
    );
    cachedSiteDir = siteDir;
    cachedGitDates = parseGitLog(output);
    return cachedGitDates;
  } catch (error) {
    console.warn(
      `[article-dates] Failed to read git history: ${
        error instanceof Error ? error.message : error
      }`,
    );
    return {};
  }
}

/**
 * Resolve canonical `{published, updated}` dates (YYYY-MM-DD) for a doc file.
 */
function resolveArticleDates(git, frontMatter = {}, docLastUpdatedAt) {
  const fmPublished = dayFromFrontMatter(frontMatter.date);
  const fmUpdated = dayFromFrontMatter(
    frontMatter.last_update && frontMatter.last_update.date,
  );
  const docusaurusUpdated =
    typeof docLastUpdatedAt === 'number'
      ? shanghaiDay(docLastUpdatedAt)
      : undefined;
  const gitPublished = git ? git.published : undefined;
  const gitUpdated = git ? git.updated : undefined;

  const updated = fmUpdated || gitUpdated || docusaurusUpdated || fmPublished;
  const published = fmPublished || gitPublished || updated;

  if (published && updated && published > updated) {
    return {published: updated, updated};
  }
  return {
    ...(published ? {published} : {}),
    ...(updated ? {updated} : {}),
  };
}

function normalizePermalink(slug, localePrefix = '') {
  if (!slug) {
    return undefined;
  }
  let clean = slug.trim();
  if (!clean.startsWith('/')) {
    clean = `/${clean}`;
  }
  if (clean.length > 1 && clean.endsWith('/')) {
    clean = clean.slice(0, -1);
  }
  if (!localePrefix) {
    return clean;
  }
  return clean === '/' ? localePrefix : `${localePrefix}${clean}`;
}

function fallbackSlugFromRel(relFromDocsRoot) {
  return `/${relFromDocsRoot.replace(/\.mdx?$/i, '')}`;
}

let cachedSitemapSiteDir;
let cachedSitemapMeta;

/**
 * Build permalink -> { published, updated } map across both `zh-Hans` and `en`
 * current docs so `sitemap.createSitemapItems` can populate real `lastmod` dates.
 */
function buildSitemapMetadata(siteDir) {
  if (cachedSitemapSiteDir === siteDir && cachedSitemapMeta) {
    return cachedSitemapMeta;
  }
  const gitDates = loadArticleDates(siteDir);
  const permalinkDates = new Map();

  const scanRoot = (rootDir, localePrefix) => {
    for (const file of walkMarkdown(rootDir, [])) {
      const relFromSite = toPosix(path.relative(siteDir, file));
      const relFromDocs = toPosix(path.relative(rootDir, file));
      const content = fs.readFileSync(file, 'utf8');
      const fm = parseFrontMatterMeta(content);
      if (fm.draft || fm.unlisted) {
        continue;
      }
      const rawSlug = fm.slug || fallbackSlugFromRel(relFromDocs);
      const permalink = normalizePermalink(rawSlug, localePrefix);
      if (!permalink) {
        continue;
      }
      const resolved = resolveArticleDates(gitDates[relFromSite], {
        date: fm.date,
        last_update: fm.lastUpdate ? {date: fm.lastUpdate} : undefined,
      });
      if (resolved.updated) {
        permalinkDates.set(permalink, resolved);
      }
    }
  };

  scanRoot(path.join(siteDir, 'docs'), '');
  scanRoot(path.join(siteDir, EN_DOCS_PREFIX), '/en');

  cachedSitemapSiteDir = siteDir;
  cachedSitemapMeta = {permalinkDates};
  return cachedSitemapMeta;
}

function articleDatesPlugin(context) {
  const locale = context.i18n?.currentLocale || 'zh-Hans';
  const expectedPrefix = locale === 'en' ? EN_DOCS_PREFIX : 'docs/';

  return {
    name: 'article-dates',
    getPathsToWatch() {
      return [path.join(context.siteDir, 'plugins/article-dates.js')];
    },
    async loadContent() {
      const allDates = loadArticleDates(context.siteDir);
      const scopedDates = {};
      for (const [relPath, entry] of Object.entries(allDates)) {
        if (relPath.startsWith(expectedPrefix)) {
          scopedDates[relPath] = entry;
        }
      }
      return {
        dates: scopedDates,
        listPages: findCategoryListPages(context.siteDir, locale),
      };
    },
    async contentLoaded({content, actions}) {
      actions.setGlobalData(content);
    },
  };
}

module.exports = articleDatesPlugin;
module.exports.parseGitLog = parseGitLog;
module.exports.shanghaiDay = shanghaiDay;
module.exports.isCategoryListMarkdown = isCategoryListMarkdown;
module.exports.findCategoryListPages = findCategoryListPages;
module.exports.loadArticleDates = loadArticleDates;
module.exports.resolveArticleDates = resolveArticleDates;
module.exports.buildSitemapMetadata = buildSitemapMetadata;
