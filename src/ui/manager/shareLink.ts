/** What the "copy link" button copies: with `share` in the config, the page that other sites can read. */
import { shareMarkdown } from '#ui/share';

import { sharePage, sharePicture, shareTitle } from '../../shared/options/share';
import { config, state } from './state';

/** The story on screen, where it has a page for its link: not another catalog's, nor a comparison. */
function shared(): { url: string; image: string | undefined; title: string } | undefined {
  const { share } = config;
  const entry = state.selectedId === undefined ? undefined : state.index.entries[state.selectedId];
  // Somewhere else than said in the config, such as on one's own machine, the page may not be there
  if (share === undefined || !location.href.startsWith(share.url) || entry === undefined)
    return undefined;
  if (state.page !== undefined || state.compare !== undefined) return undefined;
  const rest = location.search
    .slice(1)
    .split('&')
    .filter((part) => part !== '' && !part.startsWith('path='));
  return {
    url: `${sharePage(share.url, entry.id)}${rest.length === 0 ? '' : `?${rest.join('&')}`}`,
    image:
      share.pictures === true && entry.type === 'story'
        ? sharePicture(share.url, entry.id)
        : share.image,
    title: shareTitle(entry),
  };
}

export const linkToCopy = (): string => shared()?.url ?? location.href;

/** For GitHub, which shows no card for a link. `undefined` where there is no page for the link. */
export function markdownToCopy(): string | undefined {
  const link = shared();
  if (link === undefined) return undefined;
  const { url, title, image } = link;
  return shareMarkdown({
    title,
    url,
    ...(image === undefined ? {} : { image: { src: image, alt: title } }),
  });
}
