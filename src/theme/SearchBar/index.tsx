import React, {useCallback, useEffect, useState} from 'react';
import clsx from 'clsx';
import {useHistory, useLocation} from '@docusaurus/router';
import {translate} from '@docusaurus/Translate';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {Search} from 'lucide-react';
import {FOCUS_SEARCH_INPUT_EVENT} from '@site/src/components/SearchPage/constants';
import styles from './styles.module.css';

function normalizePath(p: string): string {
  return p.length > 1 && p.endsWith('/') ? p.slice(0, -1) : p;
}

function isEditableTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) {
    return false;
  }
  const tag = el.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    el.isContentEditable
  );
}

export default function SearchBar(): JSX.Element {
  const history = useHistory();
  const location = useLocation();
  const searchPath = useBaseUrl('/search');

  const [isMac, setIsMac] = useState<boolean>(true);

  useEffect(() => {
    if (typeof navigator !== 'undefined') {
      setIsMac(
        /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent),
      );
    }
  }, []);

  const currentPath = normalizePath(location.pathname);
  const normalizedSearchPath = normalizePath(searchPath);
  const isSearchPage = currentPath === normalizedSearchPath;

  const openSearchPage = useCallback(() => {
    if (isSearchPage) {
      window.dispatchEvent(new Event(FOCUS_SEARCH_INPUT_EVENT));
      return;
    }
    history.push(searchPath);
  }, [history, isSearchPage, searchPath]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      // Cmd+K / Ctrl+K opens search page from anywhere (or focuses input on /search)
      if (
        (event.key === 'k' || event.key === 'K') &&
        (event.metaKey || event.ctrlKey) &&
        !event.altKey
      ) {
        event.preventDefault();
        openSearchPage();
        return;
      }

      // `/` opens search page when outside inputs and not on /search (which binds `/` locally)
      if (
        event.key === '/' &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !isSearchPage &&
        !isEditableTarget(event.target)
      ) {
        event.preventDefault();
        openSearchPage();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openSearchPage, isSearchPage]);

  const shortcutLabel = isMac ? '⌘K' : 'Ctrl+K';

  return (
    <button
      type="button"
      className={clsx(
        styles.searchButton,
        isSearchPage && styles.searchButtonActive,
      )}
      onClick={openSearchPage}
      aria-label={translate({
        id: 'theme.SearchBar.openPageAria',
        message: '打开全站搜索页',
      })}
      title={translate(
        {
          id: 'theme.SearchBar.titleWithShortcut',
          message: '全站搜索 ({shortcut})',
        },
        {shortcut: shortcutLabel},
      )}>
      <Search
        size={15.5}
        strokeWidth={2.1}
        className={styles.searchIcon}
        aria-hidden="true"
      />
      <span className={styles.placeholder}>
        {translate({id: 'theme.SearchBar.label', message: '搜索'})}
      </span>
      <span className={styles.keys} aria-hidden="true">
        <kbd className={styles.key}>{isMac ? '⌘' : 'Ctrl'}</kbd>
        <kbd className={styles.key}>K</kbd>
      </span>
    </button>
  );
}
