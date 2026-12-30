/**
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {CSSProperties, MouseEvent, PointerEvent, ReactNode} from 'react';
import {createPortal} from 'react-dom';
import ErrorBoundary from '@docusaurus/ErrorBoundary';
import {translate} from '@docusaurus/Translate';
import {ErrorBoundaryErrorMessageFallback} from '@docusaurus/theme-common';
import {
  MermaidContainerClassName,
  useMermaidConfig,
} from '@docusaurus/theme-mermaid/client';
import type {Props} from '@theme/Mermaid';
import {Maximize2, RotateCcw, X, ZoomIn, ZoomOut} from 'lucide-react';
import type {RenderResult} from 'mermaid';
import {TransformComponent, TransformWrapper} from 'react-zoom-pan-pinch';

import {
  allocateInstanceId,
  buildCacheKey,
  estimateDiagramHeight,
  getCachedMermaidResult,
  hashMermaidKey,
  rememberDiagramHeight,
  requestMermaidRender,
  scopeRenderResult,
  type CachedMermaidResult,
} from './renderer';
import styles from './styles.module.css';

/** A short tap on the canvas closes; pan and pinch do not. */
const TAP_CLOSE_MAX_MS = 400;
const TAP_CLOSE_MAX_MOVE_PX = 12;
const VIEWPORT_PREFETCH_MARGIN_PX = 400;
const MIN_SCALE = 0.5;
const MAX_SCALE = 8;

type ZoomBounds = {
  canZoomOut: boolean;
  canZoomIn: boolean;
};

function zoomBoundsFor(scale: number): ZoomBounds {
  return {
    canZoomOut: scale > MIN_SCALE + 0.001,
    canZoomIn: scale < MAX_SCALE - 0.001,
  };
}

type TapGesture = {
  pointerId: number;
  x: number;
  y: number;
  t: number;
  moved: boolean;
  extraPointers: boolean;
};

type ResolvedRenderState = {
  cacheKey: string;
  cached: CachedMermaidResult;
  scoped: RenderResult;
  animateIn: boolean;
};

function MermaidRenderResult({
  renderResult,
  className,
}: {
  renderResult: RenderResult;
  className?: string;
}): JSX.Element {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const div = ref.current!;
    renderResult.bindFunctions?.(div);
  }, [renderResult]);

  return (
    <div
      ref={ref}
      className={`${MermaidContainerClassName} ${styles.container} ${className ?? ''}`}
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{__html: renderResult.svg}}
    />
  );
}

