/**
 * Remark plugin: automatically marks short label/badge/unit columns in
 * Markdown tables with `table-col-nowrap` so authors do not have to manually
 * wrap cells with `<span style={{whiteSpace: 'nowrap'}}>` or `<NW>`.
 *
 * Design guardrails:
 * 1. Measures each cell's longest single line (splitting on `<br/>` / breaks)
 *    in CJK-equivalent width units so multi-line `<br/>` labels stay eligible
 *    while long prose / URL / metric-name columns are never forced onto one line.
 * 2. Skips columns containing images, `<wbr/>` break hints, or explicit
 *    partial-line nowrap wrappers (respecting author-chosen wrap boundaries).
 * 3. Skips tables inside `.table-scroll` containers (which manage their own
 *    explicit column widths and horizontal scroll).
 * 4. Enforces a table-wide nowrap width budget based on the number of
 *    wrappable columns so prose columns always keep comfortable reading room.
 */

const DEFAULT_OPTIONS = {
  // Maximum single-line visual width (in CJK-equivalent em units) for a column
  // to qualify as a short unwrapped column.
  maxColWidth: 13,
  // Tighter cap for non-first columns in dense (6+ column) tables.
  denseOtherColMaxWidth: 11,
  // Approximate horizontal cell padding overhead per column (in CJK units).
  cellPaddingUnits: 2.0,
  // Maximum total width when every column in a table is short.
  allShortMaxTotalUnits: 44,
  // CSS class attached to auto-selected th / td cells.
  className: 'table-col-nowrap',
};

function charVisualWidth(ch) {
  const cp = ch.codePointAt(0);
  if (cp <= 0x7f) {
    return ch === ' ' || ch === '\t' ? 0.35 : 0.55;
  }
  if (
    (cp >= 0x2e80 && cp <= 0x9fff) || // CJK Unified / Radicals
    (cp >= 0xf900 && cp <= 0xfaff) || // CJK Compatibility Ideographs
    (cp >= 0xfe30 && cp <= 0xfe4f) || // CJK Compatibility Forms
    (cp >= 0xff00 && cp <= 0xffef) || // Halfwidth and Fullwidth Forms
    (cp >= 0x3000 && cp <= 0x303f) || // CJK Symbols and Punctuation
    cp >= 0x1f000 // Emoji / supplemental pictographs
  ) {
    return 1.0;
  }
  return 0.85;
}

function stringVisualWidth(str) {
  let width = 0;
  for (const ch of str) {
    width += charVisualWidth(ch);
  }
  return width;
}

function getJsxAttrString(node, attrName) {
  if (!Array.isArray(node.attributes)) {
    return null;
  }
  for (const attr of node.attributes) {
    if (attr.type === 'mdxJsxAttribute' && attr.name === attrName) {
      if (typeof attr.value === 'string') {
        return attr.value;
      }
      if (attr.value && typeof attr.value.value === 'string') {
        return attr.value.value;
      }
    }
  }
  return null;
}

function isTableScrollContainer(node) {
  if (node.type !== 'mdxJsxFlowElement') {
    return false;
  }
  const cls = getJsxAttrString(node, 'className') || getJsxAttrString(node, 'class');
  return Boolean(cls && /\btable-scroll\b/.test(cls));
}

