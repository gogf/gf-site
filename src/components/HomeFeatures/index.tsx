import React from 'react';
import Link from '@docusaurus/Link';
import clsx from 'clsx';
import {
  Activity,
  Blocks,
  BookOpen,
  Bug,
  FileCode2,
  Languages,
  Layers,
  MonitorSmartphone,
  Network,
  PackageCheck,
  Puzzle,
  ShieldCheck,
  SlidersHorizontal,
  Terminal,
  Users,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import styles from './styles.module.css';

export type HomeFeatureIconName =
  | 'engineering'
  | 'outOfBox'
  | 'performance'
  | 'crossPlatform'
  | 'looseCoupling'
  | 'scalability'
  | 'documentation'
  | 'community'
  | 'configuration'
  | 'errorHandling'
  | 'validation'
  | 'codeGen'
  | 'apiDoc'
  | 'webMicroservice'
  | 'observability'
  | 'localization';

export interface HomeFeatureItem {
  icon: HomeFeatureIconName;
  title: string;
  description: string;
}

export interface HomeFeaturesProps {
  title: string;
  subtitle: string;
  items: HomeFeatureItem[];
  moreLabel: string;
  moreTo: string;
}

const FEATURE_ICONS: Record<HomeFeatureIconName, LucideIcon> = {
  engineering: Layers,
  outOfBox: PackageCheck,
  performance: Zap,
  crossPlatform: MonitorSmartphone,
  looseCoupling: Puzzle,
  scalability: Blocks,
  documentation: BookOpen,
  community: Users,
  configuration: SlidersHorizontal,
  errorHandling: Bug,
  validation: ShieldCheck,
  codeGen: Terminal,
  apiDoc: FileCode2,
  webMicroservice: Network,
  observability: Activity,
  localization: Languages,
};

/**
 * Shared homepage Features section rendered across locales so zh-Hans and en
 * homepages share consistent icon visuals, spacing, and dark-mode styling.
 */
export default function HomeFeatures({
  title,
  subtitle,
  items,
  moreLabel,
  moreTo,
}: HomeFeaturesProps): JSX.Element {
  return (
    <section>
      <div className="container mt-20">
        <h1 className="text-center largest font-bold">{title}</h1>
        <div className="text-center mb-10">{subtitle}</div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {items.map((item) => {
            const Icon = FEATURE_ICONS[item.icon];
            return (
              <div key={item.icon} className={styles.featureCell}>
                <div className={clsx('card p-8 box-border', styles.featureCard)}>
                  <h3 className={styles.featureTitle}>
                    <span className={styles.iconBox} aria-hidden="true">
                      <Icon size={18} strokeWidth={1.9} />
                    </span>
                    <span className={styles.titleText}>{item.title}</span>
                  </h3>
                  <div className="mb-2">{item.description}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="container mt-5 text-center">
        <Link
          className="button button--secondary button--md hover:bg-gray-200"
          to={moreTo}
          style={{width: '200px'}}>
          {moreLabel}
        </Link>
      </div>
    </section>
  );
}
