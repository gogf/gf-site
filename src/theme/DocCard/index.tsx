import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import {useLocation} from '@docusaurus/router';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import {
  findFirstSidebarItemLink,
  useDocById,
  useDocsVersion,
} from '@docusaurus/plugin-content-docs/client';
import isInternalUrl from '@docusaurus/isInternalUrl';
import type {
  PropSidebarItem,
  PropSidebarItemCategory,
  PropSidebarItemLink,
} from '@docusaurus/plugin-content-docs';
import {
  SITE_URL,
  normalizePermalink,
  resolveCardColumnGeo,
  useColumnGeoData,
  writeClipboardText,
  type ColumnGeoItem,
} from '@site/src/components/ColumnGeoButton/useColumnGeo';
import {
  ArrowRightIcon,
  CheckIcon,
  ExternalLinkIcon,
  FileTextIcon,
  FolderOpenIcon,
  LayersIcon,
  SparklesIcon,
  getSectionIcon,
  sectionIconForPath,
} from '@site/src/sectionIcons';

import styles from './styles.module.css';

export type DocCardVariant = 'card' | 'list';

export interface DocCardProps {
  item: PropSidebarItem;
  variant?: DocCardVariant;
  index?: number;
}

interface ParsedTitle {
  badge?: string;
  text: string;
}

function parseTitleParts(rawLabel: string): ParsedTitle {
  const trimmed = rawLabel.trim();

  // Matches "48 | Title..."
  const pipeMatch = /^(\d{1,3})\s*\|\s*(.+)$/.exec(trimmed);
  if (pipeMatch) {
    return {badge: pipeMatch[1], text: pipeMatch[2].trim()};
  }

  // Matches "1.1.Title..." or "1.1 Title..."
  const sectionMatch = /^(\d{1,2}\.\d{1,2})(?:\.\s*|\s+)(.+)$/.exec(trimmed);
  if (sectionMatch) {
    return {badge: sectionMatch[1], text: sectionMatch[2].trim()};
  }

  // Matches "一、Title..."
  const cnMatch = /^([一二三四五六七八九十]+)、\s*(.+)$/.exec(trimmed);
  if (cnMatch) {
    return {badge: cnMatch[1], text: cnMatch[2].trim()};
  }

  return {text: trimmed};
}

function splitTitleColon(text: string): {lead: string; rest: string} | null {
  const cnIdx = text.indexOf('：');
  if (cnIdx >= 2 && cnIdx < text.length - 2) {
    return {
      lead: text.slice(0, cnIdx),
      rest: text.slice(cnIdx),
    };
  }

  const enIdx = text.indexOf(': ');
  if (enIdx >= 2 && enIdx < text.length - 3) {
    return {
      lead: text.slice(0, enIdx),
      rest: text.slice(enIdx),
    };
  }

  return null;
}

function renderFormattedTitle(text: string): ReactNode {
  const split = splitTitleColon(text);
  if (!split) {
    return <span className={styles.titleLead}>{text}</span>;
  }
  return (
    <>
      <span className={styles.titleLead}>{split.lead}</span>
      <span className={styles.titleRest}>{split.rest}</span>
    </>
  );
}

function countCategoryStats(items: PropSidebarItem[]): {
  leafCount: number;
  directSubCats: number;
} {
  let leafCount = 0;
  let directSubCats = 0;

  for (const child of items) {
    if (child.type === 'category') {
      directSubCats += 1;
      leafCount += countCategoryStats(child.items).leafCount;
    } else if (child.type === 'link') {
      leafCount += 1;
    }
  }

  return {leafCount, directSubCats};
}

function buildCategoryPreview(
  items: PropSidebarItem[],
  isEn: boolean,
): string | undefined {
  let sourceItems = items;
  if (sourceItems.length === 1 && sourceItems[0]?.type === 'category') {
    sourceItems = sourceItems[0].items;
  }

  const labels: string[] = [];
  for (const child of sourceItems) {
    if (child.type === 'link' || child.type === 'category') {
      const cleaned = parseTitleParts(child.label).text;
      if (cleaned) {
        labels.push(cleaned);
      }
    }
    if (labels.length >= 3) {
      break;
    }
  }

  if (labels.length === 0) {
    return undefined;
  }

  const hasMore = sourceItems.length > labels.length;
  if (isEn) {
    return `Includes: ${labels.join(' · ')}${hasMore ? ' …' : ''}`;
  }
  return `收录：${labels.join(' · ')}${hasMore ? ' 等' : ''}`;
}