function isExplicitNowrapJsx(node) {
  if (node.type !== 'mdxJsxTextElement') {
    return false;
  }
  if (node.name === 'NW' || node.name === 'nobr') {
    return true;
  }
  if (node.name === 'span') {
    const styleVal = getJsxAttrString(node, 'style');
    if (styleVal && /whiteSpace\s*:\s*['"]nowrap['"]|white-space\s*:\s*nowrap/i.test(styleVal)) {
      return true;
    }
    const cls = getJsxAttrString(node, 'className') || getJsxAttrString(node, 'class');
    if (cls && /\b(md-nowrap|nowrap|table-col-nowrap)\b/.test(cls)) {
      return true;
    }
  }
  return false;
}

function inspectTableCell(cellNode) {
  const segments = [{ width: 0, hasNowrap: false, hasOutsideText: false }];
  let disqualified = false;
  let hasText = false;
  let htmlNowrapDepth = 0;

  function currentSeg() {
    return segments[segments.length - 1];
  }

  function pushBreak() {
    segments.push({ width: 0, hasNowrap: false, hasOutsideText: false });
  }

  function addText(raw, inNowrap, extraPadding = 0) {
    if (!raw) {
      return;
    }
    const seg = currentSeg();
    const cleaned = raw.replace(/\r?\n/g, ' ');
    const trimmed = cleaned.trim();
    if (trimmed.length > 0) {
      hasText = true;
      if (inNowrap) {
        seg.hasNowrap = true;
      } else {
        seg.hasOutsideText = true;
      }
    }
    seg.width += stringVisualWidth(cleaned) + extraPadding;
  }

  function walk(node, inNowrap) {
    if (disqualified || !node) {
      return;
    }
    switch (node.type) {
      case 'text':
        addText(node.value, inNowrap);
        return;
      case 'inlineCode':
        // Account for `code` horizontal padding (`padding: 0.2em 0.4em`).
        addText(node.value, inNowrap, 0.4);
        return;
      case 'break':
        pushBreak();
        return;
      case 'image':
      case 'imageReference':
        disqualified = true;
        return;
      case 'html': {
        const val = String(node.value || '').trim();
        if (/^<br\b/i.test(val)) {
          pushBreak();
        } else if (/^<(img|svg|iframe|video|canvas|wbr)\b/i.test(val)) {
          disqualified = true;
        } else if (
          /^<(?:nobr\b|span\b[^>]*(?:white-space\s*:\s*nowrap|class=["'][^"']*\b(?:md-nowrap|nowrap)\b))/i.test(
            val,
          )
        ) {
          htmlNowrapDepth += 1;
        } else if (/^<\/(?:nobr|span)\s*>/i.test(val) && htmlNowrapDepth > 0) {
          htmlNowrapDepth -= 1;
        }
        return;
      }
      case 'mdxJsxTextElement': {
        const name = node.name || '';
        if (name === 'br') {
          pushBreak();
          return;
        }
        if (/^(img|svg|iframe|video|canvas|wbr)$/i.test(name)) {
          disqualified = true;
          return;
        }
        const nextNowrap = inNowrap || isExplicitNowrapJsx(node);
        if (Array.isArray(node.children)) {
          for (const child of node.children) {
            walk(child, nextNowrap);
          }
        }
        return;
      }
      case 'mdxTextExpression': {
        const expr = String(node.value || '').trim();
        // Ignore MDX comments `{/* ... */}`.
        if (expr.startsWith('/*') && expr.endsWith('*/')) {
          return;
        }
        addText(expr, inNowrap);
        return;
      }
      default: {
        if (Array.isArray(node.children)) {
          for (const child of node.children) {
            walk(child, inNowrap || htmlNowrapDepth > 0);
          }
        }
      }
    }
  }

  if (Array.isArray(cellNode.children)) {
    for (const child of cellNode.children) {
      walk(child, htmlNowrapDepth > 0);
    }
  }

  let maxLineWidth = 0;
  let hasPartialNowrap = false;
  for (const seg of segments) {
    if (seg.width > maxLineWidth) {
      maxLineWidth = seg.width;
    }
    if (seg.hasNowrap && seg.hasOutsideText) {
      hasPartialNowrap = true;
    }
  }

  return {
    maxLineWidth,
    hasText,
    disqualified: disqualified || hasPartialNowrap,
  };
}

function selectAutoNowrapCols(colStats, options) {
  const numCols = colStats.length;
  if (numCols < 2) {
    return [];
  }

  const {
    maxColWidth,
    denseOtherColMaxWidth,
    cellPaddingUnits,
    allShortMaxTotalUnits,
  } = options;

  const candidates = [];
  for (let c = 0; c < numCols; c += 1) {
    const st = colStats[c];
    const cap = numCols >= 6 && c > 0 ? denseOtherColMaxWidth : maxColWidth;
    if (!st.disqualified && st.hasText && st.maxLineWidth <= cap) {
      candidates.push({
        col: c,
        maxLineWidth: st.maxLineWidth,
        cost: st.maxLineWidth + cellPaddingUnits,
      });
    }
  }

  if (candidates.length === 0) {
    return [];
  }

  // If every column is short and the whole table comfortably fits on desktop,
  // let all columns stay unwrapped.
  if (candidates.length === numCols) {
    const totalCost = candidates.reduce((sum, item) => sum + item.cost, 0);
    if (totalCost <= allShortMaxTotalUnits) {
      return candidates.map((item) => item.col);
    }
  }

  // Budget auto-nowrap columns based on how many wrappable columns remain,
  // so prose columns never get squeezed into narrow strips.
  const wrappableCount = numCols - candidates.length;
  let budget;
  if (wrappableCount === 0) {
    budget = 30;
  } else if (wrappableCount === 1) {
    budget = 30;
  } else if (wrappableCount === 2) {
    budget = 22;
  } else {
    budget = 16;
  }

  // Always prioritize column 0 (row label/dimension), then shorter columns.
  const ordered = [...candidates].sort((a, b) => {
    if (a.col === 0 && b.col !== 0) return -1;
    if (b.col === 0 && a.col !== 0) return 1;
    return a.cost - b.cost || a.col - b.col;
  });

  const selected = [];
  let used = 0;
  for (const item of ordered) {
    // When all columns are short but exceed total width, leave at least the
    // widest column wrappable.
    if (candidates.length === numCols && selected.length >= numCols - 1) {
      break;
    }
    if (
      used + item.cost <= budget ||
      (selected.length === 0 && item.col === 0 && item.maxLineWidth <= maxColWidth)
    ) {
      selected.push(item.col);
      used += item.cost;
    }
  }

  return selected.sort((a, b) => a - b);
}

function addClassName(cellNode, className) {
  cellNode.data = cellNode.data || {};
  cellNode.data.hProperties = cellNode.data.hProperties || {};
  const existing = cellNode.data.hProperties.className;
  if (Array.isArray(existing)) {
    if (!existing.includes(className)) {
      existing.push(className);
    }
  } else if (typeof existing === 'string') {
    const parts = existing.split(/\s+/).filter(Boolean);
    if (!parts.includes(className)) {
      parts.push(className);
    }
    cellNode.data.hProperties.className = parts;
  } else {
    cellNode.data.hProperties.className = [className];
  }
}

function processTable(tableNode, options) {
  const rows = Array.isArray(tableNode.children) ? tableNode.children : [];
  if (rows.length === 0) {
    return;
  }

  let numCols = 0;
  for (const row of rows) {
    if (Array.isArray(row.children) && row.children.length > numCols) {
      numCols = row.children.length;
    }
  }
  if (numCols < 2) {
    return;
  }

  const colStats = Array.from({ length: numCols }, () => ({
    maxLineWidth: 0,
    hasText: false,
    disqualified: false,
  }));

  for (const row of rows) {
    const cells = Array.isArray(row.children) ? row.children : [];
    for (let c = 0; c < cells.length; c += 1) {
      const info = inspectTableCell(cells[c]);
      const st = colStats[c];
      if (info.disqualified) {
        st.disqualified = true;
      }
      if (info.hasText) {
        st.hasText = true;
      }
      if (info.maxLineWidth > st.maxLineWidth) {
        st.maxLineWidth = info.maxLineWidth;
      }
    }
  }

  const selectedCols = selectAutoNowrapCols(colStats, options);
  if (selectedCols.length === 0) {
    return;
  }

  for (const row of rows) {
    const cells = Array.isArray(row.children) ? row.children : [];
    for (const c of selectedCols) {
      if (cells[c]) {
        addClassName(cells[c], options.className);
      }
    }
  }
}

function remarkTableAutoNowrap(userOptions) {
  const options = { ...DEFAULT_OPTIONS, ...(userOptions || {}) };
  return function transformer(tree) {
    function walk(node, insideTableScroll) {
      if (!node) {
        return;
      }
      if (node.type === 'table') {
        if (!insideTableScroll) {
          processTable(node, options);
        }
        return;
      }
      const nextInsideScroll = insideTableScroll || isTableScrollContainer(node);
      if (Array.isArray(node.children)) {
        for (const child of node.children) {
          walk(child, nextInsideScroll);
        }
      }
    }
    walk(tree, false);
  };
}

remarkTableAutoNowrap.inspectTableCell = inspectTableCell;
remarkTableAutoNowrap.selectAutoNowrapCols = selectAutoNowrapCols;

module.exports = remarkTableAutoNowrap;
