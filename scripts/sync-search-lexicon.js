#!/usr/bin/env node
/**
 * Search lexicon validation, bilingual synonym candidate discovery, and AI-assisted
 * maintenance for `src/data/search-lexicon.json`.
 *
 * Architecture:
 * - `src/data/search-lexicon.json` (git-tracked):
 *     Curated `baseDomainWords`, `synonymGroups`, and `ignoredSynonymPairs`.
 * - Full-site CJK `domainWords` (compile-time, never committed):
 *     Dynamically aggregated in memory by `plugins/search-lexicon.js` during
 *     Docusaurus build/dev from `search-lexicon.json` + all current public docs'
 *     `frontmatter.keywords` & `categoryPath`.
 * - `temp/search-synonym-candidates.json` (gitignored):
 *     Unreviewed bilingual parenthetical synonym candidates (`df >= 2`) extracted
 *     from current Chinese docs prose for AI curation.
 *
 * Usage:
 *   node scripts/sync-search-lexicon.js [--show-candidates] [--check]
 *   node scripts/sync-search-lexicon.js --ai [--tool=claude|codex] [--model=<name>] [--dry-run] [--best-effort]
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const {spawnSync} = require('child_process');
const {
  CURATED_LEXICON_PATH,
  PURE_CJK_WORD_RE,
  CJK_RUN_RE,
  INNER_GLUE_RE,
  EDGE_GLUE_RE,
  GENERIC_STOP_TERMS,
  MAX_SYNONYM_GROUP_SIZE,
  makePairKey,
  normalizeSynonymTerm,
  extractCjkDomainWordsFromText,
  validateAndNormalizeLexiconConfig,
  loadCuratedLexicon,
} = require('../plugins/search-lexicon');

let yamlLib = null;
try {
  // eslint-disable-next-line global-require
  yamlLib = require('js-yaml');
} catch {
  yamlLib = null;
}

const ROOT_DIR = path.resolve(__dirname, '..');
const DOCS_DIR = path.join(ROOT_DIR, 'docs');
const CANDIDATES_REPORT_PATH = path.join(
  ROOT_DIR,
  'temp/search-synonym-candidates.json',
);

const DEFAULT_DESCRIPTION =
  'Authoritative GoFrame search lexicon config: curated base domain words, high-precision bilingual/technical synonym groups, and ignored false-positive pairs (maintained via `make sync-search`). The full CJK runtime segmentation dictionary is dynamically synthesized in memory during build by `plugins/search-lexicon.js` from all public docs\' frontmatter.keywords and section names.';

// Parenthetical bilingual term extraction patterns
const RE_EN_PAREN_ZH =
  /(?<![A-Za-z0-9_/-])([A-Za-z0-9][A-Za-z0-9._+/-]{1,18})\s*[（(]([^（）()\n]{2,70})[)）]/g;
const RE_BOUNDED_ZH_PAREN_EN =
  /(?:^|[\s，。、；：！？·—\-/|"「『【*`])([\u3400-\u9fff]{2,8})\s*[（(]([^（）()\n]{2,70})[)）]/gm;

function toPosix(p) {
  return p.split(path.sep).join('/');
}

function stripNumberPrefix(seg) {
  return String(seg || '').replace(/^\d+[-_.\s]+/, '').trim();
}

function walkMarkdown(dir, out = []) {
  if (!fs.existsSync(dir)) {
    return out;
  }
  const entries = fs.readdirSync(dir, {withFileTypes: true});
  for (const entry of entries) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkMarkdown(full, out);
    } else if (entry.isFile() && /\.mdx?$/i.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

function fallbackParseFrontMatter(fmText) {
  const result = {};
  if (/^\s*draft\s*:\s*true\b/m.test(fmText)) {
    result.draft = true;
  }
  if (/^\s*unlisted\s*:\s*true\b/m.test(fmText)) {
    result.unlisted = true;
  }
  const inlineKw = /^keywords\s*:\s*\[([^\]]*)\]/m.exec(fmText);
  if (inlineKw) {
    result.keywords = inlineKw[1]
      .split(',')
      .map((s) => s.trim().replace(/^["']|["']$/g, ''))
      .filter(Boolean);
    return result;
  }
  const multiKw = /^keywords\s*:\s*\r?\n((?:[ \t]+-[^\r\n]+\r?\n?)+)/m.exec(fmText);
  if (multiKw) {
    result.keywords = multiKw[1]
      .split(/\r?\n/)
      .map((line) =>
        line
          .replace(/^[ \t]+-\s*/, '')
          .trim()
          .replace(/^["']|["']$/g, ''),
      )
      .filter(Boolean);
    return result;
  }
  const scalarKw = /^keywords\s*:\s*["']?([^"'\r\n]+)["']?/m.exec(fmText);
  if (scalarKw) {
    result.keywords = scalarKw[1]
      .split(/[,，]/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return result;
}

function parseMarkdownFile(raw) {
  const normalized = String(raw || '').replace(/^\uFEFF/, '');
  if (!normalized.startsWith('---')) {
    return {frontMatter: {}, body: normalized};
  }
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(normalized);
  if (!match) {
    return {frontMatter: {}, body: normalized};
  }
  const fmText = match[1];
  const body = normalized.slice(match[0].length);
  let frontMatter = {};
  if (yamlLib) {
    try {
      const parsed = yamlLib.load(fmText);
      if (parsed && typeof parsed === 'object') {
        frontMatter = parsed;
      }
    } catch {
      frontMatter = fallbackParseFrontMatter(fmText);
    }
  } else {
    frontMatter = fallbackParseFrontMatter(fmText);
  }
  return {frontMatter, body};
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

function isValidCandidateEn(raw) {
  const en = normalizeSynonymTerm(raw);
  if (en.length < 2 || en.length > 24) {
    return null;
  }
  if (!/[a-z]/.test(en)) {
    return null;
  }
  if (
    /^v?\d+(?:\.\d+)*$/.test(en) ||
    /^\d+(?:gb|mb|kb|tb|pb|ms|us|ns|s|w|kw|mw|g|m|k|h|b|p|t|x)$/i.test(en) ||
    /\.(?:io|com|cn|org|net|ai|dev|md|yaml|yml|json|go|py|sh|ts|js)$/.test(en) ||
    en.includes('/')
  ) {
    return null;
  }
  if (en.split(' ').length > 2) {
    return null;
  }
  return en;
}

function isValidCandidateZh(raw) {
  const zh = String(raw || '').trim();
  if (!PURE_CJK_WORD_RE.test(zh)) {
    return null;
  }
  if (INNER_GLUE_RE.test(zh) || EDGE_GLUE_RE.test(zh)) {
    return null;
  }
  if (GENERIC_STOP_TERMS.has(zh)) {
    return null;
  }
  return zh;
}

function scanCorpus(knownSynonymPairs, ignoredPairKeys) {
  const allFiles = walkMarkdown(DOCS_DIR).sort();

  const keywordDomainWords = new Set();
  const categoryDomainWords = new Set();
  const candidateStats = new Map();

  let scannedArticleCount = 0;

  const recordCandidate = (enRaw, zhRaw, relPath, docSeen) => {
    const en = isValidCandidateEn(enRaw);
    const zh = isValidCandidateZh(zhRaw);
    if (!en || !zh) {
      return;
    }
    const pKey = makePairKey(en, zh);
    if (knownSynonymPairs.has(pKey) || ignoredPairKeys.has(pKey)) {
      return;
    }
    let entry = candidateStats.get(pKey);
    if (!entry) {
      entry = {en, zh, df: 0, tf: 0, samples: []};
      candidateStats.set(pKey, entry);
    }
    entry.tf += 1;
    if (!docSeen.has(pKey)) {
      docSeen.add(pKey);
      entry.df += 1;
      if (entry.samples.length < 3) {
        entry.samples.push(path.basename(relPath));
      }
    }
  };

  for (const absPath of allFiles) {
    const rel = toPosix(path.relative(ROOT_DIR, absPath));
    const raw = fs.readFileSync(absPath, 'utf8');
    const {frontMatter, body} = parseMarkdownFile(raw);

    if (frontMatter.draft === true || frontMatter.unlisted === true) {
      continue;
    }
    scannedArticleCount += 1;

    const relDir = toPosix(path.dirname(rel));
    if (relDir.startsWith('docs/')) {
      const segments = relDir
        .replace(/^docs\/?/, '')
        .split('/')
        .filter(Boolean);
      for (const seg of segments) {
        extractCjkDomainWordsFromText(stripNumberPrefix(seg), categoryDomainWords);
      }
    }

    const keywords = normalizeKeywords(frontMatter.keywords);
    for (const kw of keywords) {
      extractCjkDomainWordsFromText(kw, keywordDomainWords);
    }

    const cleanBody = body
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/~~~[\s\S]*?~~~/g, ' ')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

    const docSeen = new Set();

    for (const m of cleanBody.matchAll(RE_BOUNDED_ZH_PAREN_EN)) {
      const zh = m[1];
      const inner = m[2].replace(/[`*]/g, '').trim();
      if (/^[A-Za-z0-9][A-Za-z0-9 ._+/#-]{1,22}$/.test(inner)) {
        recordCandidate(inner, zh, rel, docSeen);
      } else {
        const parts = inner
          .split(/[，,;；、]/)
          .map((s) => s.trim())
          .filter(Boolean);
        const last = parts[parts.length - 1];
        if (
          last &&
          /^[A-Za-z0-9][A-Za-z0-9._+-]{1,14}$/.test(last) &&
          /[A-Z]/.test(last)
        ) {
          recordCandidate(last, zh, rel, docSeen);
        }
      }
    }

    for (const m of cleanBody.matchAll(RE_EN_PAREN_ZH)) {
      const en = m[1];
      const inner = m[2].replace(/[`*]/g, '').trim();
      if (PURE_CJK_WORD_RE.test(inner)) {
        recordCandidate(en, inner, rel, docSeen);
      } else {
        const parts = inner
          .split(/[，,;；、]/)
          .map((s) => s.trim())
          .filter(Boolean);
        const last = parts[parts.length - 1];
        if (last && PURE_CJK_WORD_RE.test(last)) {
          recordCandidate(en, last, rel, docSeen);
        }
      }
    }
  }

  const candidates = [...candidateStats.values()]
    .filter((item) => item.df >= 2)
    .sort((a, b) => b.df - a.df || b.tf - a.tf || a.en.localeCompare(b.en));

  return {
    scannedArticleCount,
    keywordDomainWords,
    categoryDomainWords,
    candidates,
  };
}

function writeIfChanged(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), {recursive: true});
  if (fs.existsSync(filePath)) {
    const existing = fs.readFileSync(filePath, 'utf8');
    if (existing === content) {
      return false;
    }
  }
  fs.writeFileSync(filePath, content, 'utf8');
  return true;
}

