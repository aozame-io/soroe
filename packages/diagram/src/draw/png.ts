/** A page as a PNG file, drawn by the browser from the SVG file. */
import { PNG_NAME } from '../file/open';
import { withPngText } from '../file/pngText';
import { writeDrawio } from '../file/write';
import type { Diagram } from '../model';
import { DARK_PAPER } from './dark';
import { drawSvg, type SvgOptions } from './svg';

export type PngOptions = SvgOptions & {
  /** How many pixels stand for one of the drawing. A picture that is too large for the browser gets fewer. */
  readonly scale?: number | undefined;
};

/** The largest canvas that this browser draws on, at the scale or below it. A larger one stays empty, without an error. */
function canvasFor(
  page: Document,
  width: number,
  height: number,
  scale: number,
): CanvasRenderingContext2D {
  const canvas = page.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(width * scale));
  canvas.height = Math.max(1, Math.ceil(height * scale));
  const context = canvas.getContext('2d');
  if (context === null) throw new Error('this browser draws no pictures');
  context.fillRect(0, 0, 1, 1);
  const isDrawn = context.getImageData(0, 0, 1, 1).data[3] === 255;
  context.clearRect(0, 0, 1, 1);
  if (isDrawn || scale < 0.01) return context;
  canvas.width = 0;
  return canvasFor(page, width, height, scale / 1.5);
}

const blobOf = (canvas: HTMLCanvasElement): Promise<Blob> =>
  new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob === null) reject(new Error('the picture could not be made'));
      else resolve(blob);
    }, 'image/png');
  });

/** The drawing as a PNG file. Only in a browser. It is white behind, or dark in the dark `theme`, unless `background` says another color. */
export async function drawPng(diagram: Diagram, options: PngOptions = {}): Promise<Blob> {
  const { embed = false, scale = 2, ...rest } = options;
  const shown = diagram.pages[options.page ?? 0];
  const paper = options.theme === 'dark' ? DARK_PAPER : '#ffffff';
  const svg = drawSvg(diagram, {
    ...rest,
    // Left out, it is the color of the page
    background: options.background ?? (shown?.background === undefined ? paper : undefined),
  });
  const image = document.createElement('img');
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    image.src = url;
    await image.decode();
    const context = canvasFor(document, image.naturalWidth, image.naturalHeight, scale);
    const { canvas } = context;
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await blobOf(canvas);
    if (!embed) return blob;
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const drawing = encodeURIComponent(writeDrawio(diagram));
    return new Blob([withPngText(bytes, PNG_NAME, drawing)], { type: 'image/png' });
  } finally {
    URL.revokeObjectURL(url);
  }
}
