/**
 * Soroe's own mark, drawn once for every place that shows it: the tab's icon, the sidebar and the
 * docs site. In a 16×16 box on whole pixels, so that it stays sharp in a tab.
 */

/** Fixed, not the theme's accent: the mark in the sidebar is the same as the one in the tab. */
const TILE = '#5b5bd6';

/** A tall part and a round one, side by side on a shelf. The round one has a softer tone. */
const SHAPES = `<path d='M3.75 3h2.5a.75.75 0 0 1 .75.75v5.5a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1-.75-.75v-5.5A.75.75 0 0 1 3.75 3ZM3.75 11h8.5a.75.75 0 0 1 .75.75v.5a.75.75 0 0 1-.75.75h-8.5a.75.75 0 0 1-.75-.75v-.5a.75.75 0 0 1 .75-.75Z'/><path d='M10.5 5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5Z' fill-opacity='.65'/>`;

const DRAWING = `<rect width='16' height='16' rx='4' fill='${TILE}'/><g fill='white'>${SHAPES}</g>`;

/** The mark for a page. The title stands beside it, so it is not read out. */
export const LOGO_MARK = `<svg viewBox='0 0 16 16' aria-hidden='true'>${DRAWING}</svg>`;

/** The same mark as a `data:` URL. src/client/manager/sidebar/tabIcon.ts adds a dot before its `%3C/svg%3E`, in this 16×16 box. */
export const LOGO_ICON = `data:image/svg+xml,${`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'>${DRAWING}</svg>`
  .replaceAll('<', '%3C')
  .replaceAll('>', '%3E')
  .replaceAll('#', '%23')}`;