function formatLexiconJson(config) {
  const description = config.description || DEFAULT_DESCRIPTION;
  const formatStringArray = (items) =>
    items.map((item) => `    ${JSON.stringify(item)}`).join(',\n');
  const formatTupleArray = (rows) =>
    rows
      .map((row) => `    [${row.map((cell) => JSON.stringify(cell)).join(', ')}]`)
      .join(',\n');

  const lines = [
    '{',
    `  "description": ${JSON.stringify(description)},`,
    '  "baseDomainWords": [',
    formatStringArray(config.baseDomainWords),
    '  ],',
    '  "synonymGroups": [',
    formatTupleArray(config.synonymGroups),
    '  ],',
    '  "ignoredSynonymPairs": [',
    formatTupleArray(config.ignoredSynonymPairs),
    '  ]',
    '}',
    '',
  ];
  return lines.join('\n');
}

function parseArgs(argv) {
  const opts = {
    showCandidates: false,
    checkOnly: false,
    runAi: false,
    dryRun: false,
    bestEffort: false,
    tool: (process.env.AI_TOOL || '').trim(),
    model: (process.env.AI_MODEL || '').trim(),
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--show-candidates') {
      opts.showCandidates = true;
    } else if (arg === '--check') {
      opts.checkOnly = true;
    } else if (arg === '--ai') {
      opts.runAi = true;
    } else if (arg === '--dry-run') {
      opts.dryRun = true;
    } else if (arg === '--best-effort') {
      opts.bestEffort = true;
    } else if (arg.startsWith('--tool=')) {
      opts.tool = arg.slice('--tool='.length).trim();
    } else if (arg === '--tool' && argv[i + 1]) {
      opts.tool = argv[i + 1].trim();
      i += 1;
    } else if (arg.startsWith('--model=')) {
      opts.model = arg.slice('--model='.length).trim();
    } else if (arg === '--model' && argv[i + 1]) {
      opts.model = argv[i + 1].trim();
      i += 1;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  if (!opts.tool) {
    opts.tool = 'claude';
  }
  if (!opts.model && opts.tool === 'codex') {
    opts.model = 'gpt-5.4';
  }
  if (opts.tool !== 'claude' && opts.tool !== 'codex') {
    throw new Error(
      `Unsupported AI tool "${opts.tool}". Supported tools: claude, codex`,
    );
  }
  return opts;
}

function buildAiCurationInput(curated, candidates) {
  const indexedGroups = curated.synonymGroups.map((group, index) => ({
    index,
    terms: group,
  }));

  return [
    'You maintain the search synonym lexicon (`src/data/search-lexicon.json`) for the official GoFrame documentation website (goframe.org), focused on Go (Golang) modular enterprise application framework components: g/gdb ORM, ghttp Web Server & Strict Routing, gvalid validation, gcfg config, glog logging, gerror/gcode, gconv, gcache/gredis, gtrace/OpenTelemetry, gmetric, gRPC/microservices, gf CLI code generation, and AI coding skills.',
    '',
    'Task: Classify EVERY unreviewed bilingual synonym candidate below into an additive JSON patch.',
    '',
    'Strict curation rules:',
    '1. Every candidate `{en, zh}` MUST be handled by exactly one of: `merges`, `newGroups`, or `ignore`.',
    '2. **Merge first**: If `en` or `zh` already belongs to an existing `synonymGroups[index]`, add the new equivalent term(s) via `merges` using that `groupIndex` instead of creating a duplicate group. Keep each group <= 8 terms.',
    '3. **High precision only**: Only add to `merges` or `newGroups` when `en` and `zh` are genuinely equivalent technical concepts in the GoFrame / Go engineering domain.',
    '4. **Reject noisy/broad/ambiguous pairs via `ignore`**:',
    '   - Generic everyday words or doc annotations (`deprecated/废弃`, `option/选项`, `argument/参数`, `false/默认关闭`).',
    '   - Partial/contextual glosses where one side is much broader than the other (`gclient/客户端`, `g.log/单例名称`).',
    '5. All terms MUST be lowercase, trimmed, 2-36 chars, no stopwords. Never delete existing entries.',
    '6. `addBaseDomainWords` is optional and usually empty `[]`; only add 2-8 char pure CJK technical compounds if critical.',
    '',
    'Output ONLY a single raw JSON object (no markdown fences, no commentary) matching this exact schema:',
    '{',
    '  "merges": [{"groupIndex": 0, "add": ["term"], "reason": "short reason"}],',
    '  "newGroups": [{"terms": ["en term", "中文术语"], "reason": "short reason"}],',
    '  "ignore": [{"pair": ["en term", "中文词"], "reason": "short reason"}],',
    '  "addBaseDomainWords": []',
    '}',
    '',
    'Existing synonymGroups:',
    JSON.stringify(indexedGroups, null, 2),
    '',
    'Unreviewed bilingual synonym candidates to classify:',
    JSON.stringify(candidates, null, 2),
  ].join('\n');
}

function extractJsonObject(rawOutput) {
  const trimmed = String(rawOutput || '').trim();
  if (!trimmed) {
    throw new Error('AI tool returned empty output');
  }
  try {
    return JSON.parse(trimmed);
  } catch {
    // Try fenced code block
  }
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed);
  if (fenced) {
    try {
      return JSON.parse(fenced[1].trim());
    } catch {
      // Fall through to brace scan
    }
  }
  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start !== -1 && end > start) {
    return JSON.parse(trimmed.slice(start, end + 1));
  }
  throw new Error('Could not parse JSON object from AI output');
}