function GeoPill({
  matchedGeo,
  copied,
  isEn,
  onCopy,
}: {
  matchedGeo: ColumnGeoItem;
  copied: boolean;
  isEn: boolean;
  onCopy: (e: React.MouseEvent<HTMLButtonElement>) => void;
}): JSX.Element {
  const copyTitle = isEn
    ? copied
      ? 'Copied section AI index URL'
      : `Copy section AI index URL: ${SITE_URL}${matchedGeo.llmsPath}`
    : copied
      ? '已复制栏目 GEO 链接'
      : `复制栏目 AI 索引链接：${SITE_URL}${matchedGeo.llmsPath}`;
  const openTitle = isEn
    ? `Open ${matchedGeo.llmsPath} in new tab`
    : `新标签打开 ${matchedGeo.llmsPath}`;

  return (
    <div
      className={clsx(styles.geoBadge, copied && styles.geoBadgeCopied)}
      data-card-geo-badge="true">
      <button
        type="button"
        className={clsx(styles.geoCopyBtn, copied && styles.geoCopyBtnCopied)}
        onClick={onCopy}
        title={copyTitle}
        aria-label={
          isEn
            ? `Copy ${matchedGeo.shortLabel} section AI index link`
            : `复制 ${matchedGeo.shortLabel} 栏目 AI 索引链接`
        }>
        {copied ? (
          <CheckIcon size={11} strokeWidth={2.4} className={styles.geoIcon} />
        ) : (
          <SparklesIcon size={11} strokeWidth={2} className={styles.geoIcon} />
        )}
        <span>{copied ? (isEn ? 'Copied' : '已复制') : 'llms.txt'}</span>
      </button>
      <span className={styles.geoSep} aria-hidden="true" />
      <a
        href={matchedGeo.llmsPath}
        target="_blank"
        rel="noopener noreferrer"
        className={styles.geoOpenLink}
        onClick={(e) => e.stopPropagation()}
        title={openTitle}
        aria-label={
          isEn
            ? `Open ${matchedGeo.shortLabel} section AI index`
            : `打开 ${matchedGeo.shortLabel} 栏目 AI 索引`
        }>
        <ExternalLinkIcon size={11} strokeWidth={2} />
      </a>
    </div>
  );
}

interface CardRenderModel {
  href: string;
  rawTitle: string;
  parsedTitle: ParsedTitle;
  description?: string;
  isPreviewDescription?: boolean;
  metaText?: string;
  isCategory: boolean;
  isExternal: boolean;
  hasSubCategories: boolean;
}

function useCategoryModel(
  item: PropSidebarItemCategory,
  matchedGeo: ColumnGeoItem | null,
  isEn: boolean,
): CardRenderModel | null {
  const href = findFirstSidebarItemLink(item);

  return useMemo(() => {
    if (!href) {
      return null;
    }

    const {leafCount, directSubCats} = countCategoryStats(item.items);
    const articleCount =
      matchedGeo && matchedGeo.docCount > 0 ? matchedGeo.docCount : leafCount;

    let metaText: string | undefined;
    if (directSubCats >= 2 && articleCount > 0) {
      metaText = isEn
        ? `${directSubCats} sections · ${articleCount} docs`
        : `${directSubCats} 个子专题 · ${articleCount} 篇`;
    } else if (articleCount > 0) {
      metaText = isEn
        ? `${articleCount} ${articleCount === 1 ? 'doc' : 'docs'}`
        : `${articleCount} 篇文档`;
    } else if (item.items.length > 0) {
      metaText = isEn
        ? `${item.items.length} ${item.items.length === 1 ? 'item' : 'items'}`
        : `${item.items.length} 项内容`;
    }

    const explicitDescription =
      item.description?.trim() || matchedGeo?.description?.trim() || '';
    const previewDescription = explicitDescription
      ? undefined
      : buildCategoryPreview(item.items, isEn);

    return {
      href,
      rawTitle: item.label,
      parsedTitle: parseTitleParts(item.label),
      description: explicitDescription || previewDescription,
      isPreviewDescription: !explicitDescription && Boolean(previewDescription),
      metaText,
      isCategory: true,
      isExternal: !isInternalUrl(href),
      hasSubCategories: directSubCats > 0,
    };
  }, [href, isEn, item, matchedGeo]);
}

