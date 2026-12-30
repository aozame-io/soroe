/** @jsxRuntime automatic */
/** @jsxImportSource react */
/* oxlint-disable react/only-export-components -- next/image と同じ形（Image と getImageProps）を 1 つのモジュールから出す */
/**
 * `next/image` for the catalog: a plain `<img>` (no optimization server).
 * Accepts a URL string or a static import (`{ src, width, height }`), `fill`, `loader` and `priority`.
 */
import type { CSSProperties, ImgHTMLAttributes, ReactNode } from 'react';

import { frameworkParameters, recordParam } from '../../shared';

export type StaticImageData = {
  src: string;
  width?: number;
  height?: number;
  blurDataURL?: string;
};
export type ImageLoader = (p: {
  src: string;
  width: number;
  quality?: number | undefined;
}) => string;

export type ImageProps = Omit<
  ImgHTMLAttributes<HTMLImageElement>,
  'src' | 'width' | 'height' | 'loading'
> & {
  src: string | StaticImageData | { default: StaticImageData };
  alt: string;
  width?: number | `${number}` | undefined;
  height?: number | `${number}` | undefined;
  fill?: boolean | undefined;
  loader?: ImageLoader | undefined;
  quality?: number | undefined;
  priority?: boolean | undefined;
  preload?: boolean | undefined;
  loading?: 'lazy' | 'eager' | undefined;
  placeholder?: string | undefined;
  blurDataURL?: string | undefined;
  unoptimized?: boolean | undefined;
  overrideSrc?: string | undefined;
  onLoadingComplete?: ((img: HTMLImageElement) => void) | undefined;
};

function staticData(src: ImageProps['src']): StaticImageData {
  if (typeof src === 'string') return { src };
  if ('default' in src) return src.default;
  return src;
}

/**
 * `/logo.svg` is a file of `public/`, which is in the folder of the catalog. Where the catalog is
 * served under a folder (GitHub Pages), that is not the root of the site.
 */
function fromCatalog(given: ImageProps['src'], src: string): string {
  if (typeof given !== 'string' || !src.startsWith('/') || src.startsWith('//')) return src;
  const { pathname } = globalThis.location;
  return pathname.slice(0, pathname.lastIndexOf('/')) + src;
}

const FILL: CSSProperties = {
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
};

/** What `<Image>` renders, without rendering it (`getImageProps` in Next.js). */
export function getImageProps(props: ImageProps): { props: ImgHTMLAttributes<HTMLImageElement> } {
  const {
    src: rawSrc,
    width,
    height,
    fill,
    loader,
    quality,
    priority,
    preload,
    loading,
    placeholder: _placeholder,
    blurDataURL: _blur,
    unoptimized,
    overrideSrc,
    onLoadingComplete: _done,
    style,
    ...rest
  } = props;
  const data = staticData(rawSrc);
  const w = width === undefined ? data.width : Number(width);
  const h = height === undefined ? data.height : Number(height);
  const src =
    loader === undefined || unoptimized === true
      ? fromCatalog(rawSrc, data.src)
      : loader({ src: data.src, width: w ?? 0, quality });
  const eager = priority === true || preload === true;
  return {
    props: {
      ...rest,
      src: overrideSrc ?? src,
      ...(fill === true ? {} : { width: w, height: h }),
      loading: eager ? 'eager' : (loading ?? 'lazy'),
      decoding: 'async',
      style: fill === true ? { ...FILL, ...style } : style,
    },
  };
}

/**
 * `<Image>`: a plain `<img>`. As in Storybook, `parameters.nextjs.image` gives default props to every
 * `<Image>` of the story.
 */
export default function Image(props: ImageProps): ReactNode {
  const defaults = recordParam(frameworkParameters('nextjs'), 'image');
  const { props: img } = getImageProps({ ...defaults, ...props });
  return <img {...img} alt={props.alt} />;
}
