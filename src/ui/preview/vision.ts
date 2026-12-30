/**
 * `globals.vision` (Storybook a11y addon's vision simulator): a CSS filter on the page while a
 * story is shown, and on the stories alone of a docs page (docs.module.css). Filters the story set on
 * `body` itself are kept.
 */
import { VISION_FILTER_DEFS } from '#ui/vision';

import { VISION_FILTERS } from '../common/visionFilters';

const DEFS_ID = 'storybook-a11y-vision-filters';
const escapeRegExp = (value: string): string =>
  value.replaceAll(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`);
const KNOWN = new RegExp(
  `(?:^|\\s)(?:${Object.values(VISION_FILTERS)
    .map((f) => escapeRegExp(f.filter))
    .join('|')})(?=\\s|$)`,
  'gu',
);
const warned = new Set<string>();

export function applyVision(vision: unknown, doc: Document = document): void {
  const { body } = doc;
  const others = body.style.filter.replaceAll(KNOWN, '').trim();
  const name = typeof vision === 'string' && vision !== '' ? vision : undefined;
  const filter = name === undefined ? undefined : VISION_FILTERS[name]?.filter;
  if (name !== undefined && filter === undefined && !warned.has(name)) {
    warned.add(name);
    console.warn(
      `[soroe] The vision simulation "${name}" is not available. Remove or replace the "globals.vision" value. Available values: ${Object.keys(VISION_FILTERS).join(', ')}.`,
    );
  }
  const story = doc.querySelector<HTMLElement>('#storybook-root')?.hidden === false;
  if (filter !== undefined && doc.querySelector(`#${DEFS_ID}`) === null)
    body.insertAdjacentHTML('beforeend', VISION_FILTER_DEFS);
  if (filter === undefined || story) body.style.removeProperty('--docs-vision');
  else body.style.setProperty('--docs-vision', filter);
  if (filter !== undefined && story) {
    body.style.filter = others === '' || others === 'none' ? filter : `${others} ${filter}`;
  } else {
    body.style.filter = others === 'none' ? '' : others;
  }
}
