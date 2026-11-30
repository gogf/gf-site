import React from 'react';
import Head from '@docusaurus/Head';

interface StructuredDataProps {
  data: object;
}

/**
 * Component for injecting JSON-LD structured data into pages so search engines
 * and AI agents can reliably parse authorship, dates, hierarchy, and entities.
 */
export default function StructuredData({
  data,
}: StructuredDataProps): JSX.Element {
  return (
    <Head>
      <script type="application/ld+json">{JSON.stringify(data)}</script>
    </Head>
  );
}
