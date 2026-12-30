import React, {useCallback, useEffect, useRef, useState} from 'react';
import type {PointerEvent as ReactPointerEvent} from 'react';
import {createPortal} from 'react-dom';
import {translate} from '@docusaurus/Translate';
import {ChevronLeft, ChevronRight, Scan, X, ZoomIn, ZoomOut} from 'lucide-react';
import {TransformComponent, TransformWrapper} from 'react-zoom-pan-pinch';
import type {ReactZoomPanPinchRef} from 'react-zoom-pan-pinch';

import styles from './styles.module.css';

/** Space kept between the fitted image and the canvas edge. */
const PAGE_INSET_PX = 16;
const ZOOM_STEP = 0.35;
const MIN_SCALE = 0.05;
const MAX_SCALE = 32;

type Size = {
  width: number;
  height: number;
};

export type ZoomImage = {
  src: string;
  alt: string;
  width: number;
  height: number;
};

type Props = {
  images: ZoomImage[];
  index: number;
  onClose: () => void;
};

type ModeFlags = {
  canZoomIn: boolean;
  canZoomOut: boolean;
  fit: boolean;
  natural: boolean;
};

function motionTime(ms: number): number {
  if (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return 0;
  }
  return ms;
}

function nearScale(a: number, b: number): boolean {
  return Math.abs(a - b) <= Math.max(0.01, Math.abs(b) * 0.02);
}

function readFitScale(ref: ReactZoomPanPinchRef): number | null {
  const wrapper = ref.instance.wrapperComponent;
  const content = ref.instance.contentComponent;
  if (!wrapper || !content) {
    return null;
  }
  const contentWidth = content.offsetWidth;
  const contentHeight = content.offsetHeight;
  if (
    wrapper.clientWidth < 2 ||
    wrapper.clientHeight < 2 ||
    contentWidth < 1 ||
    contentHeight < 1
  ) {
    return null;
  }
  const availW = Math.max(wrapper.clientWidth - PAGE_INSET_PX * 2, 1);
  const availH = Math.max(wrapper.clientHeight - PAGE_INSET_PX * 2, 1);
  return Math.min(availW / contentWidth, availH / contentHeight);
}

function estimateFit(width: number, height: number): number {
  const viewW = typeof window === 'undefined' ? 1280 : window.innerWidth;
  const viewH = typeof window === 'undefined' ? 800 : window.innerHeight;
  const availW = Math.max(viewW - PAGE_INSET_PX * 2, 1);
  const availH = Math.max(viewH - PAGE_INSET_PX * 2, 1);
  return Math.min(availW / width, availH / height);
}

function flagsFor(scale: number, fitScale: number): ModeFlags {
  return {
    canZoomOut: scale > MIN_SCALE + 0.001,
    canZoomIn: scale < MAX_SCALE - 0.001,
    fit: nearScale(scale, fitScale),
    natural: nearScale(scale, 1),
  };
}

function CloseButton({onClose}: {onClose: () => void}): JSX.Element {
  const closeLabel = translate({
    id: 'theme.imageZoom.close',
    message: '关闭',
  });
  return (
    <button
      type="button"
      className={styles.iconButton}
      aria-label={closeLabel}
      title={closeLabel}
      onClick={onClose}>
      <X aria-hidden="true" />
    </button>
  );
}

