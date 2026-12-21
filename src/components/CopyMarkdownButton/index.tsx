import React, {useCallback, useEffect, useRef, useState} from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import clsx from 'clsx';

import styles from './styles.module.css';

type CopyStatus = 'idle' | 'loading' | 'copied' | 'error';

const markdownCache = new Map<string, string>();

function normalizePermalink(permalink: string): string {
  const clean = permalink.trim();
  return clean.length > 1 && clean.endsWith('/') ? clean.slice(0, -1) : clean;
}

async function writeClipboard(text: string): Promise<void> {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', 'true');
  textarea.style.position = 'fixed';
  textarea.style.top = '-9999px';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(textarea);
  if (!ok) {
    throw new Error('Clipboard copy failed');
  }
}

function stripFrontMatter(markdown: string): string {
  const normalized = markdown.replace(/^\uFEFF/, '');
  if (!normalized.startsWith('---')) {
    return normalized.trimStart();
  }
  const match = /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/.exec(normalized);
  if (!match) {
    return normalized.trimStart();
  }
  return normalized.slice(match[0].length).replace(/^\r?\n+/, '');
}

async function fetchMarkdownSource(mdPath: string): Promise<string> {
  const cached = markdownCache.get(mdPath);
  if (cached !== undefined) {
    return cached;
  }

  const response = await fetch(mdPath, {
    headers: {Accept: 'text/markdown, text/plain;q=0.9'},
  });
  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  const text = await response.text();
  const looksLikeHtml =
    contentType.includes('text/html') ||
    /^\s*<!doctype\s+html/i.test(text) ||
    /^\s*<html\b/i.test(text);

  if (response.ok && !looksLikeHtml && text.trim().length > 0) {
    const clean = stripFrontMatter(text);
    markdownCache.set(mdPath, clean);
    return clean;
  }

  throw new Error(`Markdown endpoint unavailable: ${mdPath}`);
}

function CopyIcon({className}: {className?: string}): JSX.Element {
  return (
    <svg
      className={className}
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true">
      <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </svg>
  );
}

function CheckIcon({className}: {className?: string}): JSX.Element {
  return (
    <svg
      className={className}
      width="13"
      height="13"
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

function LoaderIcon({className}: {className?: string}): JSX.Element {
  return (
    <svg
      className={className}
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true">
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  );
}

function ExternalLinkIcon({className}: {className?: string}): JSX.Element {
  return (
    <svg
      className={className}
      width="12.5"
      height="12.5"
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

export default function CopyMarkdownButton({
  permalink,
  trailing,
  className,
}: {
  permalink: string;
  trailing?: React.ReactNode;
  className?: string;
}): JSX.Element {
  const {i18n} = useDocusaurusContext();
  const isEn = i18n.currentLocale === 'en';
  const [status, setStatus] = useState<CopyStatus>('idle');
  const timerRef = useRef<number | null>(null);
  const mdPath = `${normalizePermalink(permalink)}.md`;

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const scheduleReset = useCallback((delayMs: number) => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setStatus('idle');
      timerRef.current = null;
    }, delayMs);
  }, []);

  const handleCopy = useCallback(async () => {
    if (status === 'loading') {
      return;
    }
    setStatus('loading');
    try {
      const markdown = await fetchMarkdownSource(mdPath);
      await writeClipboard(markdown);
      setStatus('copied');
      scheduleReset(2200);
    } catch {
      setStatus('error');
      scheduleReset(2500);
    }
  }, [mdPath, scheduleReset, status]);

  const copyTooltip = isEn
    ? status === 'loading'
      ? 'Fetching Markdown…'
      : status === 'copied'
        ? 'Markdown copied'
        : status === 'error'
          ? 'Copy failed, please retry'
          : 'Copy clean Markdown for AI'
    : status === 'loading'
      ? '正在读取 Markdown…'
      : status === 'copied'
        ? '已复制 Markdown'
        : status === 'error'
          ? '复制失败，请重试'
          : '复制纯净 Markdown 给 AI';

  const label = isEn
    ? status === 'loading'
      ? 'Loading…'
      : status === 'copied'
        ? 'Copied MD'
        : status === 'error'
          ? 'Copy failed'
          : 'Copy Markdown'
    : status === 'loading'
      ? '读取中…'
      : status === 'copied'
        ? '已复制 MD'
        : status === 'error'
          ? '复制失败'
          : '复制 Markdown';

  const rawTooltip = isEn ? 'View raw Markdown (.md)' : '查看原始 Markdown (.md)';

  const statusIcon =
    status === 'loading' ? (
      <LoaderIcon className={clsx(styles.icon, styles.spin)} />
    ) : status === 'copied' ? (
      <CheckIcon className={clsx(styles.icon, styles.iconCopied)} />
    ) : (
      <CopyIcon className={styles.icon} />
    );

  return (
    <div
      className={clsx(
        styles.pill,
        status === 'copied' && styles.pillCopied,
        status === 'error' && styles.pillError,
        className,
      )}
      data-copy-markdown-widget="true">
      <button
        type="button"
        className={styles.copyBtn}
        onClick={handleCopy}
        disabled={status === 'loading'}
        title={copyTooltip}
        aria-label={copyTooltip}>
        {statusIcon}
        <span className={styles.label}>{label}</span>
      </button>
      <span className={styles.divider} aria-hidden="true" />
      <a
        href={mdPath}
        target="_blank"
        rel="noopener noreferrer"
        className={styles.rawLink}
        data-tooltip={rawTooltip}
        aria-label={rawTooltip}>
        <ExternalLinkIcon />
      </a>
      {trailing}
    </div>
  );
}
