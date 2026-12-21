import React from 'react';
import clsx from 'clsx';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import {
  filterDocCardListItems,
  useCurrentSidebarCategory,
} from '@docusaurus/plugin-content-docs/client';
import type {PropSidebarItem} from '@docusaurus/plugin-content-docs';
import DocCard from '../DocCard';

import styles from './styles.module.css';

export type DocCardListLayout = 'auto' | 'grid' | 'list';

export interface DocCardListProps {
  items?: PropSidebarItem[];
  className?: string;
  layout?: DocCardListLayout;
}

function itemKey(item: PropSidebarItem, index: number): string {
  if (item.type === 'link') {
    return `link:${item.href}:${index}`;
  }
  if (item.type === 'category') {
    return `cat:${item.href ?? item.label}:${index}`;
  }
  return `item:${index}`;
}

function CardGrid({items}: {items: PropSidebarItem[]}): JSX.Element {
  return (
    <div
      className={clsx(
        styles.grid,
        items.length === 1 && styles.gridSingle,
      )}>
      {items.map((item, index) => (
        <article key={itemKey(item, index)} className={styles.gridItem}>
          <DocCard item={item} variant="card" index={index} />
        </article>
      ))}
    </div>
  );
}

function ArticleList({items}: {items: PropSidebarItem[]}): JSX.Element {
  return (
    <div className={styles.listPanel}>
      {items.map((item, index) => (
        <DocCard
          key={itemKey(item, index)}
          item={item}
          variant="list"
          index={index}
        />
      ))}
    </div>
  );
}

function DocCardListForCurrentSidebarCategory({
  className,
  layout,
}: DocCardListProps): JSX.Element {
  const category = useCurrentSidebarCategory();
  return (
    <DocCardList
      items={category.items}
      className={className}
      layout={layout}
    />
  );
}

export default function DocCardList(
  props: DocCardListProps,
): JSX.Element | null {
  const {items, className, layout = 'auto'} = props;
  const {i18n} = useDocusaurusContext();
  const isEn = i18n.currentLocale === 'en';

  if (!items) {
    return <DocCardListForCurrentSidebarCategory {...props} />;
  }

  const filteredItems = filterDocCardListItems(items);
  if (filteredItems.length === 0) {
    return null;
  }

  if (layout === 'grid') {
    return (
      <section className={clsx(styles.wrapper, className)}>
        <CardGrid items={filteredItems} />
      </section>
    );
  }

  if (layout === 'list') {
    return (
      <section className={clsx(styles.wrapper, className)}>
        <ArticleList items={filteredItems} />
      </section>
    );
  }

  // Adaptive auto layout:
  // - Pure categories -> 2-column refined card grid
  // - Pure documents -> 1-column editorial directory list
  // - Mixed -> grouped categories grid + documents list
  const categories = filteredItems.filter((item) => item.type === 'category');
  const links = filteredItems.filter((item) => item.type !== 'category');

  if (categories.length > 0 && links.length === 0) {
    return (
      <section className={clsx(styles.wrapper, className)}>
        <CardGrid items={categories} />
      </section>
    );
  }

  if (categories.length === 0 && links.length > 0) {
    return (
      <section className={clsx(styles.wrapper, className)}>
        <ArticleList items={links} />
      </section>
    );
  }

  return (
    <section
      className={clsx(styles.wrapper, styles.mixedWrapper, className)}>
      <div className={styles.group}>
        <div className={styles.groupHeader}>
          <span className={styles.groupTitle}>
            {isEn ? 'Sections' : '专题栏目'}
          </span>
          <span className={styles.groupCount}>{categories.length}</span>
        </div>
        <CardGrid items={categories} />
      </div>

      <div className={styles.group}>
        <div className={styles.groupHeader}>
          <span className={styles.groupTitle}>
            {isEn ? 'Documents' : '收录文档'}
          </span>
          <span className={styles.groupCount}>{links.length}</span>
        </div>
        <ArticleList items={links} />
      </div>
    </section>
  );
}
