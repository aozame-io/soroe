/**
 * What an address asks of the catalog: anyone can write one. A parameter that does not fit counts as
 * one that is not there. `args` and `globals` are taken apart in ../csf/urlArgs.ts, which only lets
 * harmless values through.
 */
import { literal, picklist, pipe, transform, type InferOutput } from '#vendor/valibot.js';

import { fieldsOf } from '../../shared/model/lists';
import { Address, StoryId, Word } from '../../shared/model/names';
import { read } from '../../shared/model/read';
import { text } from '../../shared/model/text';

/** Several values in one: `a:1;b:2`. As long as the longest address that browsers and servers take. */
const Values = text('UrlValues', { min: 0, max: 100_000 });

const Flag = pipe(
  picklist(['true', '1', 'false', '0']),
  transform((value) => value === 'true' || value === '1'),
);
const Panel = pipe(
  picklist(['right', 'bottom', 'false', '0']),
  transform((value) => (value === 'right' || value === 'bottom' ? value : false)),
);

/** Of the manager (`index.html`). */
const ManagerQuery = fieldsOf({
  /** `/story/button--primary`, or the path of a page. */
  path: Address,
  args: Values,
  globals: Values,
  compare: picklist(['slider', 'side', 'diff']),
  compareWith: Word,
  /** Empty: no filters, rather than the default ones. */
  tags: Values,
  statuses: Values,
  full: Flag,
  nav: Flag,
  panel: Panel,
  shortcuts: Flag,
  addonPanel: Word,
});
export type ManagerQuery = InferOutput<typeof ManagerQuery>;

/** Of the canvas (`iframe.html`). */
const PreviewQuery = fieldsOf({
  id: StoryId,
  viewMode: picklist(['story', 'docs']),
  args: Values,
  globals: Values,
  navigator: literal('true'),
  embed: literal('true'),
});
export type PreviewQuery = InferOutput<typeof PreviewQuery>;

/** By name. Of a parameter that is there twice, the first one counts, as in `URLSearchParams.get`. */
const parameters = (search: string): Record<string, string> =>
  Object.fromEntries([...new URLSearchParams(search)].toReversed());

export const managerQuery = (search: string): ManagerQuery =>
  read(ManagerQuery, parameters(search)) ?? {};

export const previewQuery = (search: string): PreviewQuery =>
  read(PreviewQuery, parameters(search)) ?? {};
