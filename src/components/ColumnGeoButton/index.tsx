import React, {useCallback, useEffect, useId, useRef, useState} from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import clsx from 'clsx';
import {
  SITE_URL,
  formatColumnLevelTag,
  useDocColumnGeo,
  writeClipboardText,
  type ColumnGeoItem,
} from './useColumnGeo';

import styles from './styles.module.css';

interface ColumnGeoButtonProps {
  source: string;
  permalink: string;
  /**
   * - `inline-icon`: compact trigger appended to the right end of CopyMarkdownButton's pill (default)
   * - `pill`: standalone pill trigger
   */
  variant?: 'inline-icon' | 'pill';
  className?: string;
}

function SparklesIcon({
  size = 13,
  strokeWidth = 2,
  className,
}: {
  size?: number;
  strokeWidth?: number;
  className?: string;
}): JSX.Element {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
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

function ChevronDownIcon({
  size = 12,
  strokeWidth = 2,
  className,
}: {
  size?: number;
  strokeWidth?: number;
  className?: string;
}): JSX.Element {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function CopyIcon({size = 12.5}: {size?: number}): JSX.Element {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true">
      <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </svg>
  );
}

function CheckIcon({size = 13}: {size?: number}): JSX.Element {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function ExternalLinkIcon({size = 12.5}: {size?: number}): JSX.Element {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true">
      <path d="M15 3h6v6" />
      <path d="M10 14 21 3" />
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </svg>
  );
}

function GeoItemRow({
  col,
  levelTag,
  isPrimary,
  isEn,
  copiedId,
  onCopy,
}: {
  col: ColumnGeoItem;
  levelTag?: string;
  isPrimary?: boolean;
  isEn: boolean;
  copiedId: string | null;
  onCopy: (col: ColumnGeoItem) => void;
}): JSX.Element {
  const isCopied = copiedId === col.id;
  const copyTitle = isEn
    ? isCopied
      ? 'Copied section AI index URL'
      : `Copy URL: ${SITE_URL}${col.llmsPath}`
    : isCopied
      ? '已复制栏目 GEO 链接'
      : `复制链接：${SITE_URL}${col.llmsPath}`;
  const openTitle = isEn
    ? `Open ${col.llmsPath} in new tab`
    : `新标签打开 ${col.llmsPath}`;

  return (
    <div className={styles.itemRow}>
      <div className={styles.itemInfo}>
        <div className={styles.itemTitleLine}>
          {levelTag && (
            <span
              className={clsx(
                styles.levelTag,
                isPrimary && styles.levelTagPrimary,
              )}>
              {levelTag}
            </span>
          )}
          <span className={styles.itemTitle} title={col.title}>
            {col.shortLabel}
          </span>
        </div>
        <div className={styles.itemMeta}>
          <span className={styles.itemPath} title={col.llmsPath}>
            {col.llmsPath}
          </span>
          <span className={styles.itemCount}>
            {isEn ? `· ${col.docCount} docs` : `· ${col.docCount} 篇`}
          </span>
        </div>
      </div>
      <div className={styles.itemActions}>
        <button
          type="button"
          className={clsx(styles.actionBtn, isCopied && styles.actionBtnCopied)}
          onClick={() => onCopy(col)}
          title={copyTitle}
          aria-label={
            isEn
              ? `Copy ${col.shortLabel} section AI index link`
              : `复制 ${col.shortLabel} 栏目 AI 索引链接`
          }>
          {isCopied ? <CheckIcon size={13} /> : <CopyIcon size={12.5} />}
        </button>
        <a
          href={col.llmsPath}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.actionLink}
          title={openTitle}
          aria-label={
            isEn
              ? `Open ${col.shortLabel} section AI index`
              : `打开 ${col.shortLabel} 栏目 AI 索引`
          }>
          <ExternalLinkIcon size={12.5} />
        </a>
      </div>
    </div>
  );
}

