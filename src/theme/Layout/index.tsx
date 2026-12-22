import React, {Suspense, useEffect, useState} from 'react';
import Head from '@docusaurus/Head';
import {useLocation} from '@docusaurus/router';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import useIsBrowser from '@docusaurus/useIsBrowser';
import type {WrapperProps} from '@docusaurus/types';
import Layout from '@theme-original/Layout';
import type LayoutType from '@theme/Layout';

const SITE_URL = 'https://goframe.org';
const HIGHLIGHT_QUERY_RE = /(?:^|[?&])hl=/;

// Lazy-load SearchMatchLocator (and its OverviewRuler/searchJump deps) ONLY
// when a visitor actually arrives with `?hl=...` search-jump parameters.
const LazySearchMatchLocator = React.lazy(
  () => import('@site/src/components/SearchMatchLocator'),
);

type Props = WrapperProps<typeof LayoutType>;

export default function LayoutWrapper(props: Props): JSX.Element {
  const {i18n} = useDocusaurusContext();
  const isBrowser = useIsBrowser();
  const location = useLocation();
  const isEn = i18n.currentLocale === 'en';
  const origin = isEn ? `${SITE_URL}/en` : SITE_URL;

  const hasHighlightParam = HIGHLIGHT_QUERY_RE.test(location.search);
  const [locatorActivated, setLocatorActivated] = useState<boolean>(false);

  useEffect(() => {
    if (isBrowser && hasHighlightParam) {
      setLocatorActivated(true);
    }
  }, [isBrowser, hasHighlightParam]);

  return (
    <>
      <Head>
        <link
          rel="alternate"
          type="text/plain"
          href={`${origin}/llms.txt`}
          title={isEn ? 'GoFrame LLMs.txt Index' : 'GoFrame LLMs.txt 索引'}
        />
        <link
          rel="alternate"
          type="application/atom+xml"
          href={`${origin}/feed.xml`}
          title={isEn ? 'GoFrame Docs Atom Feed' : 'GoFrame 官方文档 Atom 订阅'}
        />
        <link
          rel="alternate"
          type="application/feed+json"
          href={`${origin}/feed.json`}
          title={isEn ? 'GoFrame Docs JSON Feed' : 'GoFrame 官方文档 JSON 订阅'}
        />
      </Head>
      <Layout {...props} />
      {isBrowser && (locatorActivated || hasHighlightParam) && (
        <Suspense fallback={null}>
          <LazySearchMatchLocator />
        </Suspense>
      )}
    </>
  );
}
