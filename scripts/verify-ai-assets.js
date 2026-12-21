#!/usr/bin/env node
/**
 * Post-build verification for AI Agent optimization assets in `build/` (both
 * `zh-Hans` at `/` and `en` at `/en/`).
 * Fails with non-zero exit code if any guardrail is violated.
 */
const fs = require('fs');
const path = require('path');

const SITE_URL = 'https://goframe.org';
const ROOT_DIR = path.resolve(__dirname, '..');
const BUILD_DIR = path.join(ROOT_DIR, 'build');

const LOCALES = [
  {
    id: 'zh-Hans',
    htmlLang: 'zh-Hans',
    prefix: '',
    outDir: BUILD_DIR,
    origin: SITE_URL,
  },
  {
    id: 'en',
    htmlLang: 'en-US',
    prefix: '/en',
    outDir: path.join(BUILD_DIR, 'en'),
    origin: `${SITE_URL}/en`,
  },
];

const errors = [];
const warnings = [];

function fail(message) {
  errors.push(message);
}

function warn(message) {
  warnings.push(message);
}

function assert(condition, message) {
  if (!condition) {
    fail(message);
  }
}

function urlToBuildFile(rawUrl) {
  let pathname;
  try {
    const u = new URL(rawUrl);
    if (u.origin !== SITE_URL) {
      return null;
    }
    pathname = u.pathname;
  } catch {
    return null;
  }
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    decoded = pathname;
  }
  const rel = decoded.replace(/^\/+/, '');
  if (!rel) {
    return path.join(BUILD_DIR, 'index.html');
  }
  const exact = path.join(BUILD_DIR, rel);
  if (fs.existsSync(exact) && fs.statSync(exact).isFile()) {
    return exact;
  }
  const withHtml = path.join(BUILD_DIR, `${rel}.html`);
  if (fs.existsSync(withHtml) && fs.statSync(withHtml).isFile()) {
    return withHtml;
  }
  const withIndex = path.join(BUILD_DIR, rel, 'index.html');
  if (fs.existsSync(withIndex) && fs.statSync(withIndex).isFile()) {
    return withIndex;
  }
  return null;
}

function slugToHtmlPath(outDir, slug) {
  const rel = slug.replace(/^\/+/, '');
  if (!rel) {
    return path.join(outDir, 'index.html');
  }
  const flat = path.join(outDir, `${rel}.html`);
  if (fs.existsSync(flat)) {
    return flat;
  }
  return path.join(outDir, rel, 'index.html');
}

function slugToMdPath(outDir, slug) {
  const rel = slug.replace(/^\/+/, '');
  if (!rel) {
    return path.join(outDir, 'index.md');
  }
  return path.join(outDir, `${rel}.md`);
}

function stripFrontMatter(raw) {
  if (!raw.startsWith('---')) {
    return raw;
  }
  const end = raw.indexOf('\n---', 3);
  return end === -1 ? raw : raw.slice(end + 4);
}