function invokeAiCurator(tool, model, stdinPayload) {
  const shortInstruction =
    'Read the task and JSON inputs from stdin. Output ONLY the requested raw JSON object with no markdown fences or extra text.';

  if (tool === 'claude') {
    const args = ['-p', shortInstruction];
    if (model) {
      args.push('--model', model);
    }
    const res = spawnSync('claude', args, {
      input: stdinPayload,
      encoding: 'utf8',
      timeout: 120000,
      maxBuffer: 4 * 1024 * 1024,
    });
    if (res.error) {
      throw new Error(`Failed to invoke claude: ${res.error.message}`);
    }
    if (res.status !== 0) {
      const stderr = (res.stderr || res.stdout || '').trim().slice(-400);
      throw new Error(`claude exited with code ${res.status}: ${stderr}`);
    }
    return extractJsonObject(res.stdout);
  }

  // codex
  const tmpOut = path.join(
    os.tmpdir(),
    `gf-site-lexicon-${process.pid}-${Date.now()}.json`,
  );
  try {
    const args = [
      'exec',
      '--sandbox',
      'read-only',
      '--color',
      'never',
      '-o',
      tmpOut,
    ];
    if (model) {
      args.push('--model', model);
    }
    args.push(shortInstruction);

    const res = spawnSync('codex', args, {
      input: stdinPayload,
      encoding: 'utf8',
      timeout: 180000,
      maxBuffer: 4 * 1024 * 1024,
    });
    if (res.error) {
      throw new Error(`Failed to invoke codex: ${res.error.message}`);
    }
    if (res.status !== 0) {
      const stderr = (res.stderr || res.stdout || '').trim().slice(-400);
      throw new Error(`codex exited with code ${res.status}: ${stderr}`);
    }
    const rawText = fs.existsSync(tmpOut)
      ? fs.readFileSync(tmpOut, 'utf8')
      : res.stdout;
    return extractJsonObject(rawText);
  } finally {
    if (fs.existsSync(tmpOut)) {
      fs.unlinkSync(tmpOut);
    }
  }
}

