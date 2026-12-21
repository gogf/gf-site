import React from 'react';

export interface IconProps {
  size?: number;
  strokeWidth?: number;
  className?: string;
}

export type SectionIconComponent = (props: IconProps) => JSX.Element;

function createSvgIcon(
  renderPaths: () => React.ReactNode,
  defaultStrokeWidth = 1.9,
): SectionIconComponent {
  return function SvgIcon({
    size = 16,
    strokeWidth = defaultStrokeWidth,
    className,
  }: IconProps): JSX.Element {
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
        {renderPaths()}
      </svg>
    );
  };
}

// General UI icons used by DocCard, DocCardList, and CategoryPageHeader
export const ArrowRightIcon = createSvgIcon(() => (
  <>
    <path d="M5 12h14" />
    <path d="m12 5 7 7-7 7" />
  </>
));

export const CheckIcon = createSvgIcon(
  () => <path d="M20 6 9 17l-5-5" />,
  2.4,
);

export const ExternalLinkIcon = createSvgIcon(
  () => (
    <>
      <path d="M15 3h6v6" />
      <path d="M10 14 21 3" />
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </>
  ),
  2,
);

export const FileTextIcon = createSvgIcon(() => (
  <>
    <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
    <path d="M14 2v4a2 2 0 0 0 2 2h4" />
    <path d="M10 9H8" />
    <path d="M16 13H8" />
    <path d="M16 17H8" />
  </>
));

export const FolderOpenIcon = createSvgIcon(() => (
  <>
    <path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2" />
  </>
));

export const LayersIcon = createSvgIcon(() => (
  <>
    <path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z" />
    <path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65" />
    <path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65" />
  </>
));

export const SparklesIcon = createSvgIcon(
  () => (
    <>
      <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
      <path d="M20 3v4" />
      <path d="M22 5h-4" />
      <path d="M4 17v2" />
      <path d="M5 18H3" />
    </>
  ),
  2,
);

// Semantic section icons tailored to GoFrame documentation pillars
const RocketIcon = createSvgIcon(() => (
  <>
    <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" />
    <path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" />
    <path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0" />
    <path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" />
  </>
));

const TerminalIcon = createSvgIcon(() => (
  <>
    <polyline points="4 17 10 11 4 5" />
    <line x1="12" x2="20" y1="19" y2="19" />
  </>
));

const CpuIcon = createSvgIcon(() => (
  <>
    <rect width="16" height="16" x="4" y="4" rx="2" />
    <rect width="6" height="6" x="9" y="9" rx="1" />
    <path d="M15 2v2" />
    <path d="M15 20v2" />
    <path d="M2 15h2" />
    <path d="M2 9h2" />
    <path d="M20 15h2" />
    <path d="M20 9h2" />
    <path d="M9 2v2" />
    <path d="M9 20v2" />
  </>
));

const DatabaseIcon = createSvgIcon(() => (
  <>
    <ellipse cx="12" cy="5" rx="9" ry="3" />
    <path d="M3 5v14a9 3 0 0 0 18 0V5" />
    <path d="M3 12a9 3 0 0 0 18 0" />
  </>
));

const PackageIcon = createSvgIcon(() => (
  <>
    <path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z" />
    <path d="M12 22V12" />
    <path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7" />
    <path d="m7.5 4.27 9 5.15" />
  </>
));

const GlobeIcon = createSvgIcon(() => (
  <>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
    <path d="M2 12h20" />
  </>
));

const NetworkIcon = createSvgIcon(() => (
  <>
    <rect x="16" y="16" width="6" height="6" rx="1" />
    <rect x="2" y="16" width="6" height="6" rx="1" />
    <rect x="9" y="2" width="6" height="6" rx="1" />
    <path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3" />
    <path d="M12 12V8" />
  </>
));

const ActivityIcon = createSvgIcon(() => (
  <path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2" />
));

const CloudIcon = createSvgIcon(() => (
  <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
));

const BookOpenIcon = createSvgIcon(() => (
  <>
    <path d="M12 7v14" />
    <path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" />
  </>
));

const BotIcon = createSvgIcon(() => (
  <>
    <path d="M12 8V4H8" />
    <rect width="16" height="12" x="4" y="8" rx="2" />
    <path d="M2 14h2" />
    <path d="M20 14h2" />
    <path d="M15 13v2" />
    <path d="M9 13v2" />
  </>
));

const GraduationCapIcon = createSvgIcon(() => (
  <>
    <path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z" />
    <path d="M22 10v6" />
    <path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5" />
  </>
));

