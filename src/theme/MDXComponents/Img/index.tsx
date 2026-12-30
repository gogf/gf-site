import React, {useState} from 'react';
import type {ComponentProps} from 'react';
import clsx from 'clsx';

import ImageViewer, {type ZoomImage} from '../../ImageZoom/ImageViewer';
import styles from './styles.module.css';

type Props = ComponentProps<'img'>;

type OpenGallery = {
  images: ZoomImage[];
  index: number;
};

function imageSource(img: HTMLImageElement): string {
  return img.currentSrc || img.src;
}

// Snapshot the article's figures in reading order when one is opened.
// The viewer image itself is portaled outside `.markdown`.
function collectZoomImages(clicked: HTMLImageElement): OpenGallery {
  const root = clicked.closest('.markdown');
  const nodes = (root ? Array.from(root.querySelectorAll('img')) : [clicked]).filter(
    (img) => {
      if (img.parentElement?.tagName === 'EM' || img.closest('dialog')) {
        return false;
      }
      return Boolean(imageSource(img));
    },
  );
  if (!nodes.includes(clicked)) {
    nodes.unshift(clicked);
  }
  return {
    images: nodes.map((img) => ({
      src: imageSource(img),
      alt: img.alt ?? '',
      width: img.naturalWidth,
      height: img.naturalHeight,
    })),
    index: Math.max(0, nodes.indexOf(clicked)),
  };
}

export default function MDXImg({
  onClick,
  className,
  alt,
  ...rest
}: Props): JSX.Element {
  const [view, setView] = useState<OpenGallery | null>(null);

  return (
    <>
      <img
        decoding="async"
        loading="lazy"
        {...rest}
        alt={alt ?? ''}
        className={clsx(className, styles.img)}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented) {
            return;
          }
          if (
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey
          ) {
            return;
          }
          if (event.currentTarget.parentElement?.tagName === 'EM') {
            return;
          }
          const src = event.currentTarget.currentSrc || event.currentTarget.src;
          if (!src) {
            return;
          }
          event.preventDefault();
          event.stopPropagation();
          setView(collectZoomImages(event.currentTarget));
        }}
      />
      {view && (
        <ImageViewer
          images={view.images}
          index={view.index}
          onClose={() => setView(null)}
        />
      )}
    </>
  );
}
