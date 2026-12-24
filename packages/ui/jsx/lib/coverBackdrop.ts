/** Reads the color of a cover in the browser, for the background of the large view of a player. */
import { useEffect, useState } from '#jsx';

import { backdropOf, cssOf, mainColor } from './coverColor';

/** The picture is read this small: its main color needs no more. */
const SIDE = 16;

function colorOf(image: HTMLImageElement): string | undefined {
  const canvas = document.createElement('canvas');
  canvas.width = SIDE;
  canvas.height = SIDE;
  try {
    const pen = canvas.getContext('2d', { willReadFrequently: true });
    if (pen === null) return undefined;
    pen.drawImage(image, 0, 0, SIDE, SIDE);
    const color = mainColor(pen.getImageData(0, 0, SIDE, SIDE).data);
    return color === undefined ? undefined : cssOf(backdropOf(color));
  } catch {
    // A picture from another site that does not allow reading it (CORS)
    return undefined;
  }
}

/**
 * A dark color made from a cover, for `NowPlaying backdrop`. It is `undefined` until the picture is
 * read, and stays so when it cannot be read: a picture from another site must be served with CORS
 * headers. To do without reading, give `NowPlaying` a color of your own.
 */
export function useCoverBackdrop(src: string | undefined): string | undefined {
  const [found, setFound] = useState<{ src: string; color: string | undefined }>();
  useEffect(() => {
    if (src === undefined || typeof Image === 'undefined') return undefined;
    const image = new Image();
    image.crossOrigin = 'anonymous';
    const read = (): void => setFound({ src, color: colorOf(image) });
    image.addEventListener('load', read);
    image.src = src;
    return () => image.removeEventListener('load', read);
  }, [src]);
  return found?.src === src ? found?.color : undefined;
}