const UsersIcon = createSvgIcon(() => (
  <>
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </>
));

const HistoryIcon = createSvgIcon(() => (
  <>
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
    <path d="M12 7v5l4 2" />
  </>
));

const CodeIcon = createSvgIcon(() => (
  <>
    <polyline points="16 18 22 12 16 6" />
    <polyline points="8 6 2 12 8 18" />
  </>
));

const SettingsIcon = createSvgIcon(() => (
  <>
    <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
    <circle cx="12" cy="12" r="3" />
  </>
));

const ShieldCheckIcon = createSvgIcon(() => (
  <>
    <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
    <path d="m9 12 2 2 4-4" />
  </>
));

const ZapIcon = createSvgIcon(() => (
  <path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z" />
));

const icons = {
  rocket: RocketIcon,
  layers: LayersIcon,
  terminal: TerminalIcon,
  cpu: CpuIcon,
  database: DatabaseIcon,
  package: PackageIcon,
  globe: GlobeIcon,
  network: NetworkIcon,
  activity: ActivityIcon,
  cloud: CloudIcon,
  book: BookOpenIcon,
  bot: BotIcon,
  graduation: GraduationCapIcon,
  users: UsersIcon,
  history: HistoryIcon,
  code: CodeIcon,
  settings: SettingsIcon,
  shield: ShieldCheckIcon,
  zap: ZapIcon,
} satisfies Record<string, SectionIconComponent>;

export type SectionIconName = keyof typeof icons;

const iconByPath: Record<string, SectionIconName> = {
  '/preface': 'rocket',
  '/quick': 'rocket',
  '/quick/scaffold': 'rocket',
  '/quick/scaffold-api': 'code',
  '/docs/design': 'layers',
  '/docs/cli': 'terminal',
  '/docs/core': 'cpu',
  '/docs/core/gcfg': 'settings',
  '/docs/core/glog': 'activity',
  '/docs/core/gerror': 'shield',
  '/docs/core/gcmd': 'terminal',
  '/docs/core/gvalid': 'shield',
  '/docs/core/gconv': 'code',
  '/docs/core/gview': 'book',
  '/docs/core/gcache': 'zap',
  '/docs/core/gres': 'package',
  '/docs/core/gdb': 'database',
  '/docs/core/gi18n': 'globe',
  '/docs/components': 'package',
  '/docs/components/database': 'database',
  '/docs/components/error': 'shield',
  '/docs/components/i18n': 'globe',
  '/docs/web': 'globe',
  '/docs/web/http-client': 'globe',
  '/docs/micro-service': 'network',
  '/docs/obs': 'activity',
  '/docs/deploy': 'cloud',
  '/docs/other': 'book',
  '/docs/install-go': 'terminal',
  '/ai': 'bot',
  '/ai/vibe-coding': 'bot',
  '/course': 'graduation',
  '/course/starbook': 'graduation',
  '/course/proxima-book': 'graduation',
  '/share': 'users',
  '/supportus': 'users',
  '/articles': 'users',
  '/release': 'history',
  '/release/v0.x': 'history',
  '/release/v1.x': 'history',
  '/examples': 'code',
  '/examples/database': 'database',
  '/examples/observability': 'activity',
  '/examples/registry': 'network',
  '/examples/practices': 'code',
};

function normalizeSectionPath(to: string): string {
  const withoutHash = to.split('#', 1)[0] ?? '';
  const withoutQuery = withoutHash.split('?', 1)[0] ?? '';
  const trimmed = withoutQuery.trim();
  if (!trimmed) {
    return '';
  }
  let normalized =
    trimmed.length > 1 && trimmed.endsWith('/')
      ? trimmed.slice(0, -1)
      : trimmed;
  normalized = normalized.toLowerCase();
  // Strip locale prefix (e.g. /en/docs/web -> /docs/web)
  if (normalized === '/en') {
    return '/';
  }
  if (normalized.startsWith('/en/')) {
    normalized = normalized.slice(3);
  }
  // Strip archived docs version prefix (e.g. /2.9.x/docs/web -> /docs/web)
  normalized = normalized.replace(/^\/\d+\.\d+\.x(?=\/|$)/, '') || '/';
  return normalized;
}

export function sectionIconForPath(
  to: string | undefined,
): SectionIconName | undefined {
  if (!to) {
    return undefined;
  }
  return iconByPath[normalizeSectionPath(to)];
}

export function getSectionIcon(name: SectionIconName): SectionIconComponent {
  return icons[name];
}
