import React, {
  isValidElement,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import clsx from 'clsx';
import {translate} from '@docusaurus/Translate';
import useIsomorphicLayoutEffect from '@docusaurus/useIsomorphicLayoutEffect';
import {ChevronDown} from 'lucide-react';
import CodeBlock from '@theme-original/CodeBlock';
import {EXPAND_CODEBLOCK_EVENT} from '@site/src/components/SearchPage/constants';

import styles from './styles.module.css';

// Preview is about 15 lines. Only blocks clearly taller than that collapse,
// so a block that is only a few lines over the window stays fully open.
const PREVIEW_LINES = 15;
const COLLAPSE_AFTER_LINES = 24;
const FADE_HEIGHT = '5rem';

type PreviewStyle = CSSProperties & {
  '--code-preview-lines': string;
  '--code-preview-fade': string;
};

const previewStyle: PreviewStyle = {
  '--code-preview-lines': String(PREVIEW_LINES),
  '--code-preview-fade': FADE_HEIGHT,
};

function nodeToText(node: ReactNode): string | null {
  if (typeof node === 'string') {
    return node;
  }
  if (typeof node === 'number') {
    return String(node);
  }
  if (node == null || typeof node === 'boolean') {
    return '';
  }
  if (Array.isArray(node)) {
    let text = '';
    for (const child of node) {
      const part = nodeToText(child);
      if (part == null) {
        return null;
      }
      text += part;
    }
    return text;
  }
  if (isValidElement(node)) {
    const props = node.props as {children?: ReactNode};
    return nodeToText(props.children);
  }
  return null;
}

function countCodeLines(children: ReactNode): number | null {
  const text = nodeToText(children);
  if (text == null) {
    return null;
  }
  const normalized = text.replace(/\n$/, '');
  if (normalized.length === 0) {
    return 0;
  }
  return normalized.split('\n').length;
}

function contentOverflows(pre: HTMLElement): boolean | null {
  if (pre.getClientRects().length === 0) {
    return null;
  }
  const code = pre.querySelector('code');
  const measured = code ?? pre;
  const style = getComputedStyle(measured);
  const lineHeight = parseFloat(style.lineHeight);
  const pad = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
  if (!Number.isFinite(lineHeight) || lineHeight <= 0) {
    return null;
  }
  // The inner code keeps its full height when the pre is clipped.
  const height = measured.offsetHeight;
  if (height < 1) {
    return null;
  }
  return height >= pad + lineHeight * COLLAPSE_AFTER_LINES - 1;
}

export default function CodeBlockWrapper(
  props: React.ComponentProps<typeof CodeBlock>,
): JSX.Element {
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const collapseScrollRef = useRef(false);
  const lineCount = countCodeLines(props.children);
  const [collapsible, setCollapsible] = useState(
    lineCount != null && lineCount > COLLAPSE_AFTER_LINES,
  );
  const [expanded, setExpanded] = useState(false);
  const collapsed = collapsible && !expanded;

  const expandLabel = translate({
    id: 'theme.CodeBlock.expand',
    message: '展开代码',
    description: 'The expand button label on collapsible code blocks',
  });
  const collapseLabel = translate({
    id: 'theme.CodeBlock.collapse',
    message: '收起代码',
    description: 'The collapse button label on collapsible code blocks',
  });

  useIsomorphicLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) {
      return undefined;
    }
    const pre = root.querySelector('pre');
    if (!pre) {
      return undefined;
    }

    const measure = () => {
      const overflows = contentOverflows(pre);
      if (overflows == null) {
        return;
      }
      setCollapsible(overflows);
    };

    measure();
    const target = pre.querySelector('code') ?? pre;
    const observer = new ResizeObserver(measure);
    observer.observe(target);
    return () => observer.disconnect();
  }, [props.children]);

  useIsomorphicLayoutEffect(() => {
    if (!collapsible && expanded) {
      setExpanded(false);
    }
  }, [collapsible, expanded]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) {
      return undefined;
    }
    const handleExpandRequest = () => {
      setExpanded(true);
    };
    root.addEventListener(EXPAND_CODEBLOCK_EVENT, handleExpandRequest);
    return () => {
      root.removeEventListener(EXPAND_CODEBLOCK_EVENT, handleExpandRequest);
    };
  }, []);

  useIsomorphicLayoutEffect(() => {
    if (!collapseScrollRef.current) {
      return;
    }
    collapseScrollRef.current = false;
    const root = rootRef.current;
    if (!root) {
      return;
    }
    const navbar = document.querySelector('.navbar');
    const navbarHeight = navbar?.getBoundingClientRect().height ?? 60;
    const top = root.getBoundingClientRect().top;
    if (top < navbarHeight + 8) {
      window.scrollTo({
        top: Math.max(0, window.scrollY + top - navbarHeight - 12),
      });
    }
  }, [expanded]);

  const toggle = () => {
    setExpanded((open) => {
      if (open) {
        collapseScrollRef.current = true;
      }
      return !open;
    });
  };

  return (
    <div
      ref={rootRef}
      className={clsx(styles.shell, collapsible && styles.collapsible)}>
      <div
        className={styles.clip}
        data-collapsed={collapsed ? 'true' : undefined}
        style={previewStyle}>
        <CodeBlock {...props} />
        {collapsed && <div className={styles.fade} aria-hidden="true" />}
      </div>
      {collapsible && (
        <button
          ref={buttonRef}
          type="button"
          className={clsx(styles.toggle, expanded && styles.toggleExpanded)}
          aria-expanded={expanded}
          onClick={toggle}>
          <ChevronDown
            className={styles.chevron}
            size={16}
            strokeWidth={1.75}
            aria-hidden="true"
          />
          {expanded ? collapseLabel : expandLabel}
        </button>
      )}
    </div>
  );
}
