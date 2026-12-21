import React, {useMemo} from 'react';
import clsx from 'clsx';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import {usePluginData} from '@docusaurus/useGlobalData';
import {ThemeClassNames} from '@docusaurus/theme-common';
import {
  filterDocCardListItems,
  useDoc,
  useDocsVersion,
  useSidebarBreadcrumbs,
} from '@docusaurus/plugin-content-docs/client';
import type {PropSidebarItem} from '@docusaurus/plugin-content-docs';
import Heading from '@theme/Heading';
import MDXContent from '@theme/MDXContent';
import type {Props} from '@theme/DocItem/Content';
import {useDocColumnGeo} from '@site/src/components/ColumnGeoButton/useColumnGeo';
import {
  FolderOpenIcon,
  getSectionIcon,
  sectionIconForPath,
} from '@site/src/sectionIcons';

import styles from './styles.module.css';

type ArticleDatePluginData = {
  listPages?: Record<string, true>;
};

function countLeafArticles(items: PropSidebarItem[]): number {
  let total = 0;
  for (const item of items) {
    if (item.type === 'link') {
      total += 1;
    } else if (item.type === 'category') {
      total += countLeafArticles(item.items);
    }
  }
  return total;
}

function useIsCategoryListPage(source: string | undefined): boolean {
  const pluginData = usePluginData('article-dates') as
    | ArticleDatePluginData
    | undefined;
  const key = source ? source.replace(/^@site\//, '') : '';
  return Boolean(key && pluginData?.listPages?.[key]);
}

/**
 * Title can be declared inside md content or declared through
 * front matter and added manually. To make both cases consistent,
 * the added title is added under the same div.markdown block
 * See https://github.com/facebook/docusaurus/pull/4882#issuecomment-853021120
 *
 * We render a "synthetic title" if:
 * - user doesn't ask to hide it with front matter
 * - the markdown content does not already contain a top-level h1 heading
 */
function useSyntheticTitle(): string | null {
  const {metadata, frontMatter, contentTitle} = useDoc();
  const shouldRender =
    !frontMatter.hide_title && typeof contentTitle === 'undefined';
  if (!shouldRender) {
    return null;
  }
  return metadata.title;
}

function CategoryPageHeader(): JSX.Element {
  const {i18n} = useDocusaurusContext();
  const isEn = i18n.currentLocale === 'en';
  const {metadata} = useDoc();
  const versionMeta = useDocsVersion();
  const isCurrentVersion =
    versionMeta.version === 'current' || versionMeta.isLast;
  const breadcrumbs = useSidebarBreadcrumbs();
  const columnGeo = useDocColumnGeo(
    isCurrentVersion ? metadata.source : undefined,
    isCurrentVersion ? metadata.permalink : undefined,
  );

  const currentCategory = useMemo(() => {
    if (!breadcrumbs || breadcrumbs.length === 0) {
      return null;
    }
    const last = breadcrumbs[breadcrumbs.length - 1];
    return last?.type === 'category' ? last : null;
  }, [breadcrumbs]);

  const statsText = useMemo(() => {
    const visibleItems = currentCategory
      ? filterDocCardListItems(currentCategory.items)
      : [];
    const subCatCount = visibleItems.filter(
      (item) => item.type === 'category',
    ).length;
    const leafCount = countLeafArticles(visibleItems);
    const articleCount =
      columnGeo && columnGeo.nearest.docCount > 0
        ? columnGeo.nearest.docCount
        : leafCount;

    if (subCatCount >= 2 && articleCount > 0) {
      return isEn
        ? `${subCatCount} sections · ${articleCount} docs`
        : `共 ${subCatCount} 个专题 · ${articleCount} 篇文档`;
    }
    if (articleCount > 0) {
      return isEn
        ? `${articleCount} ${articleCount === 1 ? 'doc' : 'docs'}`
        : `共 ${articleCount} 篇文档`;
    }
    if (visibleItems.length > 0) {
      return isEn
        ? `${visibleItems.length} ${visibleItems.length === 1 ? 'item' : 'items'}`
        : `共 ${visibleItems.length} 项内容`;
    }
    return '';
  }, [columnGeo, currentCategory, isEn]);

  const iconName = sectionIconForPath(metadata.permalink);
  const HeaderIcon = iconName ? getSectionIcon(iconName) : FolderOpenIcon;

  return (
    <header className={styles.categoryHeader}>
      <div className={styles.categoryHeaderTop}>
        <div className={styles.categoryTitleGroup}>
          <span className={styles.categoryIconBox} aria-hidden="true">
            <HeaderIcon size={20} strokeWidth={1.85} />
          </span>
          <h1 className={styles.categoryTitle}>{metadata.title}</h1>
        </div>
        {statsText && <span className={styles.categoryStats}>{statsText}</span>}
      </div>
      {metadata.description && (
        <p className={styles.categoryDescription}>{metadata.description}</p>
      )}
    </header>
  );
}

export default function DocItemContent({children}: Props): JSX.Element {
  const {metadata} = useDoc();
  const syntheticTitle = useSyntheticTitle();
  const isCategoryList = useIsCategoryListPage(metadata.source);

  return (
    <div className={clsx(ThemeClassNames.docs.docMarkdown, 'markdown')}>
      {syntheticTitle && (
        <header>
          <Heading as="h1">{syntheticTitle}</Heading>
        </header>
      )}
      {!syntheticTitle && isCategoryList && <CategoryPageHeader />}
      <MDXContent>{children}</MDXContent>
    </div>
  );
}
