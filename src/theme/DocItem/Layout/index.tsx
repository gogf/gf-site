import React from 'react';
import clsx from 'clsx';
import Head from '@docusaurus/Head';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import {usePluginData} from '@docusaurus/useGlobalData';
import {useWindowSize} from '@docusaurus/theme-common';
import {useDoc, useDocsVersion} from '@docusaurus/plugin-content-docs/client';
import DocItemPaginator from '@theme/DocItem/Paginator';
import DocVersionBanner from '@theme/DocVersionBanner';
import DocVersionBadge from '@theme/DocVersionBadge';
import DocItemFooter from '@theme/DocItem/Footer';
import DocItemTOCMobile from '@theme/DocItem/TOC/Mobile';
import DocItemTOCDesktop from '@theme/DocItem/TOC/Desktop';
import DocItemContent from '@theme/DocItem/Content';
import DocBreadcrumbs from '@theme/DocBreadcrumbs';
import ContentVisibility from '@theme/ContentVisibility';
import type {Props} from '@theme/DocItem/Layout';
import StructuredData from '@site/src/components/StructuredData';
import CopyMarkdownButton from '@site/src/components/CopyMarkdownButton';
import ColumnGeoButton from '@site/src/components/ColumnGeoButton';
import {
  useDocColumnGeo,
  type ResolvedDocColumnGeo,
} from '@site/src/components/ColumnGeoButton/useColumnGeo';

import styles from './styles.module.css';

const SITE_URL = 'https://goframe.org';
const PUBLISHER = {
  '@type': 'Organization',
  name: 'GoFrame',
  url: SITE_URL,
  logo: {
    '@type': 'ImageObject',
    url: `${SITE_URL}/img/logo2.png`,
  },
};
const AUTHOR = {
  '@type': 'Organization',
  name: 'GoFrame Team',
  url: 'https://github.com/gogf/gf',
};

type ArticleGitDate = {
  updated: string;
  published: string;
};

type ArticleDatePluginData = {
  dates?: Record<string, ArticleGitDate>;
  listPages?: Record<string, true>;
};

function normalizePermalink(permalink: string): string {
  return permalink.length > 1 && permalink.endsWith('/')
    ? permalink.slice(0, -1)
    : permalink;
}