function ImageStage({
  src,
  alt,
  natural,
  onClose,
}: {
  src: string;
  alt: string;
  natural: Size;
  onClose: () => void;
}): JSX.Element {
  const apiRef = useRef<ReactZoomPanPinchRef | null>(null);
  const fitScaleRef = useRef(estimateFit(natural.width, natural.height));
  const movedRef = useRef(false);
  const trackingRef = useRef(false);
  const originRef = useRef({x: 0, y: 0});
  const [modes, setModes] = useState<ModeFlags>(() =>
    flagsFor(fitScaleRef.current, fitScaleRef.current),
  );

  const toolbarLabel = translate({
    id: 'theme.imageZoom.toolbarAriaLabel',
    message: '图片查看菜单',
  });
  const zoomOutLabel = translate({
    id: 'theme.imageZoom.zoomOut',
    message: '缩小',
  });
  const zoomInLabel = translate({
    id: 'theme.imageZoom.zoomIn',
    message: '放大',
  });
  const fitToPageLabel = translate({
    id: 'theme.imageZoom.fitToPage',
    message: '与页面对齐',
  });
  const actualSizeLabel = translate({
    id: 'theme.imageZoom.actualSize',
    message: '正常大小展示',
  });

  const syncModes = useCallback((scale: number) => {
    const next = flagsFor(scale, fitScaleRef.current);
    setModes((prev) =>
      prev.canZoomIn === next.canZoomIn &&
      prev.canZoomOut === next.canZoomOut &&
      prev.fit === next.fit &&
      prev.natural === next.natural
        ? prev
        : next,
    );
  }, []);

  const applyFit = useCallback(
    (ref: ReactZoomPanPinchRef, animationTime: number) => {
      const fitScale = readFitScale(ref);
      if (fitScale == null) {
        return;
      }
      fitScaleRef.current = fitScale;
      ref.centerView(fitScale, motionTime(animationTime));
    },
    [],
  );

  useEffect(() => {
    // The library mounts before this effect. Measure the real canvas then,
    // and once more on the next frame in case the first layout pass was still 0.
    const fitNow = () => {
      const api = apiRef.current;
      if (api) {
        applyFit(api, 0);
      }
    };
    fitNow();
    const raf = requestAnimationFrame(fitNow);
    return () => cancelAnimationFrame(raf);
  }, [applyFit]);

  useEffect(() => {
    const onResize = () => {
      const api = apiRef.current;
      if (!api) {
        return;
      }
      const next = readFitScale(api);
      if (next == null) {
        return;
      }
      const wasFit = nearScale(api.state.scale, fitScaleRef.current);
      fitScaleRef.current = next;
      if (wasFit) {
        api.centerView(next, 0);
      }
      syncModes(wasFit ? next : api.state.scale);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [syncModes]);

  const onCanvasPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) {
      return;
    }
    trackingRef.current = true;
    movedRef.current = false;
    originRef.current = {x: event.clientX, y: event.clientY};
  };

  const onCanvasPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!trackingRef.current || movedRef.current) {
      return;
    }
    if (
      Math.hypot(
        event.clientX - originRef.current.x,
        event.clientY - originRef.current.y,
      ) > 6
    ) {
      movedRef.current = true;
    }
  };

  const onCanvasPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const moved = movedRef.current;
    trackingRef.current = false;
    if (moved || event.target !== event.currentTarget) {
      return;
    }
    onClose();
  };

  return (
    <TransformWrapper
      initialScale={fitScaleRef.current}
      minScale={MIN_SCALE}
      maxScale={MAX_SCALE}
      centerOnInit
      limitToBounds={false}
      centerZoomedOut={false}
      wheel={{step: 0.08}}
      doubleClick={{disabled: true}}
      autoAlignment={{disabled: true}}
      panning={{allowLeftClickPan: true, velocityDisabled: true}}
      onInit={(ref) => {
        apiRef.current = ref;
        applyFit(ref, 0);
      }}
      onTransform={(ref) => {
        syncModes(ref.state.scale);
      }}>
      {({zoomIn, zoomOut, centerView}) => (
        <>
          <TransformComponent
            wrapperClass={styles.viewport}
            contentClass={styles.photoFrame}
            wrapperProps={{
              onPointerDown: onCanvasPointerDown,
              onPointerMove: onCanvasPointerMove,
              onPointerUp: onCanvasPointerUp,
              onPointerCancel: onCanvasPointerUp,
            }}>
            {/*
              Laid out at the file's pixel size so scale 1 is actual size (1:1).
              Fit-to-page scales that box to fit inside the canvas.
            */}
            <img
              className={styles.photo}
              src={src}
              alt={alt}
              width={natural.width}
              height={natural.height}
              draggable={false}
              style={{width: natural.width, height: natural.height}}
            />
          </TransformComponent>
          <div className={styles.toolbar} role="toolbar" aria-label={toolbarLabel}>
            <button
              type="button"
              className={styles.iconButton}
              aria-label={zoomOutLabel}
              title={zoomOutLabel}
              disabled={!modes.canZoomOut}
              onClick={() => zoomOut(ZOOM_STEP)}>
              <ZoomOut aria-hidden="true" />
            </button>
            <button
              type="button"
              className={styles.iconButton}
              aria-label={zoomInLabel}
              title={zoomInLabel}
              disabled={!modes.canZoomIn}
              onClick={() => zoomIn(ZOOM_STEP)}>
              <ZoomIn aria-hidden="true" />
            </button>
            <button
              type="button"
              className={styles.iconButton}
              aria-label={fitToPageLabel}
              title={fitToPageLabel}
              aria-pressed={modes.fit}
              onClick={() => {
                const api = apiRef.current;
                if (api) {
                  applyFit(api, 200);
                }
              }}>
              <Scan aria-hidden="true" />
            </button>
            <button
              type="button"
              className={styles.iconButton}
              aria-label={actualSizeLabel}
              title={actualSizeLabel}
              aria-pressed={modes.natural}
              onClick={() => centerView(1, motionTime(200))}>
              <span className={styles.ratioMark} aria-hidden="true">
                1:1
              </span>
            </button>
            <CloseButton onClose={onClose} />
          </div>
        </>
      )}
    </TransformWrapper>
  );
}

