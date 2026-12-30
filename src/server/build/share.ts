/**
 * What other sites read when a link to the catalog is pasted there. They run no scripts, and a static
 * host answers every `?path=` with the same `index.html`: so each story has a small page of its own,
 * which says what the story is and sends people on to the catalog. Loaded only with `share` in the config.
 */
import { shareTagsHtml, type ShareInfo } from '#ui/share';

import {
  SHARE_DIR,
  sharePage,
  sharePicture,
  shareTitle,
  type ShareConfig,
} from '../../shared/options/share';
import { escapeHtml } from '../../shared/request/escapeHtml';
import type { IndexEntry, StoryIndex } from '../../shared/types';

const own = (share: ShareConfig, alt: string): Pick<ShareInfo, 'image'> =>
  share.image === undefined ? {} : { image: { src: share.image, alt } };

/** For the `<head>` of `index.html`. */
export const catalogTags = (share: ShareConfig, title: string): string =>
  shareTagsHtml({ title, url: share.url, ...own(share, title) });

/** The page of one story. `hasPicture`: its PNG is beside it. */
export function sharePageHtml(
  share: ShareConfig,
  siteName: string,
  entry: IndexEntry,
  hasPicture: boolean,
): string {
  const title = shareTitle(entry);
  const path = `../?path=/${entry.type}/${encodeURIComponent(entry.id)}`;
  const tags = shareTagsHtml({
    title,
    url: sharePage(share.url, entry.id),
    description: entry.title.replaceAll('/', ' / '),
    siteName,
    ...(hasPicture
      ? {
          image: {
            src: sharePicture(share.url, entry.id),
            alt: title,
            type: 'image/png',
            width: 1200,
            height: 630,
          },
        }
      : own(share, title)),
  });
  // By script, which only people's browsers run: some sites would follow any other way and read the catalog
  const go = `location.replace(${JSON.stringify(path).replaceAll('<', String.raw`\u003c`)}+location.search.replace('?','&'))`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
${tags}
<script>${go}</script>
</head>
<body><a href="${escapeHtml(path)}">${escapeHtml(title)}</a></body>
</html>`;
}

/** A page for each story and docs page of the catalog. */
export const sharePages = (
  share: ShareConfig,
  siteName: string,
  index: StoryIndex,
): [path: string, html: string][] =>
  Object.values(index.entries).map((entry) => [
    `${SHARE_DIR}/${entry.id}.html`,
    sharePageHtml(share, siteName, entry, false),
  ]);
