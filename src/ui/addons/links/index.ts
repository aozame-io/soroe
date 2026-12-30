/**
 * `@soroe/soroe/addons/links`: link stories to each other.
 *
 *   import { linkTo } from '@soroe/soroe/addons/links';
 *   export const First = { args: { onClick: linkTo('Inputs/Button', 'Second') } };
 *
 * Plain HTML works too: `<a data-soroe-title="Inputs/Button" data-soroe-story="Second">` (Storybook's
 * `data-sb-kind` / `data-sb-story` are understood as well).
 */
import { indexEntries, navigate } from '../../../previewApi';
import { toId } from '../../../shared/csf/csf';
import { resolveStoryId } from '../../../shared/csf/storyLinks';
import type { Decorator } from '../../../shared/types';

type Part = string | ((...args: unknown[]) => string);

const value = (part: Part, args: unknown[]): string =>
  typeof part === 'function' ? part(...args) : part;

/** Returns a handler that shows another story. `title` and `name` may be functions of the handler's arguments. */
export function linkTo(title: Part, name?: Part): (...args: unknown[]) => void {
  return (...args) => {
    navigate({
      title: value(title, args),
      ...(name === undefined ? {} : { name: value(name, args) }),
    });
  };
}

/** Manager URL of a story (`?path=/story/<id>`), relative to the catalog's root. */
export function hrefTo(title: string, name: string): Promise<string> {
  const id = resolveStoryId(indexEntries(), { title, name }) ?? toId(title, name);
  return Promise.resolve(`./?path=/story/${id}`);
}

/** Kept for Storybook compatibility: link attributes are handled globally, so this is a no-op. */
export const withLinks: Decorator = (Story) => Story();

export { navigate } from '../../../previewApi';