function MermaidViewer({
  cachedResult,
  onClose,
}: {
  cachedResult: CachedMermaidResult;
  onClose: () => void;
}): JSX.Element {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const gestureRef = useRef<TapGesture | null>(null);
  const viewerIdRef = useRef<string | null>(null);
  const [zoomBounds, setZoomBounds] = useState<ZoomBounds>(() =>
    zoomBoundsFor(1),
  );
  if (viewerIdRef.current === null) {
    viewerIdRef.current = allocateInstanceId();
  }
  const renderResult = useMemo(
    () => scopeRenderResult(cachedResult, viewerIdRef.current!),
    [cachedResult],
  );

  const viewerAriaLabel = translate({
    id: 'theme.mermaid.viewerAriaLabel',
    message: 'Mermaid 图表全屏查看器',
  });
  const toolbarAriaLabel = translate({
    id: 'theme.mermaid.toolbarAriaLabel',
    message: '图表查看菜单',
  });
  const zoomOutLabel = translate({
    id: 'theme.mermaid.zoomOut',
    message: '缩小',
  });
  const zoomInLabel = translate({
    id: 'theme.mermaid.zoomIn',
    message: '放大',
  });
  const resetLabel = translate({
    id: 'theme.mermaid.reset',
    message: '复位',
  });
  const closeLabel = translate({
    id: 'theme.mermaid.close',
    message: '关闭',
  });

  const syncZoomBounds = useCallback((scale: number) => {
    const next = zoomBoundsFor(scale);
    setZoomBounds((prev) =>
      prev.canZoomIn === next.canZoomIn && prev.canZoomOut === next.canZoomOut
        ? prev
        : next,
    );
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current!;
    const previousOverflow = document.body.style.overflow;

    dialog.showModal();
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
      if (dialog.open) {
        dialog.close();
      }
    };
  }, []);

  const onCanvasPointerDown = useCallback((event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) {
      return;
    }
    if (gestureRef.current) {
      gestureRef.current.extraPointers = true;
      return;
    }
    gestureRef.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      t: Date.now(),
      moved: false,
      extraPointers: false,
    };
  }, []);

  const onCanvasPointerMove = useCallback((event: PointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current;
    if (!gesture || event.pointerId !== gesture.pointerId || gesture.moved) {
      return;
    }
    if (
      Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) >
      TAP_CLOSE_MAX_MOVE_PX
    ) {
      gesture.moved = true;
    }
  }, []);

  const onCanvasPointerEnd = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const gesture = gestureRef.current;
      if (!gesture) {
        return;
      }
      if (event.pointerId !== gesture.pointerId) {
        gesture.extraPointers = true;
        return;
      }
      gestureRef.current = null;
      if (event.type === 'pointercancel') {
        return;
      }
      if (gesture.moved || gesture.extraPointers) {
        return;
      }
      if (Date.now() - gesture.t > TAP_CLOSE_MAX_MS) {
        return;
      }
      const target = event.target;
      if (target instanceof Element && target.closest('a, button')) {
        return;
      }
      onClose();
    },
    [onClose],
  );

  return createPortal(
    <dialog
      ref={dialogRef}
      className={styles.viewer}
      aria-label={viewerAriaLabel}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}>
      <TransformWrapper
        initialScale={1}
        minScale={MIN_SCALE}
        maxScale={MAX_SCALE}
        centerOnInit
        centerZoomedOut
        limitToBounds={false}
        wheel={{step: 0.12}}
        doubleClick={{disabled: true}}
        onInit={(ref) => {
          syncZoomBounds(ref.state.scale);
        }}
        onTransform={(ref) => {
          syncZoomBounds(ref.state.scale);
        }}>
        {({zoomIn, zoomOut, resetTransform}) => (
          <div className={styles.viewerLayout}>
            <div
              className={styles.canvas}
              onPointerDown={onCanvasPointerDown}
              onPointerMove={onCanvasPointerMove}
              onPointerUp={onCanvasPointerEnd}
              onPointerCancel={onCanvasPointerEnd}>
              <TransformComponent
                wrapperClass={styles.transformWrapper}
                contentClass={styles.transformContent}>
                <MermaidRenderResult
                  renderResult={renderResult}
                  className={styles.viewerDiagram}
                />
              </TransformComponent>
            </div>

            <div
              className={styles.toolbar}
              role="toolbar"
              aria-label={toolbarAriaLabel}>
              <button
                type="button"
                className={styles.iconButton}
                aria-label={zoomOutLabel}
                title={zoomOutLabel}
                disabled={!zoomBounds.canZoomOut}
                onClick={() => zoomOut()}>
                <ZoomOut aria-hidden="true" />
              </button>
              <button
                type="button"
                className={styles.iconButton}
                aria-label={zoomInLabel}
                title={zoomInLabel}
                disabled={!zoomBounds.canZoomIn}
                onClick={() => zoomIn()}>
                <ZoomIn aria-hidden="true" />
              </button>
              <button
                type="button"
                className={styles.iconButton}
                aria-label={resetLabel}
                title={resetLabel}
                onClick={() => resetTransform()}>
                <RotateCcw aria-hidden="true" />
              </button>
              <button
                type="button"
                className={styles.iconButton}
                aria-label={closeLabel}
                title={closeLabel}
                onClick={onClose}>
                <X aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </TransformWrapper>
    </dialog>,
    document.body,
  );
}

function isNearViewport(element: HTMLElement | null): boolean {
  if (!element || typeof window === 'undefined') {
    return true;
  }
  const rect = element.getBoundingClientRect();
  const vh = window.innerHeight || document.documentElement.clientHeight || 800;
  return (
    rect.top <= vh + VIEWPORT_PREFETCH_MARGIN_PX &&
    rect.bottom >= -VIEWPORT_PREFETCH_MARGIN_PX
  );
}

