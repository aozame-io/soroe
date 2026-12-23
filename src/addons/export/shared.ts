/** Names and value shapes shared by the halves of the export addon, and by the build (the list of files). */
import type { MessageKey } from '../../client/locales/ja';

export const ADDON_ID = 'soroe/export';

/** The name in the `addons` list of a config. */
export const ADDON_NAME = '@soroe/soroe/addons/export';

/** Manager → preview: save what the canvas shows. Payload: a `SaveRequest`. */
export const SAVE = `${ADDON_ID}/save`;
/** Preview → manager: how the saving ended. Payload: a `SaveResult`. */
export const SAVED = `${ADDON_ID}/saved`;

/**
 * Written by a build of a catalog that has the addon: the paths of all its files, from which the catalog
 * can be downloaded as one archive. A JSON array of strings with `/` between folders.
 */
export const FILES_FILE = 'soroe-files.json';

export const FORMATS = ['png', 'webp', 'svg', 'pdf'] as const;
export type Format = (typeof FORMATS)[number];

/** `component`: the box around what the story drew. `page`: the whole page, also what is scrolled away. */
export type Target = 'component' | 'page';

export type SaveRequest = { format: Format; target: Target; name: string };

/** What a vector picture leaves out, as the messages that tell the user. */
export const SKIPPED = [
  'Inset shadows',
  'Some gradients',
  'Background images that repeat',
  'Text shadows',
  'Vertical text',
  'Some list markers',
  'Rotated and skewed elements',
  'Fields that the browser draws itself',
  'Line breaks that a text area adds',
  'Images that are not scaled to their box',
  'A canvas with pictures from another site',
  'Frames, videos and plug-ins',
  'Images that could not be read',
] as const satisfies readonly MessageKey[];
export type Skipped = (typeof SKIPPED)[number];

export type SaveResult =
  | { ok: true; skipped: Skipped[] }
  /** `error` is the browser's own text. */
  | { ok: false; error: string };

/** A file name from a story's id or a catalog's title: no letters that a file system refuses. */
export function fileName(text: string, fallback: string): string {
  const name = text
    .trim()
    // oxlint-disable-next-line no-control-regex -- control characters are what must go
    .replaceAll(/[\u0000-\u001F<>:"/\\|?*]+/gu, '-')
    .replaceAll(/^[-.\s]+|[-.\s]+$/gu, '')
    .slice(0, 80);
  return name === '' ? fallback : name;
}