function applyAiPatch(curated, patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
    throw new Error('AI patch must be a JSON object');
  }

  const nextBaseDomainWords = [...curated.baseDomainWords];
  const nextSynonymGroups = curated.synonymGroups.map((group) => [...group]);
  const nextIgnoredPairs = curated.ignoredSynonymPairs.map((pair) => [...pair]);

  const summary = {
    merged: [],
    addedGroups: [],
    ignored: [],
    addedBaseWords: [],
  };

  // 1. Apply merges onto existing synonymGroups
  for (const item of Array.isArray(patch.merges) ? patch.merges : []) {
    const idx = Number(item?.groupIndex);
    const additions = Array.isArray(item?.add) ? item.add : [];
    if (!Number.isInteger(idx) || idx < 0 || idx >= nextSynonymGroups.length) {
      throw new Error(`AI patch invalid merges.groupIndex: ${item?.groupIndex}`);
    }
    const group = nextSynonymGroups[idx];
    const addedHere = [];
    for (const rawTerm of additions) {
      const term = normalizeSynonymTerm(rawTerm);
      if (!term || group.includes(term)) {
        continue;
      }
      if (group.length >= MAX_SYNONYM_GROUP_SIZE) {
        continue;
      }
      group.push(term);
      addedHere.push(term);
    }
    if (addedHere.length > 0) {
      summary.merged.push({
        groupIndex: idx,
        added: addedHere,
        group: [...group],
        reason: item.reason || '',
      });
    }
  }

  // 2. Apply newGroups
  const existingGroupSigs = new Set(
    nextSynonymGroups.map((g) => [...g].sort().join('\0')),
  );
  for (const item of Array.isArray(patch.newGroups) ? patch.newGroups : []) {
    const rawTerms = Array.isArray(item)
      ? item
      : Array.isArray(item?.terms)
        ? item.terms
        : [];
    const cleaned = Array.from(
      new Set(rawTerms.map(normalizeSynonymTerm).filter(Boolean)),
    );
    if (cleaned.length < 2) {
      continue;
    }
    const sig = [...cleaned].sort().join('\0');
    if (existingGroupSigs.has(sig)) {
      continue;
    }
    existingGroupSigs.add(sig);
    nextSynonymGroups.push(cleaned);
    summary.addedGroups.push({
      terms: cleaned,
      reason: item?.reason || '',
    });
  }

  // Build pair set from updated synonymGroups to detect conflicts cleanly
  const updatedSynonymPairKeys = new Set();
  for (const group of nextSynonymGroups) {
    for (let a = 0; a < group.length; a += 1) {
      for (let b = a + 1; b < group.length; b += 1) {
        updatedSynonymPairKeys.add(makePairKey(group[a], group[b]));
      }
    }
  }

  // 3. Apply ignoredSynonymPairs
  const existingIgnoredKeys = new Set(
    nextIgnoredPairs.map(([a, b]) => makePairKey(a, b)),
  );
  for (const item of Array.isArray(patch.ignore) ? patch.ignore : []) {
    const rawPair = Array.isArray(item)
      ? item
      : Array.isArray(item?.pair)
        ? item.pair
        : [];
    if (rawPair.length !== 2) {
      continue;
    }
    const a = normalizeSynonymTerm(rawPair[0]);
    const b = normalizeSynonymTerm(rawPair[1]);
    if (a.length < 2 || b.length < 2 || a === b) {
      continue;
    }
    const key = makePairKey(a, b);
    if (updatedSynonymPairKeys.has(key)) {
      throw new Error(
        `AI patch conflict: ["${a}", "${b}"] placed in both synonymGroups and ignore`,
      );
    }
    if (!existingIgnoredKeys.has(key)) {
      existingIgnoredKeys.add(key);
      nextIgnoredPairs.push([a, b]);
      summary.ignored.push({
        pair: [a, b],
        reason: item?.reason || '',
      });
    }
  }

  // 4. Optional baseDomainWords additions
  const existingBase = new Set(nextBaseDomainWords);
  for (const rawWord of Array.isArray(patch.addBaseDomainWords)
    ? patch.addBaseDomainWords
    : []) {
    const w = String(rawWord || '').trim();
    if (PURE_CJK_WORD_RE.test(w) && !existingBase.has(w)) {
      existingBase.add(w);
      nextBaseDomainWords.push(w);
      summary.addedBaseWords.push(w);
    }
  }

  // 5. Full strict guardrail validation before returning
  const validated = validateAndNormalizeLexiconConfig({
    description: curated.description || DEFAULT_DESCRIPTION,
    baseDomainWords: nextBaseDomainWords,
    synonymGroups: nextSynonymGroups,
    ignoredSynonymPairs: nextIgnoredPairs,
  });

  // Safety invariant: additive curation must never shrink existing config
  if (validated.baseDomainWords.length < curated.baseDomainWords.length) {
    throw new Error('Safety check failed: baseDomainWords shrank');
  }
  if (validated.synonymGroups.length < curated.synonymGroups.length) {
    throw new Error('Safety check failed: synonymGroups shrank');
  }
  if (validated.ignoredSynonymPairs.length < curated.ignoredSynonymPairs.length) {
    throw new Error('Safety check failed: ignoredSynonymPairs shrank');
  }

  return {validated, summary};
}