function ViewerDialog({images, index: startIndex, onClose}: Props): JSX.Element {
  const [index, setIndex] = useState(() =>
    Math.min(Math.max(startIndex, 0), images.length - 1),
  );
  const [extraSizes, setExtraSizes] = useState<Record<string, Size>>({});
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const extraSizesRef = useRef(extraSizes);
  extraSizesRef.current = extraSizes;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const image = images[index];
  const declared =
    image.width > 0 && image.height > 0
      ? {width: image.width, height: image.height}
      : null;
  const natural = declared ?? extraSizes[image.src] ?? null;
  const failed = !natural && failedSrc === image.src;
  const canPrev = index > 0;
  const canNext = index < images.length - 1;

  const dialogAriaLabel = image.alt
    ? translate(
        {
          id: 'theme.imageZoom.viewerAriaLabelWithAlt',
          message: '图片：{alt}',
        },
        {alt: image.alt},
      )
    : translate({
        id: 'theme.imageZoom.viewerAriaLabel',
        message: '图片查看',
      });
  const toolbarLabel = translate({
    id: 'theme.imageZoom.toolbarAriaLabel',
    message: '图片查看菜单',
  });
  const prevLabel = translate({
    id: 'theme.imageZoom.previous',
    message: '上一张',
  });
  const nextLabel = translate({
    id: 'theme.imageZoom.next',
    message: '下一张',
  });
  const loadingText = translate({
    id: 'theme.imageZoom.loading',
    message: '正在打开图片',
  });
  const loadErrorText = translate({
    id: 'theme.imageZoom.loadError',
    message: '这张图片无法打开',
  });

  const go = useCallback(
    (delta: number) => {
      setIndex((current) => {
        const next = current + delta;
        if (next < 0 || next >= images.length) {
          return current;
        }
        return next;
      });
    },
    [images.length],
  );

  useEffect(() => {
    const dialog = dialogRef.current!;
    const previousOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
        return;
      }
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
        return;
      }
      event.preventDefault();
      go(event.key === 'ArrowLeft' ? -1 : 1);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      if (dialog.open) {
        dialog.close();
      }
    };
  }, [go]);

  useEffect(() => {
    const current = images[index];
    if (!current || (current.width > 0 && current.height > 0)) {
      return undefined;
    }
    if (extraSizesRef.current[current.src]) {
      return undefined;
    }
    let cancelled = false;
    const probe = new Image();
    const apply = () => {
      if (cancelled) {
        return;
      }
      if (probe.naturalWidth > 0 && probe.naturalHeight > 0) {
        const size = {width: probe.naturalWidth, height: probe.naturalHeight};
        setExtraSizes((prev) =>
          prev[current.src] ? prev : {...prev, [current.src]: size},
        );
      } else {
        setFailedSrc(current.src);
      }
    };
    probe.onload = apply;
    probe.onerror = () => {
      if (!cancelled) {
        setFailedSrc(current.src);
      }
    };
    probe.src = current.src;
    if (probe.complete) {
      apply();
    }
    return () => {
      cancelled = true;
    };
  }, [images, index]);

  useEffect(() => {
    let cancelled = false;
    for (const neighbor of [images[index - 1], images[index + 1]]) {
      if (!neighbor?.src || extraSizesRef.current[neighbor.src]) {
        continue;
      }
      if (neighbor.width > 0 && neighbor.height > 0) {
        continue;
      }
      const preload = new Image();
      preload.onload = () => {
        if (cancelled || preload.naturalWidth < 1 || preload.naturalHeight < 1) {
          return;
        }
        const size = {width: preload.naturalWidth, height: preload.naturalHeight};
        setExtraSizes((prev) =>
          prev[neighbor.src] ? prev : {...prev, [neighbor.src]: size},
        );
      };
      preload.src = neighbor.src;
    }
    return () => {
      cancelled = true;
    };
  }, [images, index]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.viewer}
      aria-label={dialogAriaLabel}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}>
      <div className={styles.stage}>
        {natural ? (
          <ImageStage
            key={index}
            src={image.src}
            alt={image.alt}
            natural={natural}
            onClose={onClose}
          />
        ) : (
          <>
            <div className={styles.pending}>
              {failed ? loadErrorText : loadingText}
            </div>
            <div className={styles.toolbar} role="toolbar" aria-label={toolbarLabel}>
              <CloseButton onClose={onClose} />
            </div>
          </>
        )}
        {canPrev && (
          <button
            type="button"
            className={`${styles.navButton} ${styles.navPrev}`}
            aria-label={prevLabel}
            title={prevLabel}
            onMouseDown={(event) => event.stopPropagation()}
            onClick={() => go(-1)}>
            <ChevronLeft aria-hidden="true" />
          </button>
        )}
        {canNext && (
          <button
            type="button"
            className={`${styles.navButton} ${styles.navNext}`}
            aria-label={nextLabel}
            title={nextLabel}
            onMouseDown={(event) => event.stopPropagation()}
            onClick={() => go(1)}>
            <ChevronRight aria-hidden="true" />
          </button>
        )}
        {images.length > 1 && (
          <p className={styles.navStatus} aria-live="polite">
            {translate(
              {
                id: 'theme.imageZoom.galleryStatus',
                message: '第 {current} 张，共 {total} 张',
              },
              {current: index + 1, total: images.length},
            )}
          </p>
        )}
      </div>
    </dialog>
  );
}

export default function ImageViewer(props: Props): JSX.Element | null {
  if (typeof document === 'undefined' || props.images.length === 0) {
    return null;
  }
  return createPortal(<ViewerDialog {...props} />, document.body);
}
