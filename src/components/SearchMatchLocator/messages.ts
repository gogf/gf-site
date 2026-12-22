export interface SearchLocatorMessages {
  rulerSingleMatch: (index: number, total: number) => string;
  rulerContiguousRange: (first: number, last: number, count: number) => string;
  rulerClusterCount: (count: number) => string;
  rulerAriaLabel: (count: number) => string;
  rulerJumpAria: (label: string) => string;
  rulerCollapsedTag: string;
  rulerCodeTag: (count: number) => string;
  rulerCycleHint: (count: number) => string;
  rulerJumpHint: string;
  barTooltipMulti: (terms: string[]) => string;
  barTooltipSingle: (term: string) => string;
  barRegionAria: string;
  barPrevTitle: string;
  barPrevAria: string;
  barNextTitle: string;
  barNextAria: string;
  barCloseTitle: string;
  barCloseAria: string;
}

const ZH_MESSAGES: SearchLocatorMessages = {
  rulerSingleMatch: (index, total) => `第 ${index} / ${total} 处`,
  rulerContiguousRange: (first, last, count) =>
    `第 ${first}–${last} 处 · 共 ${count} 处`,
  rulerClusterCount: (count) => `共 ${count} 处匹配`,
  rulerAriaLabel: (count) => `搜索匹配分布标尺（共 ${count} 处）`,
  rulerJumpAria: (label) => `定位到${label}`,
  rulerCollapsedTag: '含折叠内容',
  rulerCodeTag: (count) => `代码 ×${count}`,
  rulerCycleHint: (count) => `点击定位 · 连续点击轮换本区 ${count} 处`,
  rulerJumpHint: '点击定位到此匹配',
  barTooltipMulti: (terms) => `高亮词：${terms.join('、')}（点击回到当前定位）`,
  barTooltipSingle: (term) => `当前定位：${term}（点击重新居中）`,
  barRegionAria: '搜索关键字定位导航',
  barPrevTitle: '上一处匹配 (Shift+F3)',
  barPrevAria: '上一处匹配',
  barNextTitle: '下一处匹配 (F3)',
  barNextAria: '下一处匹配',
  barCloseTitle: '清除高亮 (Esc)',
  barCloseAria: '清除搜索高亮',
};

const EN_MESSAGES: SearchLocatorMessages = {
  rulerSingleMatch: (index, total) => `Match ${index} / ${total}`,
  rulerContiguousRange: (first, last, count) =>
    `Matches ${first}–${last} (${count})`,
  rulerClusterCount: (count) => `${count} matches`,
  rulerAriaLabel: (count) => `Search match overview ruler (${count} matches)`,
  rulerJumpAria: (label) => `Jump to ${label}`,
  rulerCollapsedTag: 'Collapsed',
  rulerCodeTag: (count) => `Code ×${count}`,
  rulerCycleHint: (count) =>
    `Click to jump · click again to cycle ${count} matches here`,
  rulerJumpHint: 'Click to jump to match',
  barTooltipMulti: (terms) => `Highlighted: ${terms.join(', ')} (click to recenter)`,
  barTooltipSingle: (term) => `Focused: ${term} (click to recenter)`,
  barRegionAria: 'In-page search match navigator',
  barPrevTitle: 'Previous match (Shift+F3)',
  barPrevAria: 'Previous match',
  barNextTitle: 'Next match (F3)',
  barNextAria: 'Next match',
  barCloseTitle: 'Clear highlights (Esc)',
  barCloseAria: 'Clear search highlights',
};

export function getSearchLocatorMessages(isEn: boolean): SearchLocatorMessages {
  return isEn ? EN_MESSAGES : ZH_MESSAGES;
}
