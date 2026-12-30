const LATEST_VERSION_LABEL = '2.10.x(Latest)';
const SITE_LITE = process.env.GF_SITE_LITE === '1';
const SITE_LOCALE = process.env.GF_SITE_LOCALE || 'zh';
const LITE_DEFAULT_LOCALE = SITE_LOCALE === 'en' ? 'en' : 'zh-Hans';
const LITE_LOCALES =
  SITE_LOCALE === 'zh-en' ? ['zh-Hans', 'en'] : [LITE_DEFAULT_LOCALE];
const SITE_VERSION = process.env.GF_SITE_VERSION || 'current';
const LITE_ARCHIVED_VERSION =
  SITE_LITE && SITE_VERSION !== 'current' ? SITE_VERSION : undefined;

import fs from 'fs';
import path from 'path';
import type { Options as IdealImageOptions } from '@docusaurus/plugin-ideal-image';
import type * as Preset from '@docusaurus/preset-classic';
import type { Config } from '@docusaurus/types';
import { themes as prismThemes } from 'prism-react-renderer';
import remarkCjkFriendly from 'remark-cjk-friendly/parseOnly';
import remarkCjkFriendlyGfmStrikethrough from 'remark-cjk-friendly-gfm-strikethrough/parseOnly';

const { skipStaticMarkdownImages } = require('./plugins/static-image-exclude-plugin');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { buildSitemapMetadata } = require('./plugins/article-dates');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const remarkTableAutoNowrap = require('./plugins/remark-table-auto-nowrap');

// CommonMark treats CJK letters as neither spaces nor punctuation, so ** and ~~
// fail to open or close when one side is CJK and the other is a symbol
// (backtick, fullwidth bracket, period, quote). These plugins only relax that
// flanking rule. Docs, blog, and pages each own their Markdown pipeline.
const sharedRemarkPlugins = [
  remarkCjkFriendly,
  remarkCjkFriendlyGfmStrikethrough,
  remarkTableAutoNowrap,
];

function readLiteSidebarIds() {
  if (!LITE_ARCHIVED_VERSION) {
    return [];
  }
  const file = path.join(
    __dirname,
    'versioned_sidebars',
    `version-${LITE_ARCHIVED_VERSION}-sidebars.json`,
  );
  if (!fs.existsSync(file)) {
    return [];
  }
  return Object.keys(JSON.parse(fs.readFileSync(file, 'utf8')));
}

const LITE_SIDEBAR_IDS = readLiteSidebarIds();

function resolveSidebarId(id: string) {
  if (!LITE_ARCHIVED_VERSION) {
    return id;
  }
  if (LITE_SIDEBAR_IDS.includes(id)) {
    return id;
  }
  return LITE_SIDEBAR_IDS.includes('tutorialSidebar') ? 'tutorialSidebar' : null;
}

const QUICK_SIDEBAR_ID = resolveSidebarId('quickSidebar');
const MAIN_SIDEBAR_ID = resolveSidebarId('mainSidebar');
const EXAMPLES_SIDEBAR_ID = resolveSidebarId('examplesSidebar');
const RELEASE_SIDEBAR_ID = resolveSidebarId('releaseSidebar');
const AI_SIDEBAR_ID = resolveSidebarId('aiSidebar');

function geti18nTitle() {
  switch (process.env.DOCUSAURUS_CURRENT_LOCALE) {
    case 'en':
      return 'GoFrame - A powerful framework for faster, easier, and more efficient project development';
    default:
      return 'GoFrame官网 - 类似PHP-Laravel,Java-SpringBoot的Go语言开发框架';
  }
}

function getFooterFollowUs() {
  switch (process.env.DOCUSAURUS_CURRENT_LOCALE) {
    case 'en':
      return 'Follow Us On WeChat';
    default:
      return '微信关注我们';
  }
}