function writeCandidatesReport(candidates) {
  const candidatesPayload = {
    note: 'Unreviewed bilingual synonym candidates (df >= 2). Run `make sync-search` to classify and merge them into src/data/search-lexicon.json.',
    count: candidates.length,
    candidates,
  };
  writeIfChanged(
    CANDIDATES_REPORT_PATH,
    `${JSON.stringify(candidatesPayload, null, 2)}\n`,
  );
}

function computeDynamicDomainCount(curated, scanResult) {
  const synonymCjkWords = new Set();
  for (const group of curated.synonymGroups) {
    for (const term of group) {
      for (const m of term.matchAll(CJK_RUN_RE)) {
        if (PURE_CJK_WORD_RE.test(m[0])) {
          synonymCjkWords.add(m[0]);
        }
      }
    }
  }
  const merged = new Set([
    ...curated.baseDomainWords,
    ...synonymCjkWords,
    ...scanResult.categoryDomainWords,
    ...scanResult.keywordDomainWords,
  ]);
  return merged.size;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  let curated = loadCuratedLexicon(CURATED_LEXICON_PATH);

  if (opts.checkOnly) {
    console.log(
      `[search-lexicon] OK: ${curated.baseDomainWords.length} base domain words, ${curated.synonymGroups.length} synonym groups, ${curated.ignoredSynonymPairs.length} ignored pairs.`,
    );
    return;
  }

  let scan = scanCorpus(curated.knownSynonymPairs, curated.ignoredPairKeys);
  writeCandidatesReport(scan.candidates);

  if (opts.runAi) {
    if (scan.candidates.length === 0) {
      const totalDomainWords = computeDynamicDomainCount(curated, scan);
      console.log(
        `[search-lexicon] No unreviewed synonym candidates (${scan.scannedArticleCount} docs, ${totalDomainWords} runtime domain words, ${curated.synonymGroups.length} synonym groups); skipping AI maintenance.`,
      );
      return;
    }

    console.log(
      `[search-lexicon] Found ${scan.candidates.length} unreviewed candidate(s); invoking AI curator (tool: ${opts.tool}, model: ${opts.model || 'default'})...`,
    );

    try {
      const stdinPayload = buildAiCurationInput(curated, scan.candidates);
      const patch = invokeAiCurator(opts.tool, opts.model, stdinPayload);
      const {validated, summary} = applyAiPatch(curated, patch);

      const changedCount =
        summary.merged.length +
        summary.addedGroups.length +
        summary.ignored.length +
        summary.addedBaseWords.length;

      if (opts.dryRun) {
        console.log('[search-lexicon] Dry-run validated patch summary:');
        console.log(JSON.stringify(summary, null, 2));
        return;
      }

      if (changedCount > 0) {
        const formatted = formatLexiconJson(validated);
        writeIfChanged(CURATED_LEXICON_PATH, formatted);
        curated = loadCuratedLexicon(CURATED_LEXICON_PATH);
        scan = scanCorpus(curated.knownSynonymPairs, curated.ignoredPairKeys);
        writeCandidatesReport(scan.candidates);
      }

      console.log(
        `[search-lexicon] AI maintenance applied: merged=${summary.merged.length}, newGroups=${summary.addedGroups.length}, ignored=${summary.ignored.length}, addedBaseWords=${summary.addedBaseWords.length}; remaining candidates=${scan.candidates.length}.`,
      );
      return;
    } catch (err) {
      if (opts.bestEffort) {
        console.warn(
          `[search-lexicon] AI maintenance skipped (best-effort): ${err.message}`,
        );
        return;
      }
      throw err;
    }
  }

  const totalDomainWords = computeDynamicDomainCount(curated, scan);
  console.log(
    `[search-lexicon] Validated ${curated.baseDomainWords.length} base domain words (${totalDomainWords} runtime words across ${scan.scannedArticleCount} docs), ${curated.synonymGroups.length} synonym groups, ${curated.ignoredSynonymPairs.length} ignored pairs, ${scan.candidates.length} unreviewed candidate(s).`,
  );

  if (opts.showCandidates && scan.candidates.length > 0) {
    console.log('\nUnreviewed bilingual synonym candidates (df >= 2):');
    for (const item of scan.candidates) {
      console.log(
        `  - ${item.en} <-> ${item.zh} (df=${item.df}, tf=${item.tf}; samples: ${item.samples.join(', ')})`,
      );
    }
  }
}

try {
  main();
} catch (err) {
  console.error(`[search-lexicon] ERROR: ${err.message}`);
  process.exit(1);
}
