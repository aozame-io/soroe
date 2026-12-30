/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** The page on which a build draws the pictures of its links (src/server/runner/sharePictures.ts). */
import { render } from '#preact';
import { ShareImage } from '#ui/shareImage';

import { addFonts } from './fonts';

export type ShareCard = {
  title: string;
  description: string;
  siteName: string;
  /** The PNG of the story as base64, and its size on the page. */
  png: string;
  width: number;
  height: number;
};

/** The room on the card is about 500 pixels wide: a button that filled it would look like a banner. */
const SMALLEST = 320;

/** The story in the middle of a drawing that is not smaller than that. Of a long page, the start. */
function framed({ png, width, height }: ShareCard): string {
  const w = Math.max(width, SMALLEST);
  const h = Math.min(Math.max(height, SMALLEST), w);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${String(w)} ${String(h)}" width="${String(w)}" height="${String(h)}"><image x="${String((w - width) / 2)}" y="${String(Math.max(0, (h - height) / 2))}" width="${String(width)}" height="${String(height)}" href="data:image/png;base64,${png}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

async function drawCard(card: ShareCard): Promise<void> {
  document.body.style.margin = '0';
  render(
    <ShareImage
      title={card.title}
      description={card.description}
      siteName={card.siteName}
      picture={framed(card)}
      fit="contain"
    />,
    document.body,
  );
  await Promise.all([...document.querySelectorAll('img')].map((image) => image.decode()));
  await document.fonts.ready;
}

addFonts();
Object.assign(globalThis, { __SOROE_SHARE__: drawCard });