// https://docusaurus.io/docs/api/plugins/@docusaurus/plugin-content-docs#markdown-front-matter
// https://docusaurus.io/zh-CN/docs/api/docusaurus-config
const config: Config = {
  title: geti18nTitle(),
  tagline:
    'A powerful framework for faster, easier, and more efficient project development',
  favicon: '/favicon.ico',
  url: 'https://goframe.org/',
  baseUrl: '/',
  trailingSlash: false,
  organizationName: 'gogf',
  projectName: 'gf',
  onBrokenLinks: 'warn',
  onBrokenMarkdownLinks: 'warn',
  // 多语言配置
  i18n: {
    defaultLocale: SITE_LITE ? LITE_DEFAULT_LOCALE : 'zh-Hans',
    locales: SITE_LITE ? LITE_LOCALES : ['zh-Hans', 'en'],
    path: 'i18n',
    localeConfigs: {
      en: {
        label: 'English',
        direction: 'ltr',
        htmlLang: 'en-US',
        calendar: 'gregory',
        path: 'en',
      },
    },
  },
  headTags: [
    {
      tagName: 'script',
      attributes: {},
      innerHTML: `(function(){try{var d=document.documentElement;d.dataset.mermaidJs='1';var raw=sessionStorage.getItem('goframe:mermaid-heights:v1');if(!raw)return;var data=JSON.parse(raw);if(!data||typeof data!=='object'||Math.abs((window.innerWidth||0)-(data.vw||0))>120)return;var map=data.h;if(!map||typeof map!=='object')return;var css='';for(var k in map){var v=map[k];if(/^[a-z0-9]+$/.test(k)&&typeof v==='number'&&v>=60&&v<=3000){css+='html[data-mermaid-js="1"] [data-mermaid-key="'+k+'"]{--mermaid-cached-height:'+Math.round(v)+'px}';}}if(css){var st=document.createElement('style');st.id='mermaid-height-cache';st.textContent=css;document.head.appendChild(st);}}catch(e){}})();`,
    },
  ],
  // https://www.docusaurus.cn/blog/releases/3.6#docusaurus-faster
  future: {
    experimental_faster: true,
  },
  // 启用 Markdown 中的 Mermaid 支持
  markdown: {
    mermaid: true,
  },
  // 配置 Mermaid 主题
  themes: ['@docusaurus/theme-mermaid'],
  presets: [
    [
      'classic',
      {
        // Will be passed to @docusaurus/plugin-content-docs (false to disable)
        docs: {
          routeBasePath: '/',
          sidebarPath: require.resolve('./sidebars.ts'),
          lastVersion: LITE_ARCHIVED_VERSION ?? 'current',
          includeCurrentVersion: !LITE_ARCHIVED_VERSION,
          ...(LITE_ARCHIVED_VERSION
            ? { onlyIncludeVersions: [LITE_ARCHIVED_VERSION] }
            : {}),
          // https://docusaurus.io/docs/versioning
          versions: LITE_ARCHIVED_VERSION
            ? { [LITE_ARCHIVED_VERSION]: { label: LITE_ARCHIVED_VERSION } }
            : { current: { label: LATEST_VERSION_LABEL } },
          // 编辑当前页面的配置
          editUrl: 'https://github.com/gogf/gf-site/blob/main/',
          // 显示更新时间和作者
          showLastUpdateTime: true,
          showLastUpdateAuthor: true,
          // 在默认 remark 插件之前运行，跳过 /markdown/ 路径图片的 webpack 处理
          // 避免 static/markdown 的图片被重复打包到 build/assets/images/
          beforeDefaultRemarkPlugins: [skipStaticMarkdownImages],
          remarkPlugins: sharedRemarkPlugins,
        },
        // Will be passed to @docusaurus/plugin-content-blog (false to disable)
        blog: {
          remarkPlugins: sharedRemarkPlugins,
        },
        // Will be passed to @docusaurus/plugin-content-pages (false to disable)
        pages: {
          remarkPlugins: sharedRemarkPlugins,
        },
        // Will be passed to @docusaurus/theme-classic.
        theme: {
          customCss: require.resolve('./src/css/custom.css'),
        },
        sitemap: {
          lastmod: 'date',
          changefreq: 'weekly',
          priority: 0.5,
          ignorePatterns: ['/search', '/en/search', '/tags/**', '/en/tags/**'],
          filename: 'sitemap.xml',
          createSitemapItems: async (params) => {
            const { defaultCreateSitemapItems, ...rest } = params;
            const items = await defaultCreateSitemapItems(rest);
            const { permalinkDates } = buildSitemapMetadata(__dirname);
            const versionPrefixRe = /^\/(?:en\/)?\d+\.\d+\.x(?:\/|$)/;
            const highPriorityRe = /^\/(?:en\/)?(?:preface|quick(?:\/|$)|ai(?:\/|$))/;
            return items.map((item) => {
              let pathname = '/';
              try {
                pathname = new URL(item.url).pathname;
              } catch {
                pathname = '/';
              }
              const normalized =
                pathname.length > 1 && pathname.endsWith('/')
                  ? pathname.slice(0, -1)
                  : pathname;
              const dates = permalinkDates.get(normalized);
              let priority = item.priority;
              if (normalized === '/' || normalized === '/en') {
                priority = 1.0;
              } else if (versionPrefixRe.test(normalized)) {
                priority = 0.3;
              } else if (highPriorityRe.test(normalized)) {
                priority = 0.8;
              } else if (dates) {
                priority = 0.7;
              }
              return {
                ...item,
                priority,
                ...(dates?.updated ? { lastmod: dates.updated } : {}),
              };
            });
          },
        },
      } satisfies Preset.Options,
    ],
  ],
  plugins: [
    require.resolve('./plugins/article-dates'),
    require.resolve('./plugins/ai-ready'),
    require.resolve('./plugins/legacy-redirects'),
    [
      'ideal-image',
      {
        quality: 70,
        max: 1030,
        min: 640,
        steps: 2,
        // Use false to debug, but it incurs huge perf costs
        disableInDev: true,
      } satisfies IdealImageOptions,
    ],
    require.resolve('./plugins/version-filter-plugin'),
  ],
  themeConfig: {
    metadata: [
      {
        name: 'keywords',
        content:
          'GoFrame, Go开发框架, Golang企业框架, 高性能Go框架, 微服务开发, 开箱即用组件, 数据校验, 跨平台支持, 开发文档, 社区支持',
      },
      {
        name: 'description',
        content:
          'GoFrame是一款高性能、模块化的Go语言企业级开发框架，提供丰富的组件支持，可快速构建稳定的Web应用和微服务。具备出色的跨平台兼容性和详尽的使用文档，支持团队高效开发与交付。',
      },
    ],
    colorMode: {
      defaultMode: 'light',
      disableSwitch: false,
      respectPrefersColorScheme: false,
    },
    navbar: {
      title: '',
      logo: {
        alt: 'GoFrame Logo',
        src: '/img/logo2.png',
      },
      items: [
        {
          label: '快速开始',
          position: 'left',
          to: '/preface',
          items: [
            ...(QUICK_SIDEBAR_ID
              ? [
                  {
                    label: '快速开始',
                    type: 'docSidebar' as const,
                    sidebarId: QUICK_SIDEBAR_ID,
                  },
                ]
              : []),
            ...(EXAMPLES_SIDEBAR_ID
              ? [
                  {
                    label: '功能示例',
                    type: 'docSidebar' as const,
                    sidebarId: EXAMPLES_SIDEBAR_ID,
                  },
                ]
              : []),
            ...(RELEASE_SIDEBAR_ID
              ? [
                  {
                    label: '发布记录',
                    type: 'docSidebar' as const,
                    sidebarId: RELEASE_SIDEBAR_ID,
                  },
                ]
              : []),
          ],
        },
        ...(MAIN_SIDEBAR_ID
          ? [
              {
                label: '开发手册',
                position: 'left' as const,
                type: 'docSidebar' as const,
                sidebarId: MAIN_SIDEBAR_ID,
              },
            ]
          : []),
        {
          label: '社区教程',
          position: 'left',
          to: '/course',
          items: [
            {
              label: '视频入门教程',
              to: '/course/bilibili-video',
            },
            {
              label: '入门实战教程-星辰英语本',
              to: '/course/starbook',
            },
            {
              label: '微服务实战教程-比邻英语本',
              to: '/course/proxima-book',
            },
          ],
        },
        {
          label: '社区案例',
          position: 'left',
          to: '/showcase',
        },
        {
          label: '社区交流',
          position: 'left',
          to: '/share/group',
          activeBaseRegex: `share|articles|supportus`,
        },
        ...(AI_SIDEBAR_ID
          ? [
              {
                label: 'AI Coding',
                position: 'left' as const,
                className: 'navbar-new-link',
                type: 'docSidebar' as const,
                sidebarId: AI_SIDEBAR_ID,
              },
            ]
          : []),

        // 右边导航栏
        {
          type: 'docsVersionDropdown',
          position: 'right' as const,
          dropdownActiveClassDisabled: true,
        },
        {
          type: 'localeDropdown',
          position: 'right' as const,
        },
        {
          href: 'https://github.com/gogf/gf',
          position: 'right' as const,
          className: 'header-github-link',
        },
      ],
    },
    // toc目录层级显示设置
    tableOfContents: {
      minHeadingLevel: 2,
      maxHeadingLevel: 3,
    },
    footer: {
      links: [
        {
          title: getFooterFollowUs(),
          items: [
            {
              html: '<img src="/img/community/wechat-official.jpg" width="110" />',
            },
          ],
        },
      ],
      copyright: `Copyright ${new Date().getFullYear()} GoFrame OpenSource Team`,
    },
    // 代码块配置
    prism: {
      theme: prismThemes.okaidia,
      darkTheme: prismThemes.vsDark,
      defaultLanguage: 'go',
      additionalLanguages: ['bash', 'javascript', 'toml', 'ini', 'sql', 'docker', 'nginx', 'protobuf'], // 添加语言
      // 默认支持的语言 https://github.com/FormidableLabs/prism-react-renderer/blob/master/packages/generate-prism-languages/index.ts#L9-L23
      // 默认支持的语言 "markup","jsx","tsx","swift","kotlin","objectivec","js-extras","reason","rust","graphql","yaml","go","cpp","markdown","python","json"
    },
  } satisfies Preset.ThemeConfig,
  scripts: [
    {
      src: 'https://hm.baidu.com/hm.js?38f38a0626fd7805722db06243cd0fa7',
      async: true,
    },
    {
      src: 'https://cdn.wwads.cn/js/makemoney.js',
      async: true,
    },
  ],
};

export default config;
