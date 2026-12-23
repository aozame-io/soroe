/** The notes of this catalog: kept in this browser, and written as Markdown to hand them on. */
import { t } from '../../client/i18n';
import { store } from '../../client/manager/store';
import { isRecord } from '../../guards';
import type { Pin, Target } from './shared';

/** What a note is about: the element, and the story as it was. */
export type Place = Target & {
  storyId: string;
  /** `Button / Primary` */
  story: string;
  importPath: string;
  /** The address of the story, with its args and globals. */
  url: string;
};

export type Note = Place & { note: string };

const FIELDS = [
  'selector',
  'name',
  'text',
  'storyId',
  'story',
  'importPath',
  'url',
  'note',
] as const satisfies (keyof Note)[];

const isNote = (v: unknown): v is Note =>
  isRecord(v) &&
  FIELDS.every((key) => typeof v[key] === 'string') &&
  typeof v['width'] === 'number' &&
  typeof v['height'] === 'number';

/** Catalogs on one site, such as the previews of two pull requests, each have their own notes. */
const key = (): string => `pinNotes:${location.pathname.replace(/index\.html$/u, '')}`;

export function readNotes(): Note[] {
  const saved = store.get(key());
  return Array.isArray(saved) ? saved.filter((v) => isNote(v)) : [];
}

export function saveNotes(notes: readonly Note[]): void {
  store.set(key(), notes);
}

/** Notes by story, in the order in which the stories got their first one. */
export function byStory(notes: readonly Note[]): [first: Note, notes: Note[]][] {
  const groups = Object.values(Object.groupBy(notes, (n) => n.storyId));
  return groups.flatMap((group) => {
    const [first] = group ?? [];
    return first === undefined || group === undefined ? [] : [[first, group]];
  });
}

export const pinsOf = (notes: readonly Note[], storyId: string | undefined): Pin[] =>
  notes
    .filter((n) => n.storyId === storyId)
    .map(({ selector }, i) => ({ number: i + 1, selector }));

const code = (text: string): string => `\`${text.replaceAll('`', "'")}\``;

/** `(` and `)` would end the link early. */
const linkable = (url: string): string => url.replaceAll('(', '%28').replaceAll(')', '%29');

function item({ note, name, text, selector, width, height, url }: Note, i: number): string {
  const element = `${code(name)}${text === '' ? '' : ` “${text}”`}`;
  const size = `${String(width)}×${String(height)}`;
  return [
    `${String(i + 1)}. ${note.replaceAll('\n', '\n   ')}`,
    `   - ${t('Element')}: ${element}, ${code(selector)}`,
    `   - ${t('Canvas')}: ${size}, [${t('Open the story')}](${linkable(url)})`,
  ].join('\n');
}

export const toMarkdown = (notes: readonly Note[]): string =>
  byStory(notes)
    .map(
      ([{ story, importPath }, group]) =>
        `### ${story}\n\n${code(importPath)}\n\n${group.map((n, i) => item(n, i)).join('\n')}\n`,
    )
    .join('\n');
