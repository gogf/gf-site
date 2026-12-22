import React from 'react';
import clsx from 'clsx';
import styles from './styles.module.css';

interface BadgeItem {
  href: string;
  src: string;
  alt: string;
  title: string;
}

interface HomeBadgesProps {
  /** Accessible label for the badge collection region. */
  ariaLabel?: string;
}

// Primary engineering & quality status badges (row 1).
const PRIMARY_BADGES: BadgeItem[] = [
  {
    href: 'https://pkg.go.dev/github.com/gogf/gf/v2',
    src: 'https://pkg.go.dev/badge/github.com/gogf/gf/v2.svg',
    alt: 'Go Reference',
    title: 'Go Reference (pkg.go.dev)',
  },
  {
    href: 'https://github.com/gogf/gf/blob/master/go.mod',
    src: 'https://img.shields.io/github/go-mod/go-version/gogf/gf?style=flat',
    alt: 'Go Version',
    title: 'Minimum Go Version',
  },
  {
    href: 'https://github.com/gogf/gf/actions/workflows/ci-main.yml',
    src: 'https://img.shields.io/github/actions/workflow/status/gogf/gf/ci-main.yml?branch=master&label=CI&style=flat',
    alt: 'GoFrame CI',
    title: 'GoFrame Main CI Workflow Status',
  },
  {
    href: 'https://github.com/gogf/gf/actions/workflows/golangci-lint.yml',
    src: 'https://img.shields.io/github/actions/workflow/status/gogf/gf/golangci-lint.yml?branch=master&label=golangci-lint&style=flat',
    alt: 'golangci-lint',
    title: 'golangci-lint Code Quality Check',
  },
  {
    href: 'https://codecov.io/gh/gogf/gf',
    src: 'https://codecov.io/gh/gogf/gf/branch/master/graph/badge.svg',
    alt: 'Code Coverage',
    title: 'Test Code Coverage (Codecov)',
  },
  {
    href: 'https://github.com/gogf/gf',
    src: 'https://img.shields.io/badge/production-ready-blue.svg?style=flat',
    alt: 'Production Ready',
    title: 'Production Ready',
  },
  {
    href: 'https://github.com/gogf/gf/blob/master/LICENSE',
    src: 'https://img.shields.io/github/license/gogf/gf.svg?style=flat',
    alt: 'License',
    title: 'MIT License',
  },
];

// Release & GitHub community activity badges (row 2).
const COMMUNITY_BADGES: BadgeItem[] = [
  {
    href: 'https://github.com/gogf/gf/releases',
    src: 'https://img.shields.io/github/v/release/gogf/gf?style=flat',
    alt: 'Release',
    title: 'Latest GitHub Release',
  },
  {
    href: 'https://github.com/gogf/gf/pulls',
    src: 'https://img.shields.io/github/issues-pr/gogf/gf?style=flat',
    alt: 'GitHub pull requests',
    title: 'Open Pull Requests',
  },
  {
    href: 'https://github.com/gogf/gf/pulls?q=is%3Apr+is%3Aclosed',
    src: 'https://img.shields.io/github/issues-pr-closed/gogf/gf?style=flat',
    alt: 'GitHub closed pull requests',
    title: 'Closed Pull Requests',
  },
  {
    href: 'https://github.com/gogf/gf/issues',
    src: 'https://img.shields.io/github/issues/gogf/gf?style=flat',
    alt: 'GitHub issues',
    title: 'Open Issues',
  },
  {
    href: 'https://github.com/gogf/gf/issues?q=is%3Aissue+is%3Aclosed',
    src: 'https://img.shields.io/github/issues-closed/gogf/gf?style=flat',
    alt: 'GitHub closed issues',
    title: 'Closed Issues',
  },
  {
    href: 'https://github.com/gogf/gf/stargazers',
    src: 'https://img.shields.io/github/stars/gogf/gf?style=flat',
    alt: 'GitHub Stars',
    title: 'GitHub Stargazers',
  },
  {
    href: 'https://github.com/gogf/gf/forks',
    src: 'https://img.shields.io/github/forks/gogf/gf?style=flat',
    alt: 'GitHub Forks',
    title: 'GitHub Forks',
  },
];

const BADGE_ROWS: BadgeItem[][] = [PRIMARY_BADGES, COMMUNITY_BADGES];

/**
 * Shared badge strip rendered beneath the homepage hero logo across locales.
 * Centralizes badge URLs, responsive layout, and dark-mode visual polish so
 * zh-Hans and en homepages never drift out of sync.
 */
export default function HomeBadges({
  ariaLabel = 'GoFrame project status badges',
}: HomeBadgesProps): JSX.Element {
  return (
    <div
      className={clsx('logo-badges', styles.badgeGroups)}
      role="region"
      aria-label={ariaLabel}
    >
      {BADGE_ROWS.map((row, rowIndex) => (
        <div key={rowIndex} className={styles.badgeRow}>
          {row.map((badge) => (
            <a
              key={badge.alt}
              href={badge.href}
              target="_blank"
              rel="noopener noreferrer"
              title={badge.title}
              className={styles.badgeLink}
            >
              <img
                src={badge.src}
                alt={badge.alt}
                height={20}
                decoding="async"
                className={styles.badgeImage}
              />
            </a>
          ))}
        </div>
      ))}
    </div>
  );
}
