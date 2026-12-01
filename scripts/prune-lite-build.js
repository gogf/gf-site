#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const BUILD_DIR = path.join(ROOT_DIR, 'build');
const MARKDOWN_PREFIX = '/markdown/';
const TEXT_EXTENSIONS = new Set(['.html', '.md', '.js', '.css', '.json', '.xml', '.txt', '.map']);
const MAX_SCAN_BYTES = 20 * 1024 * 1024;
const REF_RE = /\/markdown\/[^\s"'<>()]+/g;

function walk(dir) {
  if (!fs.existsSync(dir)) {
    return [];
  }
  const files = [];
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walk(full));
    } else if (entry.isFile()) {
      files.push(full);
    }
  }
  return files;
}

function refToRelative(raw) {
  let value = raw.replace(/[),.;\]}]+$/, '');
  const cut = value.search(/[?#]/);
  if (cut !== -1) {
    value = value.slice(0, cut);
  }
  try {
    value = decodeURIComponent(value);
  } catch {
    // keep the raw value
  }
  return value.slice(MARKDOWN_PREFIX.length);
}

function emptyDirsUnder(dir) {
  const result = [];
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    if (entry.isDirectory()) {
      const full = path.join(dir, entry.name);
      result.push(...emptyDirsUnder(full), full);
    }
  }
  return result;
}

function findMarkdownDirs(dir) {
  if (!fs.existsSync(dir)) {
    return [];
  }
  const result = [];
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    if (!entry.isDirectory()) {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.name === 'markdown') {
      result.push(full);
      continue;
    }
    result.push(...findMarkdownDirs(full));
  }
  return result;
}

function pruneLocale(localeRoot, markdownDir, localeRoots) {
  const markdownRoot = markdownDir + path.sep;
  const referenced = new Set();
  for (const file of walk(localeRoot)) {
    if (file.startsWith(markdownRoot)) {
      continue;
    }
    if (
      localeRoots.some(
        (root) =>
          root !== localeRoot &&
          root.startsWith(localeRoot + path.sep) &&
          file.startsWith(root + path.sep),
      )
    ) {
      continue;
    }
    if (!TEXT_EXTENSIONS.has(path.extname(file).toLowerCase())) {
      continue;
    }
    const stat = fs.statSync(file);
    if (stat.size > MAX_SCAN_BYTES) {
      continue;
    }
    const text = fs.readFileSync(file, 'utf8');
    for (const match of text.matchAll(REF_RE)) {
      const rel = refToRelative(match[0]);
      if (!rel || path.isAbsolute(rel) || rel.split(/[\\/]/).includes('..')) {
        continue;
      }
      referenced.add(path.normalize(rel));
    }
  }

  let kept = 0;
  let removed = 0;
  let bytesRemoved = 0;
  for (const file of walk(markdownDir)) {
    const rel = path.relative(markdownDir, file);
    if (referenced.has(rel)) {
      kept += 1;
      continue;
    }
    bytesRemoved += fs.statSync(file).size;
    fs.unlinkSync(file);
    removed += 1;
  }

  for (const dir of emptyDirsUnder(markdownDir).reverse()) {
    if (fs.readdirSync(dir).length === 0) {
      fs.rmdirSync(dir);
    }
  }

  return {
    label: path.relative(ROOT_DIR, markdownDir),
    referenced: referenced.size,
    kept,
    removed,
    bytesRemoved,
  };
}

function main() {
  if (!fs.existsSync(BUILD_DIR)) {
    console.error('[prune-lite-build] build/ not found. Run make build-lite first.');
    process.exit(1);
  }
  const markdownDirs = findMarkdownDirs(BUILD_DIR);
  if (markdownDirs.length === 0) {
    console.log('[prune-lite-build] no build/**/markdown found; nothing to prune.');
    return;
  }

  const localeRoots = markdownDirs.map((dir) => path.dirname(dir));
  for (const markdownDir of markdownDirs) {
    const result = pruneLocale(path.dirname(markdownDir), markdownDir, localeRoots);
    console.log(
      `[prune-lite-build] ${result.label}: referenced ${result.referenced}, kept ${result.kept}, removed ${result.removed} files (${(result.bytesRemoved / 1048576).toFixed(1)} MB).`,
    );
  }
}

main();
