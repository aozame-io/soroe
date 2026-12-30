/** `share` of the config: what a link to the catalog looks like where it is pasted. Browser-safe. */
import { isRecord, stringOr } from '../guards';

export type ShareConfig = {
  /** Where the catalog will be: `https://ui.example.com/`. Other sites need whole addresses. */
  url: string;
  /**
   * The picture beside the links that have none of their own: a PNG or JPEG of 1200 by 630 pixels, by
   * its address or by its path in the catalog (`share.png` for `public/share.png`).
   */
  image?: string | undefined;
  /** Takes a picture of every story for its link. Needs Chrome, and time on each build. Default `false`. */
  pictures?: boolean | undefined;
};

/** As written in the config: `url: process.env.CATALOG_URL` is `undefined` where that is not set. */
export type ShareOption = Omit<ShareConfig, 'url'> & { url: string | undefined };

/** The folder of a build with a page for each story, for its link. */
export const SHARE_DIR = 'share';

/** `undefined` without a `url`, so that `url: process.env.CATALOG_URL` turns it on where that is set. */
export function toShare(value: unknown): ShareConfig | undefined {
  if (!isRecord(value)) return undefined;
  const address = stringOr(value['url']);
  if (address === undefined || address === '') return undefined;
  const url = URL.canParse(address) ? new URL(address) : undefined;
  if (url === undefined || !/^https?:$/u.test(url.protocol))
    throw new Error(
      `\`share.url\` has to be the whole address of the catalog, with https:// (got "${address}")`,
    );
  url.search = '';
  url.hash = '';
  if (!url.pathname.endsWith('/')) url.pathname = url.pathname.replace(/(?:\/index\.html)?$/u, '/');
  const image = stringOr(value['image']);
  return {
    url: url.href,
    ...(image === undefined || image === '' ? {} : { image: new URL(image, url).href }),
    pictures: value['pictures'] === true,
  };
}

type Entry = { id: string; title: string; name: string };

/** The page of a story in the build, which other sites read for its link. */
export const sharePage = (base: string, id: string): string =>
  `${base}${SHARE_DIR}/${encodeURIComponent(id)}.html`;
export const sharePicture = (base: string, id: string): string =>
  `${base}${SHARE_DIR}/${encodeURIComponent(id)}.png`;

/** What a story is called outside the catalog: `Button: Primary`. */
export const shareTitle = ({ title, name }: Entry): string =>
  `${title.split('/').at(-1) ?? title}: ${name}`;
