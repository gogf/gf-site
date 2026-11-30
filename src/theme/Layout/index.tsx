import Head from '@docusaurus/Head';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import type { WrapperProps } from '@docusaurus/types';
import Layout from '@theme-original/Layout';
import type LayoutType from '@theme/Layout';

const SITE_URL = 'https://goframe.org';

type Props = WrapperProps<typeof LayoutType>;

export default function LayoutWrapper(props: Props): JSX.Element {
  const { i18n } = useDocusaurusContext();
  const isEn = i18n.currentLocale === 'en';
  const origin = isEn ? `${SITE_URL}/en` : SITE_URL;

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
    </>
  );
}
