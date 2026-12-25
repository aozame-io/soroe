/** What the parts for files know of a file: its kind, its size in words and its place in a list. */
import type { ReactNode } from '#jsx';

import { sortRows, type Sort, type ValueColumn } from './tableRows';

export type FileKind =
  | 'folder'
  | 'image'
  | 'video'
  | 'audio'
  | 'pdf'
  | 'document'
  | 'spreadsheet'
  | 'presentation'
  | 'archive'
  | 'font'
  | 'model'
  | 'code'
  | 'other';

/** A file or a folder, as the app has it. Put more in it for columns of your own. */
export type FileItem = {
  id: string;
  name: string;
  /** Left out, it is told from the end of the name. A folder has to say `folder`. */
  kind?: FileKind | undefined;
  /** In bytes. */
  size?: number | undefined;
  /** A day (`2026-12-22`), a time as text, as milliseconds, or a `Date`. */
  modified?: string | number | Date | undefined;
  /** A small picture of what is in it. */
  src?: string | undefined;
  /** Shown behind the name, such as a star or a sign that it is shared. Give each one a name. */
  marks?: ReactNode;
  /** It is on its way, or being worked on: it cannot be opened or moved. */
  busy?: boolean | undefined;
  /** How much of it has arrived, from 0 to 1. Left out, a ring turns while it is `busy`. */
  progress?: number | undefined;
};

const ENDINGS: readonly (readonly [FileKind, string])[] = [
  ['image', 'png jpg jpeg gif webp avif svg heic heif bmp tif tiff ico'],
  ['video', 'mp4 mov webm mkv avi m4v mpg mpeg'],
  ['audio', 'mp3 wav m4a aac flac ogg opus aif aiff'],
  ['pdf', 'pdf'],
  ['document', 'doc docx odt rtf txt md pages'],
  ['spreadsheet', 'xls xlsx ods csv tsv numbers'],
  ['presentation', 'ppt pptx odp key'],
  ['archive', 'zip gz tgz tar 7z rar bz2 xz zst'],
  ['font', 'ttf otf woff woff2'],
  ['model', 'glb gltf vrm stl obj ply 3mf fbx usdz step stp blend'],
  [
    'code',
    'js jsx ts tsx mjs cjs json html css scss py rb go rs java c h cpp cs php sh sql xml yml yaml toml vue svelte',
  ],
];
const KINDS: ReadonlyMap<string, FileKind> = /* @__PURE__ */ new Map(
  /* @__PURE__ */ ENDINGS.flatMap(([kind, ends]) =>
    ends.split(' ').map((end) => [end, kind] as const),
  ),
);

/** Where the ending of a name begins, its dot included. The end of the name when it has none. */
export function endingAt(name: string): number {
  const at = name.lastIndexOf('.');
  // `.env` is a name, not an ending
  return at > 0 && at < name.length - 1 ? at : name.length;
}

/** The kind of a file, told from the end of its name: `Report.pdf` is a `pdf`. */
export const fileKind = (name: string): FileKind =>
  KINDS.get(name.slice(endingAt(name) + 1).toLowerCase()) ?? 'other';

export const kindOf = ({ kind, name }: Pick<FileItem, 'kind' | 'name'>): FileKind =>
  kind ?? fileKind(name);

const UNITS = ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte', 'petabyte'];

/**
 * A size in words, in the language: `1.2 MB`. 1 kB is 1,000 bytes, as on a Mac and on the disks
 * themselves.
 */
export function formatBytes(bytes: number, locale?: string): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '';
  let value = Math.round(bytes);
  let unit = 0;
  // Rounded first: 999,999 bytes are 1 MB and not 1,000 kB
  // oxlint-disable-next-line no-restricted-syntax -- goes on to the next unit while the number is too large for this one
  while (Math.round(value) >= 1000 && unit < UNITS.length - 1) {
    value /= 1000;
    unit += 1;
  }
  return new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: UNITS[unit] ?? 'byte',
    maximumFractionDigits: Math.round(value * 10) < 100 ? 1 : 0,
  }).format(value);
}

const DAY = /^\d{4}-\d\d-\d\d$/u;

/** When a file was changed, in milliseconds. Undefined for what is no time. */
export function timeOf(modified: FileItem['modified']): number | undefined {
  if (modified === undefined || modified === '') return undefined;
  const time = new Date(modified).getTime();
  return Number.isNaN(time) ? undefined : time;
}

/** A day stays that day everywhere; a time is shown in the time zone of the user. */
export function formatModified(modified: FileItem['modified'], locale: string): string {
  const time = timeOf(modified);
  if (time === undefined) return '';
  const isDay = typeof modified === 'string' && DAY.test(modified);
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    ...(isDay ? { timeZone: 'UTC' } : {}),
  }).format(time);
}

/**
 * The files in the order of a column, folders always first. Those that are equal go by their name.
 * Without a `sort` the order stays as it is.
 */
export function sortFiles<T extends FileItem>(
  items: readonly T[],
  sort: Sort | null | undefined,
  locale?: string,
  columns: readonly ValueColumn<T>[] = [],
): readonly T[] {
  if (sort === undefined || sort === null) return items;
  const all: ValueColumn<T>[] = [
    { id: 'name', value: ({ name }) => name },
    { id: 'modified', value: ({ modified }) => timeOf(modified) },
    { id: 'size', value: ({ size }) => size },
    ...columns,
  ];
  const byName = sortRows(items, all, { column: 'name', direction: 'ascending' }, locale);
  const sorted = sortRows(byName, all, sort, locale);
  const isFolder = (item: T): boolean => kindOf(item) === 'folder';
  return [...sorted.filter(isFolder), ...sorted.filter((item) => !isFolder(item))];
}
