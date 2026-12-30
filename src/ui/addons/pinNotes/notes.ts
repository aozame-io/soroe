/** The notes of this catalog: kept in this browser, and written as Markdown to hand them on. */
import { object } from '#vendor/valibot.js';

import { listOf } from '../../../shared/model/lists';
import { FilePath, ShownTitle, StoryId } from '../../../shared/model/names';
import { amount, shownText, text } from '../../../shared/model/text';
import { t } from '../../common/i18n';
import { readStored, writeStored } from '../../common/stored';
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

const Side = amount('CanvasSide', { min: 0, max: 1_000_000, whole: false });
const Label = shownText('NoteLabel', { max: 1000 });

/** A note is the user's own writing: a long one is cut on the next visit, never lost. */
const Notes = listOf(
  object({
    selector: text('Selector', { min: 1, max: 10_000 }),
    name: Label,
    text: Label,
    storyId: StoryId,
    story: ShownTitle,
    importPath: FilePath,
    url: text('Url', { min: 1, max: 100_000 }),
    note: shownText('Note', { max: 100_000 }),
    width: Side,
    height: Side,
  }),
);

/** Catalogs on one site, such as the previews of two pull requests, each have their own notes. */
const key = (): string => `pinNotes:${location.pathname.replace(/index\.html$/u, '')}`;

export const readNotes = (): Note[] => readStored(key(), Notes) ?? [];

export function saveNotes(notes: readonly Note[]): void {
  writeStored(key(), notes);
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

const code = (words: string): string => `\`${words.replaceAll('`', "'")}\``;

/** `(` and `)` would end the link early. */
const linkable = (url: string): string => url.replaceAll('(', '%28').replaceAll(')', '%29');

function item({ note, name, text: words, selector, width, height, url }: Note, i: number): string {
  const element = `${code(name)}${words === '' ? '' : ` “${words}”`}`;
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
