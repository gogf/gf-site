const fs = require('fs');
const path = require('path');

const CURATED_LEXICON_PATH = path.resolve(
  __dirname,
  '../src/data/search-lexicon.json',
);

const PURE_CJK_WORD_RE = /^[\u3400-\u9fff\uf900-\ufaff]{2,8}$/;
const CJK_RUN_RE = /[\u3400-\u9fff\uf900-\ufaff]+/g;
const VALID_SYNONYM_TERM_RE =
  /^(?:[\u3400-\u9fff\uf900-\ufaff]|[a-z0-9_./+#-]| )+$/;
const PURE_PUNCT_OR_DIGIT_RE = /^[\d_./+# -]+$/;

// Reject grammatical glue clauses when auto-extracting domain words from keywords/prose
const INNER_GLUE_RE = /[的了与和及或把被将从之其等]/;
const EDGE_GLUE_RE =
  /^(?:对|为|到|从|由|向|以|于|而|但|并|且|如|若|则|是|已|可|能|将|被|把|让|随|随着|通过|使用|进行|支持|同时|高频|周期性|在(?!线))|(?:对|为|到|从|由|向|以|于|而|但|并|且|如|若|则|是|在|中|了|的)$/;

const GENERIC_STOP_TERMS = new Set([
  '文章', '文档', '博客', '笔记', '实践', '实战', '原理', '详解', '指南',
  '对比', '区别', '总结', '介绍', '分析', '设计', '实现', '配置', '部署',
  '安装', '使用', '方法', '问题', '解决', '方案', '技巧', '经验', '目录',
  '索引', '参考', '示例', '案例', '教程', '入门', '进阶', '基础', '核心',
  '常用', '常见', '主要', '一般', '通常', '如何', '怎么', '什么', '为什么',
  '支持', '工具', '系统', '平台', '服务', '模块', '组件', '功能', '特性',
  '能力', '方式', '模式', '流程', '步骤', '阶段', '策略', '机制', '架构',
  '模型', '数据', '计算', '网络', '存储', '节点', '集群', '容器', '镜像',
]);

// High-frequency grammatical/meta stopwords forbidden inside curated synonymGroups
const SYNONYM_STOPWORDS = new Set([
  '一个', '没有', '自己', '可以', '进行', '通过', '使用', '需要', '实现',
  '支持', '如何', '怎么', '怎样', '什么', '为什么', '为何', '哪些', '是否',
  '能否', '请问', '关于', '以及', '或者', '如果', '因为', '所以', '但是',
  '不过', '虽然', '已经', '还是', '不仅', '同时', '通常', '一般', '主要',
  '常见', '如下', '所示', '我们', '他们', '它们', '这个', '那个', '这些',
  '那些', '其中', '之间', '之后', '之前', '一种', '一些', '所有', '每个',
  '很多', '非常', '比较', '更加', '直接', '文章', '文档', '博客', '笔记',
  '介绍', '详解', '指南', '总结', '方法', '问题', '方案',
  'the', 'an', 'and', 'or', 'of', 'to', 'in', 'for', 'on', 'with', 'as',
  'by', 'at', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'it',
  'its', 'this', 'that', 'these', 'those', 'from', 'not', 'no', 'can',
  'could', 'will', 'would', 'should', 'has', 'have', 'had', 'do', 'does',
  'did', 'if', 'then', 'else', 'when', 'where', 'which', 'who', 'what',
  'why', 'how', 'all', 'any', 'each', 'more', 'most', 'some', 'such',
  'only', 'into', 'out', 'up', 'down', 'over', 'under', 'use', 'used',
  'using', 'via', 'about',
]);

const MAX_SYNONYM_GROUP_SIZE = 8;

function makePairKey(a, b) {
  const x = normalizeSynonymTerm(a);
  const y = normalizeSynonymTerm(b);
  return x < y ? `${x}\0${y}` : `${y}\0${x}`;
}

function normalizeSynonymTerm(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function isCleanAutoDomainWord(word) {
  if (!PURE_CJK_WORD_RE.test(word)) {
    return false;
  }
  if (INNER_GLUE_RE.test(word) || EDGE_GLUE_RE.test(word)) {
    return false;
  }
  if (GENERIC_STOP_TERMS.has(word)) {
    return false;
  }
  return true;
}

function extractCjkDomainWordsFromText(text, targetSet) {
  const str = String(text || '').trim();
  if (!str) {
    return;
  }
  for (const m of str.matchAll(CJK_RUN_RE)) {
    const seg = m[0];
    if (isCleanAutoDomainWord(seg)) {
      targetSet.add(seg);
    }
  }
}

/**
 * Strictly validate and normalize the curated `src/data/search-lexicon.json` config.
 * Throws descriptive errors on any schema, term-quality, or conflict violation.
 */
function validateAndNormalizeLexiconConfig(config) {
  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    throw new Error('search-lexicon.json: root must be a JSON object');
  }
  if (!Array.isArray(config.baseDomainWords)) {
    throw new Error('search-lexicon.json: `baseDomainWords` must be an array');
  }
  if (!Array.isArray(config.synonymGroups)) {
    throw new Error('search-lexicon.json: `synonymGroups` must be an array');
  }
  if (
    config.ignoredSynonymPairs !== undefined &&
    !Array.isArray(config.ignoredSynonymPairs)
  ) {
    throw new Error(
      'search-lexicon.json: `ignoredSynonymPairs` must be an array when present',
    );
  }

  const baseDomainWords = [];
  const baseSeen = new Set();
  for (const raw of config.baseDomainWords) {
    const w = String(raw || '').trim();
    if (!w) {
      continue;
    }
    if (!PURE_CJK_WORD_RE.test(w)) {
      throw new Error(
        `search-lexicon.json: baseDomainWord "${w}" must be a 2-8 char pure CJK term (no whitespace/ASCII)`,
      );
    }
    if (!baseSeen.has(w)) {
      baseSeen.add(w);
      baseDomainWords.push(w);
    }
  }

  const synonymGroups = [];
  const seenGroupSigs = new Set();
  const knownSynonymPairs = new Set();

  for (let i = 0; i < config.synonymGroups.length; i += 1) {
    const group = config.synonymGroups[i];
    if (!Array.isArray(group)) {
      throw new Error(`search-lexicon.json: synonymGroups[${i}] must be an array`);
    }
    const cleaned = [];
    const seen = new Set();
    for (const raw of group) {
      const term = normalizeSynonymTerm(raw);
      if (!term) {
        continue;
      }
      if (term.length < 2 || term.length > 36) {
        throw new Error(
          `search-lexicon.json: synonymGroups[${i}] term "${term}" must be 2-36 chars`,
        );
      }
      if (!VALID_SYNONYM_TERM_RE.test(term) || PURE_PUNCT_OR_DIGIT_RE.test(term)) {
        throw new Error(
          `search-lexicon.json: synonymGroups[${i}] contains invalid term "${term}"`,
        );
      }
      if (term.split(' ').length > 3) {
        throw new Error(
          `search-lexicon.json: synonymGroups[${i}] term "${term}" has too many words (max 3)`,
        );
      }
      if (SYNONYM_STOPWORDS.has(term)) {
        throw new Error(
          `search-lexicon.json: synonymGroups[${i}] contains stopword "${term}"`,
        );
      }
      if (!seen.has(term)) {
        seen.add(term);
        cleaned.push(term);
      }
    }
    if (cleaned.length < 2) {
      throw new Error(
        `search-lexicon.json: synonymGroups[${i}] must contain at least 2 distinct terms`,
      );
    }
    if (cleaned.length > MAX_SYNONYM_GROUP_SIZE) {
      throw new Error(
        `search-lexicon.json: synonymGroups[${i}] exceeds max size (${MAX_SYNONYM_GROUP_SIZE})`,
      );
    }
    const groupSig = [...cleaned].sort().join('\0');
    if (seenGroupSigs.has(groupSig)) {
      throw new Error(
        `search-lexicon.json: duplicate synonymGroups entry [${cleaned.join(', ')}]`,
      );
    }
    seenGroupSigs.add(groupSig);
    synonymGroups.push(cleaned);

    for (let a = 0; a < cleaned.length; a += 1) {
      for (let b = a + 1; b < cleaned.length; b += 1) {
        knownSynonymPairs.add(makePairKey(cleaned[a], cleaned[b]));
      }
    }
  }

  const ignoredSynonymPairs = [];
  const ignoredPairKeys = new Set();
  for (let i = 0; i < (config.ignoredSynonymPairs || []).length; i += 1) {
    const pair = config.ignoredSynonymPairs[i];
    if (!Array.isArray(pair) || pair.length !== 2) {
      throw new Error(
        `search-lexicon.json: ignoredSynonymPairs[${i}] must be a 2-element array`,
      );
    }
    const a = normalizeSynonymTerm(pair[0]);
    const b = normalizeSynonymTerm(pair[1]);
    if (a.length < 2 || b.length < 2 || a === b) {
      throw new Error(
        `search-lexicon.json: ignoredSynonymPairs[${i}] contains invalid pair [${pair[0]}, ${pair[1]}]`,
      );
    }
    const key = makePairKey(a, b);
    if (knownSynonymPairs.has(key)) {
      throw new Error(
        `search-lexicon.json: pair ["${a}", "${b}"] conflicts between synonymGroups and ignoredSynonymPairs`,
      );
    }
    if (!ignoredPairKeys.has(key)) {
      ignoredPairKeys.add(key);
      ignoredSynonymPairs.push([a, b]);
    }
  }

  return {
    description:
      typeof config.description === 'string' ? config.description : '',
    baseDomainWords,
    synonymGroups,
    ignoredSynonymPairs,
    knownSynonymPairs,
    ignoredPairKeys,
  };
}

function loadCuratedLexicon(lexiconPath = CURATED_LEXICON_PATH) {
  if (!fs.existsSync(lexiconPath)) {
    throw new Error(`Missing lexicon config: ${lexiconPath}`);
  }
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(lexiconPath, 'utf8'));
  } catch (err) {
    throw new Error(`Invalid JSON in ${lexiconPath}: ${err.message}`);
  }
  return validateAndNormalizeLexiconConfig(parsed);
}

/**
 * Dynamically synthesize the full compile-time search lexicon in memory from:
 * - Curated `src/data/search-lexicon.json` (`baseDomainWords` + `synonymGroups`)
 * - All current public docs' `categoryPath` & `frontmatter.keywords` collected during build
 */
function buildRuntimeSearchLexicon(
  collectedDocs = [],
  lexiconPath = CURATED_LEXICON_PATH,
) {
  const {baseDomainWords, synonymGroups} = loadCuratedLexicon(lexiconPath);

  const synonymCjkWords = new Set();
  for (const group of synonymGroups) {
    for (const term of group) {
      for (const m of term.matchAll(CJK_RUN_RE)) {
        if (PURE_CJK_WORD_RE.test(m[0])) {
          synonymCjkWords.add(m[0]);
        }
      }
    }
  }

  const autoDomainWords = new Set();
  for (const doc of collectedDocs || []) {
    if (Array.isArray(doc.categoryPath)) {
      for (const seg of doc.categoryPath) {
        extractCjkDomainWordsFromText(seg, autoDomainWords);
      }
    }
    if (Array.isArray(doc.keywords)) {
      for (const kw of doc.keywords) {
        extractCjkDomainWordsFromText(kw, autoDomainWords);
      }
    }
  }

  const merged = new Set([
    ...baseDomainWords,
    ...synonymCjkWords,
    ...autoDomainWords,
  ]);
  const domainWords = [...merged].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

  return {
    domainWords,
    synonymGroups,
    stats: {
      baseDomainWordCount: baseDomainWords.length,
      autoDomainWordCount: domainWords.length - baseDomainWords.length,
      domainWordCount: domainWords.length,
      synonymGroupCount: synonymGroups.length,
    },
  };
}

module.exports = {
  CURATED_LEXICON_PATH,
  PURE_CJK_WORD_RE,
  CJK_RUN_RE,
  INNER_GLUE_RE,
  EDGE_GLUE_RE,
  GENERIC_STOP_TERMS,
  SYNONYM_STOPWORDS,
  MAX_SYNONYM_GROUP_SIZE,
  makePairKey,
  normalizeSynonymTerm,
  isCleanAutoDomainWord,
  extractCjkDomainWordsFromText,
  validateAndNormalizeLexiconConfig,
  loadCuratedLexicon,
  buildRuntimeSearchLexicon,
};
