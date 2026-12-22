import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import clsx from 'clsx';
import type {LiveMatch, MatchPreview} from './matchStore';
import {getSearchLocatorMessages, type SearchLocatorMessages} from './messages';

import styles from './OverviewRuler.module.css';

export interface OverviewRulerProps {
  root: HTMLElement | null;
  matches: LiveMatch[];
  activeIndex: number;
  revision: number;
  onJumpToMatch: (index: number, behavior?: ScrollBehavior) => void;
}

interface MeasuredMatch {
  index: number;
  ratio: number;
  sectionId: string;
  inCodeBlock: boolean;
  inCollapsedCode: boolean;
  inCollapsedDetails: boolean;
}

interface RulerBucket {
  id: number;
  topPct: number;
  matchIndices: number[];
  count: number;
  codeCount: number;
  collapsedCount: number;
  sectionId: string;
  density: 'low' | 'medium' | 'high';
}

const BUCKET_PX = 6;
const MEASURE_DEBOUNCE_MS = 140;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function isRangeConnected(range: Range | undefined | null): range is Range {
  if (!range || range.collapsed) {
    return false;
  }
  return range.startContainer.isConnected && range.endContainer.isConnected;
}

function getRangeRect(range: Range): DOMRect | null {
  try {
    const rects = range.getClientRects();
    for (let i = 0; i < rects.length; i += 1) {
      const r = rects[i];
      if (r.width > 0 || r.height > 0) {
        return r;
      }
    }
    const bounding = range.getBoundingClientRect();
    if (bounding.width > 0 || bounding.height > 0) {
      return bounding;
    }
  } catch {
    return null;
  }
  return null;
}

function inspectAncestors(
  node: Node,
  root: HTMLElement,
): {
  inCodeBlock: boolean;
  collapsedClip: HTMLElement | null;
  closedDetails: HTMLDetailsElement | null;
} {
  let inCodeBlock = false;
  let collapsedClip: HTMLElement | null = null;
  let closedDetails: HTMLDetailsElement | null = null;

  let cur: Node | null =
    node.nodeType === Node.ELEMENT_NODE ? node : node.parentNode;

  while (cur && cur !== root && cur !== document.body) {
    if (cur instanceof HTMLElement) {
      if (
        !inCodeBlock &&
        (cur.tagName === 'PRE' || cur.classList.contains('theme-code-block'))
      ) {
        inCodeBlock = true;
      }
      if (!collapsedClip && cur.dataset.collapsed === 'true') {
        collapsedClip = cur;
      }
      if (!closedDetails && cur instanceof HTMLDetailsElement && !cur.open) {
        closedDetails = cur;
      }
    }
    cur = cur.parentNode;
  }

  return {inCodeBlock, collapsedClip, closedDetails};
}

function readHeadingTitle(
  sectionId: string,
  cache: Map<string, string>,
): string {
  if (!sectionId) {
    return '';
  }
  const cached = cache.get(sectionId);
  if (cached !== undefined) {
    return cached;
  }
  const el = document.getElementById(sectionId);
  if (!el) {
    cache.set(sectionId, '');
    return '';
  }
  const clone = el.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('.hash-link, [aria-hidden="true"]').forEach((n) => {
    n.remove();
  });
  const text = (clone.textContent || '').replace(/\s+/g, ' ').trim();
  cache.set(sectionId, text);
  return text;
}

function getDocumentHeight(): number {
  const docEl = document.documentElement;
  const body = document.body;
  return Math.max(
    docEl.scrollHeight,
    body ? body.scrollHeight : 0,
    window.innerHeight || docEl.clientHeight || 1,
  );
}

function formatRangeLabel(
  indices: number[],
  total: number,
  msg: SearchLocatorMessages,
): string {
  if (indices.length === 0) {
    return '';
  }
  if (indices.length === 1) {
    return msg.rulerSingleMatch(indices[0] + 1, total);
  }
  const first = indices[0] + 1;
  const last = indices[indices.length - 1] + 1;
  const contiguous = last - first + 1 === indices.length;
  return contiguous
    ? msg.rulerContiguousRange(first, last, indices.length)
    : msg.rulerClusterCount(indices.length);
}