function useLinkModel(
  item: PropSidebarItemLink,
  isEn: boolean,
): CardRenderModel {
  const doc = useDocById(item.docId ?? undefined);

  return useMemo(() => {
    const isInternal = isInternalUrl(item.href);
    const description =
      (item.description ?? doc?.description)?.trim() || undefined;

    return {
      href: item.href,
      rawTitle: item.label,
      parsedTitle: parseTitleParts(item.label),
      description,
      metaText: isEn
        ? isInternal
          ? 'Read doc'
          : 'External link'
        : isInternal
          ? '阅读全文'
          : '外部链接',
      isCategory: false,
      isExternal: !isInternal,
      hasSubCategories: false,
    };
  }, [doc?.description, isEn, item]);
}

function CardLeadingVisual({
  model,
  variant,
  index,
}: {
  model: CardRenderModel;
  variant: DocCardVariant;
  index?: number;
}): JSX.Element {
  const {badge} = model.parsedTitle;

  if (variant === 'list') {
    if (badge) {
      return (
        <span className={clsx(styles.listIndex, styles.listIndexExplicit)}>
          {badge}
        </span>
      );
    }
    if (model.isExternal) {
      return (
        <span className={styles.listIconBox} aria-hidden="true">
          <ExternalLinkIcon size={14} strokeWidth={1.9} />
        </span>
      );
    }
    if (typeof index === 'number') {
      return (
        <span className={styles.listIndex}>
          {String(index + 1).padStart(2, '0')}
        </span>
      );
    }
    const ListFallbackIcon = model.isCategory ? FolderOpenIcon : FileTextIcon;
    return (
      <span className={styles.listIconBox} aria-hidden="true">
        <ListFallbackIcon size={14} strokeWidth={1.9} />
      </span>
    );
  }

  if (badge) {
    return <span className={styles.cardIndexBadge}>{badge}</span>;
  }

  const sectionIconName = sectionIconForPath(model.href);
  const IconComponent = sectionIconName
    ? getSectionIcon(sectionIconName)
    : model.isCategory
      ? model.hasSubCategories
        ? LayersIcon
        : FolderOpenIcon
      : model.isExternal
        ? ExternalLinkIcon
        : FileTextIcon;

  return (
    <span
      className={clsx(
        styles.cardIconBox,
        !model.isCategory && styles.cardIconBoxDoc,
      )}
      aria-hidden="true">
      <IconComponent size={17} strokeWidth={1.85} />
    </span>
  );
}

