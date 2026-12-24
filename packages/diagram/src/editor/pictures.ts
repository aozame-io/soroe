/** Pictures from files: they go into the drawing as `data:` addresses, so that it needs nothing beside it. */
import type { Size } from '../canvas/view';
import { newShape } from '../file/fresh';
import type { Shape } from '../model';

/** What every browser shows. A picture of another type would be missing for some who open the drawing. */
const TYPES: ReadonlySet<string> = new Set([
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/webp',
  'image/avif',
  'image/svg+xml',
]);
export const PICTURES = [...TYPES].join(',');
/** A larger one is made smaller on the page. The picture itself stays as it is. */
const MOST = 400;
/** For an SVG that does not say how large it is. */
const UNKNOWN = 200;

function addressOf(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () =>
      resolve(typeof reader.result === 'string' ? reader.result : ''),
    );
    reader.addEventListener('error', () => reject(new Error('the file cannot be read')));
    reader.readAsDataURL(file);
  });
}

function sizeOf(image: HTMLImageElement): Size {
  const [width, height] = [image.naturalWidth || UNKNOWN, image.naturalHeight || UNKNOWN];
  const scale = Math.min(1, MOST / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** The picture as a shape, or nothing for a file that is none. */
async function pictureOf(file: Blob, page: Document): Promise<Shape | undefined> {
  if (!TYPES.has(file.type)) return undefined;
  try {
    const image = page.createElement('img');
    image.src = await addressOf(file);
    await image.decode();
    const shape = newShape('image', '', { x: 0, y: 0, ...sizeOf(image) });
    return { ...shape, image: image.src };
  } catch {
    return undefined;
  }
}

/** Each a little below and beside the one before. */
const lying = (shape: Shape, i: number): Shape => {
  const { width, height } = shape.box;
  return { ...shape, box: { x: i * 20, y: i * 20, width, height } };
};

/** The pictures among the files. */
export async function picturesOf(files: readonly Blob[], page: Document): Promise<Shape[]> {
  const found = await Promise.all(files.map((file) => pictureOf(file, page)));
  return found.filter((shape) => shape !== undefined).map(lying);
}