function normalizeKeywords(raw: unknown): string[] {
  if (!raw) {
    return [];
  }
  if (Array.isArray(raw)) {
    return raw.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof raw === 'string') {
    return raw
      .split(/[,，]/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

function dayFromValue(value: unknown): string | undefined {
  if (typeof value === 'number') {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? undefined : d.toISOString().slice(0, 10);
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime())
      ? undefined
      : value.toISOString().slice(0, 10);
  }
  if (typeof value === 'string') {
    const match = /^(\d{4}-\d{2}-\d{2})/.exec(value.trim());
    return match?.[1];
  }
  return undefined;
}

function extractArticleSection(source: string, isEn: boolean): string {
  const rel = source
    .replace(/^@site\//, '')
    .replace(
      /^(?:i18n\/[^/]+\/docusaurus-plugin-content-docs\/current|versioned_docs\/version-[^/]+|docs)\//,
      '',
    );
  if (rel.startsWith('quick/')) {
    return isEn ? 'Quick Start' : '快速开始';
  }
  if (rel.startsWith('ai/')) {
    return isEn ? 'AI Assisted Development' : 'AI 辅助开发';
  }
  if (rel.startsWith('examples/')) {
    return isEn ? 'Examples' : '示例项目';
  }
  if (rel.startsWith('course/')) {
    return isEn ? 'Tutorials' : '实战教程';
  }
  if (rel.startsWith('community/')) {
    return isEn ? 'Community' : '社区交流';
  }
  if (rel.startsWith('release/')) {
    return isEn ? 'Release Notes' : '版本发布记录';
  }
  if (rel.startsWith('docs/')) {
    const sub = rel.slice('docs/'.length).split('/')[0] || '';
    if (isEn) {
      const enMap: Record<string, string> = {
        核心组件: 'Core Components',
        WEB服务开发: 'Web Server',
        微服务开发: 'Microservices',
        服务可观测性: 'Observability',
        组件列表: 'Components',
        框架设计: 'Framework Design',
        开发工具: 'Development Tools',
        项目部署: 'Deployment',
        其他资料: 'References',
      };
      return enMap[sub] || 'Documentation';
    }
    return sub || '开发文档';
  }
  return isEn ? 'Documentation' : '开发文档';
}

function useArticleDatesMeta(source: string | undefined) {
  const pluginData = usePluginData('article-dates') as
    | ArticleDatePluginData
    | undefined;
  const key = source ? source.replace(/^@site\//, '') : '';
  return {
    git: key ? pluginData?.dates?.[key] : undefined,
    isCategoryList: Boolean(key && pluginData?.listPages?.[key]),
  };
}

function DocSeoHead({
  isCurrentVersion,
  isCategoryList,
  git,
  columnGeo,
}: {
  isCurrentVersion: boolean;
  isCategoryList: boolean;
  git?: ArticleGitDate;
  columnGeo: ResolvedDocColumnGeo | null;
}): JSX.Element | null {
  const {metadata, frontMatter} = useDoc();
  const versionMeta = useDocsVersion();
  const {i18n} = useDocusaurusContext();

  if (metadata.draft || metadata.unlisted) {
    return null;
  }

  const isEn = i18n.currentLocale === 'en';
  const htmlLang = isEn ? 'en-US' : 'zh-Hans';
  const permalink = normalizePermalink(metadata.permalink);
  const canonicalUrl = `${SITE_URL}${permalink}`;
  const markdownUrl = `${canonicalUrl}.md`;
  const columnLlmsUrl =
    isCurrentVersion && columnGeo
      ? `${SITE_URL}${columnGeo.nearest.llmsPath}`
      : null;
  const section = extractArticleSection(metadata.source, isEn);
  const keywords = normalizeKeywords(frontMatter.keywords);

  const fmPublished = dayFromValue((frontMatter as {date?: unknown}).date);
  const fmUpdated = dayFromValue(
    (frontMatter.last_update as {date?: unknown} | undefined)?.date,
  );
  const docUpdated = dayFromValue(metadata.lastUpdatedAt);
  const updated = fmUpdated ?? git?.updated ?? docUpdated ?? fmPublished;
  const rawPublished = fmPublished ?? git?.published ?? updated;
  const published =
    rawPublished && updated && rawPublished > updated ? updated : rawPublished;

  if (isCategoryList) {
    if (!isCurrentVersion) {
      return null;
    }
    return (
      <Head>
        <link
          rel="alternate"
          type="text/markdown"
          href={markdownUrl}
          title={`${metadata.title} (Markdown)`}
        />
        {columnLlmsUrl && columnGeo && (
          <link
            rel="alternate"
            type="text/plain"
            href={columnLlmsUrl}
            title={`${columnGeo.nearest.title} (LLMs Index)`}
          />
        )}
      </Head>
    );
  }

  const structuredData: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: metadata.title,
    description:
      metadata.description ||
      (typeof frontMatter.description === 'string'
        ? frontMatter.description
        : '') ||
      metadata.title,
    url: canonicalUrl,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonicalUrl,
    },
    author: AUTHOR,
    publisher: PUBLISHER,
    inLanguage: htmlLang,
    articleSection: section,
    version: versionMeta.label,
    isPartOf: {
      '@type': 'WebSite',
      name: isEn ? 'GoFrame Documentation' : 'GoFrame 官方文档',
      url: isEn ? `${SITE_URL}/en` : SITE_URL,
    },
  };

  if (published) {
    structuredData.datePublished = published;
  }
  if (updated) {
    structuredData.dateModified = updated;
  }
  if (keywords.length > 0) {
    structuredData.keywords = keywords;
  }

  return (
    <>
      <Head>
        {isCurrentVersion && (
          <link
            rel="alternate"
            type="text/markdown"
            href={markdownUrl}
            title={`${metadata.title} (Markdown)`}
          />
        )}
        {columnLlmsUrl && columnGeo && (
          <link
            rel="alternate"
            type="text/plain"
            href={columnLlmsUrl}
            title={`${columnGeo.nearest.title} (LLMs Index)`}
          />
        )}
        <meta property="og:type" content="article" />
        <meta property="article:section" content={section} />
        {published && (
          <meta property="article:published_time" content={published} />
        )}
        {updated && <meta property="article:modified_time" content={updated} />}
      </Head>
      <StructuredData data={structuredData} />
    </>
  );
}

function useDocTOC() {
  const {frontMatter, toc} = useDoc();
  const windowSize = useWindowSize();

  const hidden = frontMatter.hide_table_of_contents;
  const canRender = !hidden && toc.length > 0;

  const mobile = canRender ? <DocItemTOCMobile /> : undefined;

  const desktop =
    canRender && (windowSize === 'desktop' || windowSize === 'ssr') ? (
      <DocItemTOCDesktop />
    ) : undefined;

  return {
    hidden,
    mobile,
    desktop,
  };
}

export default function DocItemLayout({children}: Props): JSX.Element {
  const docTOC = useDocTOC();
  const {metadata} = useDoc();
  const versionMeta = useDocsVersion();
  const {git, isCategoryList} = useArticleDatesMeta(metadata.source);

  const isCurrentVersion =
    versionMeta.version === 'current' || versionMeta.isLast;
  const canShowGeo =
    isCurrentVersion && !metadata.draft && !metadata.unlisted;
  const columnGeo = useDocColumnGeo(
    canShowGeo ? metadata.source : undefined,
    canShowGeo ? metadata.permalink : undefined,
  );

  return (
    <div className="row">
      <DocSeoHead
        isCurrentVersion={isCurrentVersion}
        isCategoryList={isCategoryList}
        git={git}
        columnGeo={columnGeo}
      />
      <div className={clsx('col', !docTOC.hidden && styles.docItemCol)}>
        <ContentVisibility metadata={metadata} />
        <DocVersionBanner />
        <div className={styles.docItemContainer}>
          <article>
            <div className={styles.docTopBar}>
              <div className={styles.breadcrumbsWrap}>
                <DocBreadcrumbs />
              </div>
              {canShowGeo && (
                <div className={styles.docActions}>
                  <CopyMarkdownButton
                    permalink={metadata.permalink}
                    trailing={
                      <ColumnGeoButton
                        source={metadata.source}
                        permalink={metadata.permalink}
                        variant="inline-icon"
                      />
                    }
                  />
                </div>
              )}
            </div>
            <DocVersionBadge />
            {docTOC.mobile}
            <DocItemContent>{children}</DocItemContent>
            <DocItemFooter />
          </article>
          <DocItemPaginator />
        </div>
      </div>
      {docTOC.desktop && <div className="col col--3">{docTOC.desktop}</div>}
    </div>
  );
}
