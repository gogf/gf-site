/**
 * Swizzled from @docusaurus/theme-classic TOCItems/Tree.
 * - Adds native title tooltip with the full heading text so truncated
 *   TOC labels still expose their complete content on hover.
 * - Shows subtle per-section match count badges while SearchMatchLocator
 *   is active, allowing direct jump to keyword matches inside each section.
 */

import React, {useMemo} from 'react';
import Link from '@docusaurus/Link';
import {useLocation} from '@docusaurus/router';
import {translate} from '@docusaurus/Translate';
import clsx from 'clsx';
import {
  jumpToSectionMatch,
  normalizePathname,
  useSearchMatchSummary,
} from '@site/src/components/SearchMatchLocator/matchStore';

interface TOCItemTreeNode {
  readonly value: string;
  readonly id: string;
  readonly level: number;
  readonly children: readonly TOCItemTreeNode[];
}

interface Props {
  readonly toc: readonly TOCItemTreeNode[];
  readonly className: string;
  readonly linkClassName: string | null;
  readonly isChild?: boolean;
}

interface ResolvedTocMatches {
  counts: Map<string, number>;
  rawIdsByTarget: Map<string, string[]>;
  activeSectionId: string;
}

function htmlToPlainText(html: string): string {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function collectVisibleTocIds(
  items: Props['toc'],
  out: Set<string>,
): void {
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    if (item.id) {
      out.add(item.id);
    }
    if (item.children && item.children.length > 0) {
      collectVisibleTocIds(item.children, out);
    }
  }
}

function resolveToVisibleHeading(
  rawId: string,
  visibleIds: Set<string>,
  parentMap: ReadonlyMap<string, string>,
): string {
  let cur: string | undefined = rawId;
  let guard = 0;
  while (cur && guard < 8) {
    if (visibleIds.has(cur)) {
      return cur;
    }
    cur = parentMap.get(cur);
    guard += 1;
  }
  return '';
}

function TOCItemTreeBranch({
  toc,
  className,
  linkClassName,
  isChild,
  resolvedMatches,
}: Props & {resolvedMatches: ResolvedTocMatches | null}): JSX.Element | null {
  if (!toc.length) {
    return null;
  }
  return (
    <ul className={isChild ? undefined : className}>
      {toc.map((heading) => {
        const plainTitle = htmlToPlainText(heading.value);
        const matchCount = resolvedMatches?.counts.get(heading.id) ?? 0;
        const isActiveMatchSection =
          matchCount > 0 && resolvedMatches?.activeSectionId === heading.id;
        const rawIds = resolvedMatches?.rawIdsByTarget.get(heading.id);
        const badgeLabel =
          matchCount > 1
            ? translate(
                {
                  id: 'searchLocator.toc.badgeMulti',
                  message:
                    '定位到「{title}」的搜索匹配（共 {count} 处，连续点击轮换）',
                },
                {title: plainTitle, count: matchCount},
              )
            : translate(
                {
                  id: 'searchLocator.toc.badgeSingle',
                  message: '定位到「{title}」的搜索匹配',
                },
                {title: plainTitle},
              );

        return (
          <li key={heading.id}>
            <Link
              to={`#${heading.id}`}
              className={linkClassName ?? undefined}
              title={plainTitle || undefined}
              // Developer provided the HTML, so assume it's safe.
              dangerouslySetInnerHTML={{__html: heading.value}}
            />
            {matchCount > 0 && (
              <button
                type="button"
                className={clsx(
                  'gf-toc-match-badge',
                  isActiveMatchSection && 'gf-toc-match-badge--active',
                )}
                title={badgeLabel}
                aria-label={badgeLabel}
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  jumpToSectionMatch(heading.id, rawIds);
                }}>
                {matchCount}
              </button>
            )}
            <TOCItemTreeBranch
              isChild
              toc={heading.children}
              className={className}
              linkClassName={linkClassName}
              resolvedMatches={resolvedMatches}
            />
          </li>
        );
      })}
    </ul>
  );
}

// Recursive component rendering the TOC tree
function TOCItemTree({
  toc,
  className,
  linkClassName,
  isChild,
}: Props): JSX.Element | null {
  const location = useLocation();
  const summary = useSearchMatchSummary();
  const currentPathname = normalizePathname(location.pathname);

  const resolvedMatches = useMemo<ResolvedTocMatches | null>(() => {
    if (
      isChild ||
      !summary.active ||
      summary.pathname !== currentPathname ||
      summary.sectionCounts.size === 0
    ) {
      return null;
    }

    const visibleIds = new Set<string>();
    collectVisibleTocIds(toc, visibleIds);
    if (visibleIds.size === 0) {
      return null;
    }

    const counts = new Map<string, number>();
    const rawIdsByTarget = new Map<string, string[]>();

    summary.sectionCounts.forEach((count, rawId) => {
      const targetId = resolveToVisibleHeading(
        rawId,
        visibleIds,
        summary.sectionParentMap,
      );
      if (!targetId) {
        return;
      }
      counts.set(targetId, (counts.get(targetId) || 0) + count);
      let list = rawIdsByTarget.get(targetId);
      if (!list) {
        list = [];
        rawIdsByTarget.set(targetId, list);
      }
      list.push(rawId);
    });

    if (counts.size === 0) {
      return null;
    }

    const activeSectionId = summary.activeSectionId
      ? resolveToVisibleHeading(
          summary.activeSectionId,
          visibleIds,
          summary.sectionParentMap,
        )
      : '';

    return {counts, rawIdsByTarget, activeSectionId};
  }, [isChild, summary, currentPathname, toc]);

  if (!toc.length) {
    return null;
  }

  return (
    <TOCItemTreeBranch
      toc={toc}
      className={className}
      linkClassName={linkClassName}
      isChild={isChild}
      resolvedMatches={resolvedMatches}
    />
  );
}

export default React.memo(TOCItemTree);