function checkOutsideCodeFences(markdown, callback) {
  let fence = null;
  const lines = markdown.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const m = /^\s*(`{3,}|~{3,})/.exec(line);
    if (m) {
      const marker = m[1][0];
      const len = m[1].length;
      if (!fence) {
        fence = {marker, len};
      } else if (fence.marker === marker && len >= fence.len) {
        fence = null;
      }
      continue;
    }
    if (!fence) {
      callback(line, i + 1);
    }
  }
}

function extractLdJsonBlocks(html) {
  const blocks = [];
  const re =
    /<script\b[^>]*type=(?:"application\/ld\+json"|'application\/ld\+json'|application\/ld\+json)[^>]*>([\s\S]*?)<\/script>/gi;
  for (const m of html.matchAll(re)) {
    blocks.push(m[1]);
  }
  return blocks;
}

function verifyLocale(locale) {
  const tag = `[${locale.id}]`;
  const requiredFiles = [
    'llms.txt',
    'search-index.json',
    'feed.xml',
    'feed.json',
    'sitemap.xml',
    'index.html',
  ];
  for (const rel of requiredFiles) {
    const full = path.join(locale.outDir, rel);
    assert(
      fs.existsSync(full),
      `${tag} Missing required build artifact: ${path.relative(ROOT_DIR, full)}`,
    );
  }
  if (
    !fs.existsSync(path.join(locale.outDir, 'llms.txt')) ||
    !fs.existsSync(path.join(locale.outDir, 'search-index.json'))
  ) {
    return null;
  }

  const llmsTxt = fs.readFileSync(path.join(locale.outDir, 'llms.txt'), 'utf8');
  const searchIndex = JSON.parse(
    fs.readFileSync(path.join(locale.outDir, 'search-index.json'), 'utf8'),
  );
  const feedXml = fs.readFileSync(path.join(locale.outDir, 'feed.xml'), 'utf8');
  const feedJson = JSON.parse(
    fs.readFileSync(path.join(locale.outDir, 'feed.json'), 'utf8'),
  );
  const sitemapXml = fs.readFileSync(
    path.join(locale.outDir, 'sitemap.xml'),
    'utf8',
  );
  const homeHtml = fs.readFileSync(
    path.join(locale.outDir, 'index.html'),
    'utf8',
  );

  // 1. Contract checks
  assert(
    searchIndex.schemaVersion === '1.0',
    `${tag} search-index.json missing schemaVersion "1.0"`,
  );
  assert(
    searchIndex.site?.locale === locale.id,
    `${tag} search-index.json site.locale mismatch: ${searchIndex.site?.locale}`,
  );
  assert(
    searchIndex.site?.language === locale.htmlLang,
    `${tag} search-index.json site.language mismatch: ${searchIndex.site?.language}`,
  );
  assert(
    Array.isArray(searchIndex.documents) && searchIndex.documents.length >= 650,
    `${tag} Unexpected search-index.json document count: ${searchIndex.documents?.length}`,
  );
  assert(
    feedXml.startsWith('<?xml version="1.0"') &&
      feedXml.includes('<feed xmlns="http://www.w3.org/2005/Atom"') &&
      feedXml.includes('<entry>'),
    `${tag} feed.xml is not a valid Atom feed`,
  );
  assert(
    feedJson.version === 'https://jsonfeed.org/version/1.1' &&
      Array.isArray(feedJson.items) &&
      feedJson.items.length >= 600,
    `${tag} feed.json invalid or incomplete (${feedJson.items?.length} items)`,
  );

  // Ensure deprecated fixed topic bundles directory is not emitted
  assert(
    !fs.existsSync(path.join(locale.outDir, 'llms')),
    `${tag} Unexpected legacy llms/ topic bundles directory found in build output`,
  );

  // Verify per-column lightweight `.llms.txt` indexes
  const columnIndexes = searchIndex.site?.columnIndexes;
  assert(
    Array.isArray(columnIndexes) && columnIndexes.length >= 100,
    `${tag} Expected >= 100 column .llms.txt indexes, got ${columnIndexes?.length}`,
  );
  let columnLlmsLinkCount = 0;
  let columnLlmsBroken = 0;
  for (const colIdx of columnIndexes || []) {
    assert(
      typeof colIdx.url === 'string' && colIdx.url.endsWith('.llms.txt'),
      `${tag} Invalid column index URL: ${colIdx.url}`,
    );
    const f = urlToBuildFile(colIdx.url);
    assert(Boolean(f), `${tag} Column .llms.txt missing on disk: ${colIdx.url}`);
    if (f) {
      const content = fs.readFileSync(f, 'utf8');
      assert(content.trim().length > 0, `${tag} Empty column index: ${colIdx.url}`);
      assert(
        !content.includes(
          '================================================================================',
        ),
        `${tag} Column index unexpectedly contains full-text bundle separator: ${colIdx.url}`,
      );
      for (const m of content.matchAll(/\]\((https:\/\/goframe\.org[^)\s]+)\)/g)) {
        columnLlmsLinkCount += 1;
        if (!urlToBuildFile(m[1])) {
          columnLlmsBroken += 1;
          if (columnLlmsBroken <= 15) {
            fail(`${tag} Broken internal link in ${colIdx.id}.llms.txt: ${m[1]}`);
          }
        }
      }
    }
  }

  // Verify core sections appear in llms.txt
  const requiredHeadings =
    locale.id === 'en'
      ? ['## Quick Start', '## Core Components', '## Web Server', '## Components', '## Optional']
      : ['## 快速开始', '## 核心组件', '## WEB 服务开发', '## 组件列表', '## Optional'];
  for (const heading of requiredHeadings) {
    assert(
      llmsTxt.includes(heading),
      `${tag} llms.txt missing expected section heading: ${heading}`,
    );
  }

  // 2. Verify all internal links in llms.txt resolve on disk
  let llmsLinkCount = 0;
  let llmsBroken = 0;
  for (const m of llmsTxt.matchAll(/\]\((https:\/\/goframe\.org[^)\s]+)\)/g)) {
    llmsLinkCount += 1;
    const resolved = urlToBuildFile(m[1]);
    if (!resolved) {
      llmsBroken += 1;
      if (llmsBroken <= 15) {
        fail(`${tag} Broken internal link in llms.txt: ${m[1]}`);
      }
    }
  }
  assert(
    llmsLinkCount >= 600,
    `${tag} llms.txt link count unexpectedly low: ${llmsLinkCount}`,
  );

  // 3. Verify homepage HTML metadata & JSON-LD
  const langRe = new RegExp(
    `<html\\b[^>]*\\blang=(?:"${locale.htmlLang}"|'${locale.htmlLang}'|${locale.htmlLang})\\b`,
    'i',
  );
  assert(langRe.test(homeHtml), `${tag} Homepage HTML lang is not ${locale.htmlLang}`);
  assert(
    homeHtml.includes(`${locale.origin}/llms.txt`),
    `${tag} Homepage missing llms.txt alternate link`,
  );
  assert(
    homeHtml.includes(`${locale.origin}/feed.xml`) &&
      homeHtml.includes(`${locale.origin}/feed.json`),
    `${tag} Homepage missing feed.xml / feed.json alternate links`,
  );
  const homeLd = extractLdJsonBlocks(homeHtml);
  assert(homeLd.length >= 1, `${tag} Homepage missing JSON-LD structured data`);
  for (const raw of homeLd) {
    try {
      JSON.parse(raw);
    } catch (err) {
      fail(`${tag} Invalid JSON-LD on homepage: ${err.message}`);
    }
  }

  // 4. Verify every public current doc's .md mirror, images, HTML metadata, JSON-LD, Mermaid SSR
  let mdChecked = 0;
  let jsonLdChecked = 0;
  let mermaidDocsChecked = 0;
  let relImgErrors = 0;
  let brokenSiteImgErrors = 0;
  const sizeComparisons = [];

  for (const doc of searchIndex.documents) {
    assert(
      Boolean(
        doc.id &&
          doc.slug &&
          doc.url &&
          doc.markdownUrl &&
          typeof doc.estimatedTokens === 'number',
      ),
      `${tag} Document missing required schema fields: ${doc.slug || doc.title}`,
    );

    const mdPath = slugToMdPath(locale.outDir, doc.slug);
    if (!fs.existsSync(mdPath)) {
      fail(`${tag} Missing .md mirror: ${path.relative(ROOT_DIR, mdPath)}`);
      continue;
    }
    mdChecked += 1;
    const mdRaw = fs.readFileSync(mdPath, 'utf8');
    const mdBody = stripFrontMatter(mdRaw);
    assert(mdBody.trim().length > 0, `${tag} Empty .md mirror body: ${doc.slug}.md`);

    checkOutsideCodeFences(mdBody, (line, lineNo) => {
      if (/^\s*import\s+.+from\s+['"](?:@theme\/|@site\/|@docusaurus\/)/.test(line)) {
        fail(`${tag} Unstripped MDX import in ${doc.slug}.md:${lineNo}`);
      }
      if (/<DocCardList\b|<Tabs\b|<TabItem\b|<img\b/i.test(line)) {
        fail(`${tag} Unexpanded MDX/HTML tag in ${doc.slug}.md:${lineNo} -> ${line.trim().slice(0, 80)}`);
      }
      const lineOutsideInlineCode = line.replace(/(`+)(?!`)[^\n]*?\1/g, '');
      if (/<NW(?:\s|>)|<span\s+style=\{\{\s*whiteSpace:\s*['"]nowrap['"]\s*\}\}/.test(lineOutsideInlineCode)) {
        fail(`${tag} Unstripped MDX nowrap tag in ${doc.slug}.md:${lineNo}`);
      }
      for (const im of line.matchAll(
        /!\[[^\]]*\]\((<[^>]+>|[^)\s]+)(?:\s+"[^"]*")?\)/g,
      )) {
        const target = im[1].replace(/^<|>$/g, '').trim();
        if (!/^https?:\/\//i.test(target)) {
          relImgErrors += 1;
          if (relImgErrors <= 15) {
            fail(`${tag} Relative image URL remaining in ${doc.slug}.md:${lineNo} -> ${target}`);
          }
        } else if (target.startsWith(`${SITE_URL}/`)) {
          const resolved = urlToBuildFile(target);
          if (!resolved) {
            brokenSiteImgErrors += 1;
            if (brokenSiteImgErrors <= 15) {
              fail(`${tag} Broken site image URL in ${doc.slug}.md:${lineNo} -> ${target}`);
            }
          }
        }
      }
    });

    const htmlPath = slugToHtmlPath(locale.outDir, doc.slug);
    if (!fs.existsSync(htmlPath)) {
      fail(`${tag} Missing built HTML for public doc: ${doc.slug}`);
      continue;
    }
    const html = fs.readFileSync(htmlPath, 'utf8');
    assert(
      langRe.test(html),
      `${tag} HTML lang is not ${locale.htmlLang} on ${doc.slug}`,
    );
    assert(
      /type=(?:"text\/markdown"|'text\/markdown'|text\/markdown)/i.test(html),
      `${tag} Missing <link rel="alternate" type="text/markdown"> on ${doc.slug}`,
    );
    assert(
      typeof doc.columnLlmsUrl === 'string' &&
        doc.columnLlmsUrl.endsWith('.llms.txt'),
      `${tag} Missing columnLlmsUrl in search-index.json for ${doc.slug}`,
    );
    assert(
      html.includes('data-copy-markdown-widget'),
      `${tag} Missing CopyMarkdownButton widget on ${doc.slug}`,
    );
    assert(
      html.includes('data-column-geo-widget'),
      `${tag} Missing ColumnGeoButton widget on ${doc.slug}`,
    );
    if (doc.columnLlmsUrl) {
      assert(
        html.includes(doc.columnLlmsUrl),
        `${tag} Missing column .llms.txt alternate link in HTML on ${doc.slug}`,
      );
    }

    if (!doc.isCategoryIndex) {
      const ldBlocks = extractLdJsonBlocks(html);
      assert(ldBlocks.length >= 1, `${tag} Missing JSON-LD structured data on ${doc.slug}`);
      let foundArticleSchema = false;
      for (const rawJson of ldBlocks) {
        try {
          const parsed = JSON.parse(rawJson);
          if (parsed['@type'] === 'TechArticle') {
            foundArticleSchema = true;
            assert(
              parsed.inLanguage === locale.htmlLang,
              `${tag} JSON-LD inLanguage != ${locale.htmlLang} on ${doc.slug}`,
            );
            assert(
              Boolean(parsed.author && parsed.author.name),
              `${tag} JSON-LD missing author on ${doc.slug}`,
            );
          }
        } catch (err) {
          fail(`${tag} Invalid JSON-LD syntax on ${doc.slug}: ${err.message}`);
        }
      }
      assert(
        foundArticleSchema,
        `${tag} JSON-LD missing TechArticle schema on ${doc.slug}`,
      );
      jsonLdChecked += 1;
    }

    if (doc.hasMermaid) {
      mermaidDocsChecked += 1;
      assert(
        html.includes('data-mermaid-source'),
        `${tag} Mermaid SSR fallback missing in static HTML: ${doc.slug}`,
      );
    }

    if (!doc.isCategoryIndex && doc.charCount > 6000) {
      const htmlBytes = Buffer.byteLength(html, 'utf8');
      const mdBytes = Buffer.byteLength(mdRaw, 'utf8');
      sizeComparisons.push({
        slug: `${locale.prefix}${doc.slug}`,
        htmlBytes,
        mdBytes,
        reductionPct: ((1 - mdBytes / htmlBytes) * 100).toFixed(1),
      });
    }
  }

  // 4.5 Verify representative category landing pages render card-level GEO badges
  for (const catSlug of ['/docs/web', '/docs/core', '/docs/core/gdb']) {
    const catHtmlPath = slugToHtmlPath(locale.outDir, catSlug);
    if (fs.existsSync(catHtmlPath)) {
      const catHtml = fs.readFileSync(catHtmlPath, 'utf8');
      assert(
        catHtml.includes('data-card-geo-badge'),
        `${tag} Missing DocCard GeoPill badge on category page ${catSlug}`,
      );
    }
  }

  // 5. Verify historical version pages do NOT emit broken .md/.llms.txt alternate links or GEO widgets
  const legacySample = path.join(locale.outDir, '2.9.x/quick/install.html');
  if (fs.existsSync(legacySample)) {
    const legacyHtml = fs.readFileSync(legacySample, 'utf8');
    assert(
      !/type=(?:"text\/markdown"|'text\/markdown'|text\/markdown)/i.test(legacyHtml),
      `${tag} Historical version page unexpectedly exposes text/markdown alternate: 2.9.x/quick/install.html`,
    );
    assert(
      !legacyHtml.includes('data-copy-markdown-widget'),
      `${tag} Historical version page unexpectedly renders CopyMarkdownButton: 2.9.x/quick/install.html`,
    );
    assert(
      !legacyHtml.includes('data-column-geo-widget'),
      `${tag} Historical version page unexpectedly renders ColumnGeoButton: 2.9.x/quick/install.html`,
    );
    assert(
      !/\.llms\.txt/i.test(legacyHtml),
      `${tag} Historical version page unexpectedly exposes .llms.txt link: 2.9.x/quick/install.html`,
    );
  } else {
    warn(`${tag} Historical version sample not found (skipped): ${path.relative(ROOT_DIR, legacySample)}`);
  }

  // 6. Sitemap checks
  const sitemapLastmods = [
    ...sitemapXml.matchAll(/<lastmod>([^<]+)<\/lastmod>/g),
  ].map((m) => m[1]);
  assert(
    sitemapLastmods.length >= 600,
    `${tag} Sitemap lastmod count unexpectedly low: ${sitemapLastmods.length}`,
  );
  assert(
    !sitemapXml.includes(`<loc>${locale.origin}/search</loc>`),
    `${tag} Sitemap should exclude /search page`,
  );

  return {
    locale: locale.id,
    mdChecked,
    jsonLdChecked,
    mermaidDocsChecked,
    llmsLinkCount,
    llmsBytes: Buffer.byteLength(llmsTxt, 'utf8'),
    columnIndexCount: (columnIndexes || []).length,
    columnLlmsLinkCount,
    sitemapLastmods: sitemapLastmods.length,
    sizeComparisons,
  };
}

function main() {
  assert(
    fs.existsSync(BUILD_DIR),
    'build/ directory does not exist. Run `yarn build` or `make build` first.',
  );
  if (errors.length > 0) {
    reportAndExit();
  }

  // Verify robots.txt
  const robotsPath = path.join(BUILD_DIR, 'robots.txt');
  assert(fs.existsSync(robotsPath), 'Missing required build artifact: build/robots.txt');
  if (fs.existsSync(robotsPath)) {
    const robotsTxt = fs.readFileSync(robotsPath, 'utf8');
    for (const requiredDirective of [
      'Disallow: /search',
      'Disallow: /en/search',
      'User-agent: OAI-SearchBot',
      'User-agent: Claude-SearchBot',
      'User-agent: GPTBot',
      'User-agent: ClaudeBot',
      'User-agent: PerplexityBot',
      'User-agent: Google-Extended',
      'Sitemap: https://goframe.org/sitemap.xml',
      'Sitemap: https://goframe.org/en/sitemap.xml',
    ]) {
      assert(
        robotsTxt.includes(requiredDirective),
        `build/robots.txt missing expected directive: ${requiredDirective}`,
      );
    }
  }

  const summaries = [];
  for (const locale of LOCALES) {
    const result = verifyLocale(locale);
    if (result) {
      summaries.push(result);
    }
  }

  console.log('\n=== GoFrame Site AI Assets Verification Summary ===');
  for (const s of summaries) {
    console.log(`\nLocale: ${s.locale}`);
    console.log(`  Public documents verified (.md): ${s.mdChecked}`);
    console.log(`  Article JSON-LD pages verified:  ${s.jsonLdChecked}`);
    console.log(`  Mermaid SSR docs verified:       ${s.mermaidDocsChecked}`);
    console.log(
      `  llms.txt links / size:           ${s.llmsLinkCount} links (${(s.llmsBytes / 1024).toFixed(1)} KB)`,
    );
    console.log(
      `  Column .llms.txt verified:       ${s.columnIndexCount} files (${s.columnLlmsLinkCount} links)`,
    );
    console.log(`  Sitemap lastmod entries:         ${s.sitemapLastmods}`);
    if (s.sizeComparisons.length > 0) {
      const top3 = s.sizeComparisons
        .sort((a, b) => b.htmlBytes - a.htmlBytes)
        .slice(0, 3);
      console.log('  Sample HTML vs .md byte savings:');
      for (const item of top3) {
        console.log(
          `    ${item.slug}: HTML ${(item.htmlBytes / 1024).toFixed(1)} KB -> MD ${(item.mdBytes / 1024).toFixed(1)} KB (-${item.reductionPct}%)`,
        );
      }
    }
  }

  reportAndExit();
}

function reportAndExit() {
  if (warnings.length > 0) {
    console.warn(`\nWarnings (${warnings.length}):`);
    for (const w of warnings) {
      console.warn(`  [WARN] ${w}`);
    }
  }
  if (errors.length > 0) {
    console.error(`\nVerification FAILED with ${errors.length} error(s):`);
    for (const e of errors.slice(0, 40)) {
      console.error(`  [FAIL] ${e}`);
    }
    if (errors.length > 40) {
      console.error(`  ... and ${errors.length - 40} more error(s).`);
    }
    process.exit(1);
  }
  console.log('\n[PASS] All GoFrame Site AI Agent asset guardrails verified successfully!');
}

main();