function CardVisual({
  model,
  variant,
  index,
  matchedGeo,
  copied,
  isEn,
  onCopyGeo,
}: {
  model: CardRenderModel;
  variant: DocCardVariant;
  index?: number;
  matchedGeo: ColumnGeoItem | null;
  copied: boolean;
  isEn: boolean;
  onCopyGeo: (e: React.MouseEvent<HTMLButtonElement>) => void;
}): JSX.Element {
  const externalBadge = model.isExternal ? (
    <ExternalLinkIcon
      size={13}
      strokeWidth={1.9}
      className={styles.externalTitleIcon}
    />
  ) : null;

  if (variant === 'list') {
    return (
      <div className={styles.listRow}>
        <CardLeadingVisual model={model} variant="list" index={index} />

        <div className={styles.listBody}>
          <Link
            href={model.href}
            className={styles.listLink}
            title={model.rawTitle}>
            <span className={styles.listTitle}>
              {renderFormattedTitle(model.parsedTitle.text)}
              {externalBadge}
            </span>
          </Link>

          {model.description && (
            <p
              className={clsx(
                styles.listDescription,
                model.isPreviewDescription && styles.descriptionPreview,
              )}>
              {model.description}
            </p>
          )}
        </div>

        <div className={styles.listAside}>
          {model.isCategory && model.metaText && (
            <span className={styles.listMetaChip}>{model.metaText}</span>
          )}
          {matchedGeo && (
            <GeoPill
              matchedGeo={matchedGeo}
              copied={copied}
              isEn={isEn}
              onCopy={onCopyGeo}
            />
          )}
          <ArrowRightIcon
            size={16}
            strokeWidth={1.9}
            className={styles.arrowIcon}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className={clsx(
        styles.card,
        model.isCategory ? styles.cardCategory : styles.cardDoc,
      )}>
      <div className={styles.cardBody}>
        <div className={styles.cardHeader}>
          <CardLeadingVisual model={model} variant="card" index={index} />
          <Link
            href={model.href}
            className={styles.cardLink}
            title={model.rawTitle}>
            <span className={styles.cardTitle}>
              {renderFormattedTitle(model.parsedTitle.text)}
              {externalBadge}
            </span>
          </Link>
        </div>

        {model.description && (
          <p
            className={clsx(
              styles.cardDescription,
              model.isPreviewDescription && styles.descriptionPreview,
            )}>
            {model.description}
          </p>
        )}
      </div>

      <div className={styles.cardFooter}>
        <span className={styles.cardMeta}>{model.metaText}</span>

        <div className={styles.cardFooterActions}>
          {matchedGeo && (
            <GeoPill
              matchedGeo={matchedGeo}
              copied={copied}
              isEn={isEn}
              onCopy={onCopyGeo}
            />
          )}
          <ArrowRightIcon
            size={15}
            strokeWidth={2}
            className={styles.arrowIcon}
          />
        </div>
      </div>
    </div>
  );
}

function CategoryDocCard({
  item,
  variant,
  index,
  matchedGeo,
  copied,
  isEn,
  onCopyGeo,
}: {
  item: PropSidebarItemCategory;
  variant: DocCardVariant;
  index?: number;
  matchedGeo: ColumnGeoItem | null;
  copied: boolean;
  isEn: boolean;
  onCopyGeo: (e: React.MouseEvent<HTMLButtonElement>) => void;
}): JSX.Element | null {
  const model = useCategoryModel(item, matchedGeo, isEn);
  if (!model) {
    return null;
  }
  return (
    <CardVisual
      model={model}
      variant={variant}
      index={index}
      matchedGeo={matchedGeo}
      copied={copied}
      isEn={isEn}
      onCopyGeo={onCopyGeo}
    />
  );
}

function LinkDocCard({
  item,
  variant,
  index,
  matchedGeo,
  copied,
  isEn,
  onCopyGeo,
}: {
  item: PropSidebarItemLink;
  variant: DocCardVariant;
  index?: number;
  matchedGeo: ColumnGeoItem | null;
  copied: boolean;
  isEn: boolean;
  onCopyGeo: (e: React.MouseEvent<HTMLButtonElement>) => void;
}): JSX.Element {
  const model = useLinkModel(item, isEn);
  return (
    <CardVisual
      model={model}
      variant={variant}
      index={index}
      matchedGeo={matchedGeo}
      copied={copied}
      isEn={isEn}
      onCopyGeo={onCopyGeo}
    />
  );
}

export default function DocCard({
  item,
  variant = 'card',
  index,
}: DocCardProps): JSX.Element | null {
  const {i18n} = useDocusaurusContext();
  const isEn = i18n.currentLocale === 'en';
  const {pathname} = useLocation();
  const versionMeta = useDocsVersion();
  const isCurrentVersion =
    versionMeta.version === 'current' || versionMeta.isLast;
  const columnGeo = useColumnGeoData();
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const matchedGeo = useMemo(() => {
    if (!isCurrentVersion || !columnGeo) {
      return null;
    }
    const currentPermalink = normalizePermalink(pathname);
    const currentColumnId = columnGeo.permalinkToColumnId[currentPermalink];
    return resolveCardColumnGeo(
      item as Parameters<typeof resolveCardColumnGeo>[0],
      currentColumnId,
      columnGeo,
    );
  }, [columnGeo, isCurrentVersion, item, pathname]);

  const handleCopyGeo = useCallback(
    async (e: React.MouseEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      if (!matchedGeo) {
        return;
      }
      try {
        await writeClipboardText(`${SITE_URL}${matchedGeo.llmsPath}`);
        setCopied(true);
        if (timerRef.current !== null) {
          window.clearTimeout(timerRef.current);
        }
        timerRef.current = window.setTimeout(() => {
          setCopied(false);
          timerRef.current = null;
        }, 2000);
      } catch {
        // Ignore clipboard failures in restricted environments
      }
    },
    [matchedGeo],
  );

  if (item.type === 'category') {
    return (
      <CategoryDocCard
        item={item}
        variant={variant}
        index={index}
        matchedGeo={matchedGeo}
        copied={copied}
        isEn={isEn}
        onCopyGeo={handleCopyGeo}
      />
    );
  }

  if (item.type === 'link') {
    return (
      <LinkDocCard
        item={item}
        variant={variant}
        index={index}
        matchedGeo={matchedGeo}
        copied={copied}
        isEn={isEn}
        onCopyGeo={handleCopyGeo}
      />
    );
  }

  return null;
}