function MermaidRenderer({value}: Props): ReactNode {
  const [viewerOpen, setViewerOpen] = useState(false);
  const expandButtonRef = useRef<HTMLButtonElement>(null);
  const placeholderRef = useRef<HTMLElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const instanceIdRef = useRef<string | null>(null);

  const expandAriaLabel = translate({
    id: 'theme.mermaid.expandAriaLabel',
    message: '全屏查看 Mermaid 图表',
  });
  const expandTitle = translate({
    id: 'theme.mermaid.expandTitle',
    message: '全屏查看',
  });

  const config = useMermaidConfig();
  const cacheKey = useMemo(() => buildCacheKey(value, config), [value, config]);
  const diagramKey = useMemo(() => hashMermaidKey(value), [value]);
  const estimatedHeight = useMemo(() => estimateDiagramHeight(value), [value]);

  const getInstanceId = useCallback(() => {
    if (instanceIdRef.current === null) {
      instanceIdRef.current = allocateInstanceId();
    }
    return instanceIdRef.current;
  }, []);

  const [resolved, setResolved] = useState<ResolvedRenderState | null>(() => {
    // Module cache is always empty during SSR and initial hydration, so this
    // only hits on client-side SPA navigations and never causes hydration mismatch.
    const cached = getCachedMermaidResult(cacheKey);
    if (!cached) {
      return null;
    }
    const id = allocateInstanceId();
    instanceIdRef.current = id;
    return {
      cacheKey,
      cached,
      scoped: scopeRenderResult(cached, id),
      animateIn: false,
    };
  });

  const activeResult =
    resolved && resolved.cacheKey === cacheKey ? resolved : null;

  useEffect(() => {
    if (activeResult) {
      return;
    }

    const cached = getCachedMermaidResult(cacheKey);
    if (cached) {
      setResolved({
        cacheKey,
        cached,
        scoped: scopeRenderResult(cached, getInstanceId()),
        animateIn: false,
      });
      return;
    }

    let disposed = false;
    const target = placeholderRef.current;
    const initialPriority = isNearViewport(target) ? 'high' : 'low';
    const handle = requestMermaidRender({
      text: value,
      config,
      priority: initialPriority,
    });

    let observer: IntersectionObserver | null = null;
    if (
      initialPriority === 'low' &&
      target &&
      typeof IntersectionObserver !== 'undefined'
    ) {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            handle.promote();
            observer?.disconnect();
            observer = null;
          }
        },
        {rootMargin: `${VIEWPORT_PREFETCH_MARGIN_PX}px 0px`},
      );
      observer.observe(target);
    }

    handle.promise.then(
      (entry) => {
        if (disposed) {
          return;
        }
        setResolved({
          cacheKey,
          cached: entry,
          scoped: scopeRenderResult(entry, getInstanceId()),
          animateIn: true,
        });
      },
      (error) => {
        if (disposed) {
          return;
        }
        setResolved(() => {
          throw error;
        });
      },
    );

    return () => {
      disposed = true;
      observer?.disconnect();
      handle.cancel();
    };
  }, [activeResult, cacheKey, config, getInstanceId, value]);

  useEffect(() => {
    if (!activeResult) {
      return;
    }
    const preview = previewRef.current;
    if (!preview) {
      return;
    }
    const rafId = window.requestAnimationFrame(() => {
      const rect = preview.getBoundingClientRect();
      if (rect.height > 0) {
        rememberDiagramHeight(diagramKey, rect.height);
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [activeResult, diagramKey]);

  if (activeResult === null) {
    const placeholderStyle = {
      '--mermaid-est-height': `${estimatedHeight}px`,
    } as CSSProperties;

    return (
      <figure
        ref={placeholderRef}
        className={styles.fallback}
        data-mermaid-source="true"
        data-mermaid-key={diagramKey}
        style={placeholderStyle}>
        <div className={styles.skeleton} aria-hidden="true">
          <span className={styles.skeletonShimmer} />
        </div>
        <pre className={styles.fallbackCode}>
          <code className="language-mermaid">{value}</code>
        </pre>
      </figure>
    );
  }

  const openViewer = (event: MouseEvent<HTMLDivElement>) => {
    const target = event.target;
    if (target instanceof Element && target.closest('a')) {
      return;
    }
    setViewerOpen(true);
  };

  const closeViewer = () => {
    setViewerOpen(false);
    requestAnimationFrame(() => {
      const button = expandButtonRef.current;
      if (!button) {
        return;
      }
      // Touch: don't leave the expand control focused, or it stays visible.
      const canHover = window.matchMedia(
        '(hover: hover) and (pointer: fine)',
      ).matches;
      if (canHover) {
        button.focus();
      } else {
        button.blur();
      }
    });
  };

  return (
    <>
      <div
        ref={previewRef}
        className={`${styles.preview} ${activeResult.animateIn ? styles.previewEnter : ''}`}
        onClick={openViewer}>
        <MermaidRenderResult renderResult={activeResult.scoped} />
        <pre className={styles.srOnly} data-mermaid-source="true">
          <code className="language-mermaid">{value}</code>
        </pre>
        <button
          ref={expandButtonRef}
          type="button"
          className={styles.expandButton}
          aria-label={expandAriaLabel}
          title={expandTitle}>
          <Maximize2 aria-hidden="true" />
        </button>
      </div>
      {viewerOpen && (
        <MermaidViewer cachedResult={activeResult.cached} onClose={closeViewer} />
      )}
    </>
  );
}

export default function Mermaid(props: Props): JSX.Element {
  return (
    <ErrorBoundary
      fallback={(params) => <ErrorBoundaryErrorMessageFallback {...params} />}>
      <MermaidRenderer {...props} />
    </ErrorBoundary>
  );
}
