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
import {usePluralForm} from '@docusaurus/theme-common';
import isInternalUrl from '@docusaurus/isInternalUrl';
import {translate} from '@docusaurus/Translate';
import Heading from '@theme/Heading';
import type {Props} from '@theme/DocCard';
import type {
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

import styles from './styles.module.css';

function SparklesIcon({className}: {className?: string}): JSX.Element {
  return (
    <svg
      className={className}
      width="11"
      height="11"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true">
      <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
      <path d="M20 3v4" />
      <path d="M22 5h-4" />
      <path d="M4 17v2" />
      <path d="M5 18H3" />
    </svg>
  );
}

function CheckIcon({className}: {className?: string}): JSX.Element {
  return (
    <svg
      className={className}
      width="11"
      height="11"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function ExternalLinkIcon(): JSX.Element {
  return (
    <svg
      width="11"
      height="11"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true">
      <path d="M15 3h6v6" />
      <path d="M10 14 21 3" />
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </svg>
  );
}

function useCategoryItemsPlural() {
  const {selectMessage} = usePluralForm();
  return (count: number) =>
    selectMessage(
      count,
      translate(
        {
          message: '1 item|{count} items',
          id: 'theme.docs.DocCard.categoryDescription.plurals',
          description:
            'The default description for a category card in the generated index about how many items this category includes',
        },
        {count},
      ),
    );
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
          <CheckIcon className={styles.geoIcon} />
        ) : (
          <SparklesIcon className={styles.geoIcon} />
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
        <ExternalLinkIcon />
      </a>
    </div>
  );
}

function CardLayout({
  href,
  icon,
  title,
  description,
  matchedGeo,
  copied,
  isEn,
  onCopyGeo,
}: {
  href: string;
  icon: ReactNode;
  title: string;
  description?: string;
  matchedGeo: ColumnGeoItem | null;
  copied: boolean;
  isEn: boolean;
  onCopyGeo: (e: React.MouseEvent<HTMLButtonElement>) => void;
}): JSX.Element {
  return (
    <div className={clsx('card padding--lg', styles.cardContainer)}>
      <div className={styles.cardHeader}>
        <Heading
          as="h2"
          className={clsx('text--truncate', styles.cardTitle)}
          title={title}>
          <Link href={href} className={styles.cardLink}>
            {icon} {title}
          </Link>
        </Heading>
        {matchedGeo && (
          <GeoPill
            matchedGeo={matchedGeo}
            copied={copied}
            isEn={isEn}
            onCopy={onCopyGeo}
          />
        )}
      </div>
      {description && (
        <p
          className={clsx('text--truncate', styles.cardDescription)}
          title={description}>
          {description}
        </p>
      )}
    </div>
  );
}

function CardCategory({
  item,
  matchedGeo,
  copied,
  isEn,
  onCopyGeo,
}: {
  item: PropSidebarItemCategory;
  matchedGeo: ColumnGeoItem | null;
  copied: boolean;
  isEn: boolean;
  onCopyGeo: (e: React.MouseEvent<HTMLButtonElement>) => void;
}): JSX.Element | null {
  const href = findFirstSidebarItemLink(item);
  const categoryItemsPlural = useCategoryItemsPlural();
  if (!href) {
    return null;
  }

  return (
    <CardLayout
      href={href}
      icon="🗃️"
      title={item.label}
      description={
        item.description ??
        matchedGeo?.description?.trim() ??
        categoryItemsPlural(item.items.length)
      }
      matchedGeo={matchedGeo}
      copied={copied}
      isEn={isEn}
      onCopyGeo={onCopyGeo}
    />
  );
}

function CardLink({
  item,
  matchedGeo,
  copied,
  isEn,
  onCopyGeo,
}: {
  item: PropSidebarItemLink;
  matchedGeo: ColumnGeoItem | null;
  copied: boolean;
  isEn: boolean;
  onCopyGeo: (e: React.MouseEvent<HTMLButtonElement>) => void;
}): JSX.Element {
  const icon = isInternalUrl(item.href) ? '📄️' : '🔗';
  const doc = useDocById(item.docId ?? undefined);
  return (
    <CardLayout
      href={item.href}
      icon={icon}
      title={item.label}
      description={item.description ?? doc?.description}
      matchedGeo={matchedGeo}
      copied={copied}
      isEn={isEn}
      onCopyGeo={onCopyGeo}
    />
  );
}

export default function DocCard({item}: Props): JSX.Element | null {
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

  switch (item.type) {
    case 'link':
      return (
        <CardLink
          item={item}
          matchedGeo={matchedGeo}
          copied={copied}
          isEn={isEn}
          onCopyGeo={handleCopyGeo}
        />
      );
    case 'category':
      return (
        <CardCategory
          item={item}
          matchedGeo={matchedGeo}
          copied={copied}
          isEn={isEn}
          onCopyGeo={handleCopyGeo}
        />
      );
    default:
      throw new Error(`unknown item type ${JSON.stringify(item)}`);
  }
}