export default function ColumnGeoButton({
  source,
  permalink,
  variant = 'inline-icon',
  className,
}: ColumnGeoButtonProps): JSX.Element | null {
  const {i18n} = useDocusaurusContext();
  const isEn = i18n.currentLocale === 'en';
  const resolved = useDocColumnGeo(source, permalink);
  const [open, setOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const copyTimerRef = useRef<number | null>(null);
  const popoverId = useId();

  useEffect(() => {
    setOpen(false);
  }, [permalink]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const handlePointerDown = (event: MouseEvent) => {
      if (
        rootRef.current &&
        !rootRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleCopyUrl = useCallback(async (col: ColumnGeoItem) => {
    try {
      await writeClipboardText(`${SITE_URL}${col.llmsPath}`);
      setCopiedId(col.id);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedId(null);
        copyTimerRef.current = null;
      }, 2000);
    } catch {
      // Ignore clipboard failures in restricted environments
    }
  }, []);

  if (!resolved) {
    return null;
  }

  const {nearest, ancestors, children, isCurrentColumnLanding} = resolved;
  const siteLlmsPath = isEn ? '/en/llms.txt' : '/llms.txt';

  const popover = open ? (
    <div
      id={popoverId}
      className={styles.popover}
      role="dialog"
      aria-label={isEn ? 'Section AI Index' : '栏目 AI 索引'}>
      <div className={styles.popoverHeader}>
        <span className={styles.popoverTitleGroup}>
          <SparklesIcon
            size={13.5}
            strokeWidth={2}
            className={styles.inlineIcon}
          />
          <span className={styles.popoverTitle}>
            {isEn ? 'Section AI Index' : '栏目 AI 索引'}
          </span>
          <span className={styles.pillMonoBadge}>llms.txt</span>
        </span>
        <span className={styles.popoverHint}>
          {isEn ? 'Copy link for AI' : '复制链接发给 AI'}
        </span>
      </div>

      <div className={styles.sectionBlock}>
        <div className={styles.sectionLabel}>
          {isCurrentColumnLanding
            ? ancestors.length > 1
              ? isEn
                ? 'Current & Parent Sections'
                : '当前栏目与上级层级'
              : isEn
                ? 'Current Section'
                : '当前栏目'
            : isEn
              ? 'Document Section'
              : '本文所属栏目'}
        </div>
        <div className={clsx(styles.itemList, styles.ancestorListScroll)}>
          {ancestors.map((col, idx) => (
            <GeoItemRow
              key={col.id}
              col={col}
              levelTag={formatColumnLevelTag(
                col,
                idx,
                isCurrentColumnLanding,
                isEn,
              )}
              isPrimary={idx === 0}
              isEn={isEn}
              copiedId={copiedId}
              onCopy={handleCopyUrl}
            />
          ))}
        </div>
      </div>

      {children.length > 0 && (
        <div className={styles.sectionBlock}>
          <div className={styles.sectionLabel}>
            {isEn
              ? `Sub-Section Indexes (${children.length})`
              : `下属子栏目索引（${children.length}）`}
          </div>
          <div className={clsx(styles.itemList, styles.childListScroll)}>
            {children.map((child) => (
              <GeoItemRow
                key={child.id}
                col={child}
                isEn={isEn}
                copiedId={copiedId}
                onCopy={handleCopyUrl}
              />
            ))}
          </div>
        </div>
      )}

      <div className={styles.popoverFooter}>
        <span className={styles.footerNote}>
          {isEn ? 'Lightweight index · fetch .md on demand' : '轻量目录，按需读取 .md'}
        </span>
        <a
          href={siteLlmsPath}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.footerLink}>
          {isEn ? 'Site llms.txt' : '全站 llms.txt'}
          <ExternalLinkIcon size={11.5} />
        </a>
      </div>
    </div>
  ) : null;

  if (variant === 'pill') {
    return (
      <div
        ref={rootRef}
        className={clsx(styles.root, styles.rootStandalone, className)}
        data-column-geo-widget="true">
        <button
          type="button"
          className={clsx(styles.pillTrigger, open && styles.pillTriggerOpen)}
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-controls={popoverId}
          aria-label={
            isEn
              ? `View ${nearest.shortLabel} section AI index`
              : `查看 ${nearest.shortLabel} 栏目 AI 索引`
          }>
          <SparklesIcon
            size={13}
            strokeWidth={2}
            className={styles.inlineIcon}
          />
          <span>{isEn ? 'Section AI Index' : '栏目 AI 索引'}</span>
          <span className={styles.pillMonoBadge}>llms.txt</span>
          <ChevronDownIcon
            size={12.5}
            strokeWidth={2}
            className={clsx(styles.chevron, open && styles.chevronOpen)}
          />
        </button>
        {popover}
      </div>
    );
  }

  const inlineTooltip = isEn
    ? `Section AI Index: ${nearest.shortLabel}`
    : `栏目 AI 索引：${nearest.shortLabel}`;

  return (
    <div
      ref={rootRef}
      className={clsx(styles.root, className)}
      data-column-geo-widget="true">
      <span className={styles.divider} aria-hidden="true" />
      <button
        type="button"
        className={clsx(styles.inlineTrigger, open && styles.inlineTriggerOpen)}
        onClick={() => setOpen((prev) => !prev)}
        data-tooltip={open ? undefined : inlineTooltip}
        aria-expanded={open}
        aria-controls={popoverId}
        aria-label={inlineTooltip}>
        <SparklesIcon
          size={13}
          strokeWidth={2}
          className={styles.inlineIcon}
        />
        <ChevronDownIcon
          size={10.5}
          strokeWidth={2.2}
          className={clsx(styles.chevron, open && styles.chevronOpen)}
        />
      </button>
      {popover}
    </div>
  );
}