function getBucketDensity(count: number): 'low' | 'medium' | 'high' {
  if (count >= 5) {
    return 'high';
  }
  if (count >= 2) {
    return 'medium';
  }
  return 'low';
}

export default function OverviewRuler({
  root,
  matches,
  activeIndex,
  revision,
  onJumpToMatch,
}: OverviewRulerProps): JSX.Element | null {
  const {i18n} = useDocusaurusContext();
  const msg = getSearchLocatorMessages(i18n.currentLocale === 'en');
  const trackRef = useRef<HTMLDivElement | null>(null);
  const headingTitleCacheRef = useRef<Map<string, string>>(new Map());

  const [measured, setMeasured] = useState<MeasuredMatch[]>([]);
  const [trackHeight, setTrackHeight] = useState<number>(600);
  const [scrollable, setScrollable] = useState<boolean>(false);
  const [hoveredBucketId, setHoveredBucketId] = useState<number | null>(null);

  const measureMatches = useCallback(() => {
    if (!root || !root.isConnected || matches.length === 0) {
      setMeasured([]);
      setScrollable(false);
      return;
    }

    const scrollY = window.scrollY;
    const viewportHeight =
      window.innerHeight || document.documentElement.clientHeight || 800;
    const docHeight = getDocumentHeight();
    const nextScrollable = docHeight > viewportHeight + 36;

    const currentTrackHeight = trackRef.current
      ? Math.round(trackRef.current.getBoundingClientRect().height)
      : Math.max(240, viewportHeight - 80);

    // Batch-read all DOM positions without interleaved DOM writes
    const clipRectCache = new WeakMap<HTMLElement, DOMRect>();
    const detailsRectCache = new WeakMap<HTMLDetailsElement, DOMRect>();
    const results: MeasuredMatch[] = [];

    for (let i = 0; i < matches.length; i += 1) {
      const m = matches[i];
      if (!isRangeConnected(m.range)) {
        continue;
      }

      const {inCodeBlock, collapsedClip, closedDetails} = inspectAncestors(
        m.range.startContainer,
        root,
      );

      let docTop: number | null = null;
      let inCollapsedCode = false;
      let inCollapsedDetails = false;

      if (closedDetails) {
        let dRect = detailsRectCache.get(closedDetails);
        if (!dRect) {
          const anchor =
            closedDetails.querySelector<HTMLElement>('summary') ?? closedDetails;
          dRect = anchor.getBoundingClientRect();
          detailsRectCache.set(closedDetails, dRect);
        }
        docTop = dRect.top + scrollY + dRect.height * 0.5;
        inCollapsedDetails = true;
      } else {
        const rangeRect = getRangeRect(m.range);
        if (collapsedClip) {
          let cRect = clipRectCache.get(collapsedClip);
          if (!cRect) {
            cRect = collapsedClip.getBoundingClientRect();
            clipRectCache.set(collapsedClip, cRect);
          }
          if (
            !rangeRect ||
            rangeRect.top >= cRect.bottom - 4 ||
            rangeRect.bottom <= cRect.top
          ) {
            docTop = cRect.bottom - 10 + scrollY;
            inCollapsedCode = true;
          } else {
            docTop = rangeRect.top + scrollY + rangeRect.height * 0.5;
          }
        } else if (rangeRect) {
          docTop = rangeRect.top + scrollY + rangeRect.height * 0.5;
        }
      }

      if (docTop === null || !Number.isFinite(docTop)) {
        continue;
      }

      results.push({
        index: i,
        ratio: clamp(docTop / docHeight, 0, 1),
        sectionId: m.span.sectionId,
        inCodeBlock,
        inCollapsedCode,
        inCollapsedDetails,
      });
    }

    headingTitleCacheRef.current.clear();
    setTrackHeight((prev) =>
      Math.abs(prev - currentTrackHeight) > 2 ? currentTrackHeight : prev,
    );
    setScrollable(nextScrollable);
    setMeasured(results);
  }, [root, matches]);

  // Initial measure + watch dynamic layout shifts (lazy images, Mermaid, details toggle)
  useEffect(() => {
    if (!root || matches.length === 0) {
      setMeasured([]);
      setScrollable(false);
      return undefined;
    }

    let timer: number | null = null;
    const scheduleMeasure = () => {
      if (timer !== null) {
        window.clearTimeout(timer);
      }
      timer = window.setTimeout(() => {
        timer = null;
        measureMatches();
      }, MEASURE_DEBOUNCE_MS);
    };

    const rafId = window.requestAnimationFrame(measureMatches);
    const settle1 = window.setTimeout(measureMatches, 500);
    const settle2 = window.setTimeout(measureMatches, 1600);

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(scheduleMeasure);
      resizeObserver.observe(root);
    }

    const onLoadCapture = (event: Event) => {
      if (event.target instanceof HTMLImageElement) {
        scheduleMeasure();
      }
    };
    root.addEventListener('load', onLoadCapture, true);
    window.addEventListener('resize', scheduleMeasure, {passive: true});

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(settle1);
      window.clearTimeout(settle2);
      if (timer !== null) {
        window.clearTimeout(timer);
      }
      resizeObserver?.disconnect();
      root.removeEventListener('load', onLoadCapture, true);
      window.removeEventListener('resize', scheduleMeasure);
    };
  }, [root, matches, revision, measureMatches]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || !scrollable) {
      return undefined;
    }
    const updateTrackHeight = () => {
      const h = Math.round(track.getBoundingClientRect().height);
      if (h > 40) {
        setTrackHeight((prev) => (Math.abs(prev - h) > 1 ? h : prev));
      }
    };
    updateTrackHeight();
    if (typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const ro = new ResizeObserver(updateTrackHeight);
    ro.observe(track);
    return () => ro.disconnect();
  }, [scrollable]);

  // Cluster measured matches into pixel-sized vertical buckets
  const {buckets, activeRatio} = useMemo(() => {
    if (measured.length === 0) {
      return {buckets: [] as RulerBucket[], activeRatio: null as number | null};
    }

    const bucketCount = Math.max(28, Math.floor(trackHeight / BUCKET_PX));
    const bucketMap = new Map<
      number,
      {
        indices: number[];
        ratioSum: number;
        codeCount: number;
        collapsedCount: number;
        sectionId: string;
      }
    >();

    let foundActiveRatio: number | null = null;

    for (let i = 0; i < measured.length; i += 1) {
      const item = measured[i];
      if (item.index === activeIndex) {
        foundActiveRatio = item.ratio;
      }
      const bucketId = Math.min(
        bucketCount - 1,
        Math.max(0, Math.floor(item.ratio * bucketCount)),
      );
      let entry = bucketMap.get(bucketId);
      if (!entry) {
        entry = {
          indices: [],
          ratioSum: 0,
          codeCount: 0,
          collapsedCount: 0,
          sectionId: item.sectionId,
        };
        bucketMap.set(bucketId, entry);
      }
      entry.indices.push(item.index);
      entry.ratioSum += item.ratio;
      if (item.inCodeBlock) {
        entry.codeCount += 1;
      }
      if (item.inCollapsedCode || item.inCollapsedDetails) {
        entry.collapsedCount += 1;
      }
      if (!entry.sectionId && item.sectionId) {
        entry.sectionId = item.sectionId;
      }
    }

    const built: RulerBucket[] = [];
    bucketMap.forEach((entry, bucketId) => {
      const avgRatio = entry.ratioSum / entry.indices.length;
      built.push({
        id: bucketId,
        topPct: clamp(avgRatio * 100, 0.6, 99.4),
        matchIndices: entry.indices,
        count: entry.indices.length,
        codeCount: entry.codeCount,
        collapsedCount: entry.collapsedCount,
        sectionId: entry.sectionId,
        density: getBucketDensity(entry.indices.length),
      });
    });

    built.sort((a, b) => a.id - b.id);
    return {buckets: built, activeRatio: foundActiveRatio};
  }, [measured, trackHeight, activeIndex]);

  const hoveredBucket = useMemo(() => {
    if (hoveredBucketId === null) {
      return null;
    }
    return buckets.find((b) => b.id === hoveredBucketId) ?? null;
  }, [hoveredBucketId, buckets]);

  const jumpToBucket = useCallback(
    (bucket: RulerBucket) => {
      const pos = bucket.matchIndices.indexOf(activeIndex);
      const targetMatchIdx =
        pos >= 0 && bucket.matchIndices.length > 1
          ? bucket.matchIndices[(pos + 1) % bucket.matchIndices.length]
          : bucket.matchIndices[0];
      if (targetMatchIdx !== undefined) {
        onJumpToMatch(targetMatchIdx, 'smooth');
      }
    },
    [activeIndex, onJumpToMatch],
  );

  if (!scrollable || buckets.length === 0) {
    return null;
  }

  let tooltipSectionTitle = '';
  let tooltipPreview: MatchPreview | null = null;
  let clampedTooltipTop = 0;
  if (hoveredBucket) {
    tooltipSectionTitle = readHeadingTitle(
      hoveredBucket.sectionId,
      headingTitleCacheRef.current,
    );
    const previewIndex = hoveredBucket.matchIndices.includes(activeIndex)
      ? activeIndex
      : hoveredBucket.matchIndices[0];
    tooltipPreview = matches[previewIndex]?.preview ?? null;
    const rawAnchorY = (hoveredBucket.topPct / 100) * trackHeight;
    clampedTooltipTop = clamp(rawAnchorY, 44, Math.max(44, trackHeight - 56));
  }

  return (
    <aside
      className={styles.ruler}
      aria-label={msg.rulerAriaLabel(matches.length)}>
      <div ref={trackRef} className={styles.rail}>
        {buckets.map((bucket) => {
          const isHovered = hoveredBucketId === bucket.id;
          const label = formatRangeLabel(bucket.matchIndices, matches.length, msg);
          return (
            <button
              key={bucket.id}
              type="button"
              className={clsx(
                styles.tickBtn,
                isHovered && styles.tickBtnHovered,
              )}
              style={{top: `${bucket.topPct}%`}}
              aria-label={msg.rulerJumpAria(label)}
              data-has-code={bucket.codeCount > 0 ? '1' : undefined}
              data-has-collapsed={bucket.collapsedCount > 0 ? '1' : undefined}
              onMouseEnter={() => setHoveredBucketId(bucket.id)}
              onMouseLeave={() =>
                setHoveredBucketId((cur) => (cur === bucket.id ? null : cur))
              }
              onFocus={() => setHoveredBucketId(bucket.id)}
              onBlur={() =>
                setHoveredBucketId((cur) => (cur === bucket.id ? null : cur))
              }
              onClick={() => jumpToBucket(bucket)}>
              <span
                className={clsx(
                  styles.tickBar,
                  bucket.density === 'low' && styles.tickLow,
                  bucket.density === 'medium' && styles.tickMedium,
                  bucket.density === 'high' && styles.tickHigh,
                )}
                aria-hidden="true"
              />
            </button>
          );
        })}

        {activeRatio !== null && (
          <span
            className={styles.activeMarker}
            style={{top: `${clamp(activeRatio * 100, 0.6, 99.4)}%`}}
            aria-hidden="true"
          />
        )}

        {hoveredBucket && (
          <div
            className={styles.tooltip}
            style={{top: `${clampedTooltipTop}px`}}
            role="status"
            aria-live="off">
            <div className={styles.tooltipHeader}>
              <span className={styles.tooltipCount}>
                {formatRangeLabel(hoveredBucket.matchIndices, matches.length, msg)}
              </span>
              {hoveredBucket.collapsedCount > 0 ? (
                <span
                  className={clsx(styles.tooltipTag, styles.tooltipTagCollapsed)}>
                  {msg.rulerCollapsedTag}
                </span>
              ) : hoveredBucket.codeCount > 0 ? (
                <span className={styles.tooltipTag}>
                  {msg.rulerCodeTag(hoveredBucket.codeCount)}
                </span>
              ) : null}
            </div>

            {tooltipSectionTitle && (
              <div className={styles.tooltipSection}>
                {tooltipSectionTitle}
              </div>
            )}

            {tooltipPreview && (
              <div className={styles.tooltipSnippet}>
                {tooltipPreview.before && <span>…{tooltipPreview.before}</span>}
                <mark className={styles.tooltipHighlight}>
                  {tooltipPreview.match}
                </mark>
                {tooltipPreview.after && <span>{tooltipPreview.after}…</span>}
              </div>
            )}

            <div className={styles.tooltipHint}>
              {hoveredBucket.count > 1
                ? msg.rulerCycleHint(hoveredBucket.count)
                : msg.rulerJumpHint}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
