/**
 * Stories an agent names, found in the story index: by id, or by file and export name. Same
 * matching and messages as Storybook 11's `findStoryIds` (the `stories` argument of `test run`).
 */
import { resolve } from 'node:path';

import { sanitize, storyNameFromExport } from '../csf/csf';
import { isRecord } from '../guards';
import type { IndexEntry } from '../types';

const MAX_SUGGESTIONS = 3;
const MAX_FILE_STORIES = 5;
const MAX_COMPONENT_TYPOS = 2;

export type StoryInput =
  | { storyId: string }
  | { absoluteStoryPath: string; exportName: string; explicitStoryName?: string | undefined };

type Found = { entry: IndexEntry } | { errorMessage: string };

/** Edit distance between two strings (insertions, deletions, substitutions). */
function leven(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  // oxlint-disable-next-line no-restricted-syntax -- each row of the table is made from the row before it
  for (let i = 0; i < a.length; i += 1) {
    const next = [i + 1];
    // oxlint-disable-next-line no-restricted-syntax -- as above, from the cell before it
    for (let j = 0; j < b.length; j += 1) {
      const cost = a[i] === b[j] ? 0 : 1;
      next.push(Math.min((row[j + 1] ?? 0) + 1, (next[j] ?? 0) + 1, (row[j] ?? 0) + cost));
    }
    row = next;
  }
  return row[b.length] ?? 0;
}

/** Whether a value is one story input; anything else is ignored. */
export function isStoryInput(value: unknown): value is StoryInput {
  if (!isRecord(value)) return false;
  if (typeof value['storyId'] === 'string') return true;
  return typeof value['absoluteStoryPath'] === 'string' && typeof value['exportName'] === 'string';
}

const isNonTestStory = (e: IndexEntry): boolean => e.type === 'story' && e.subtype !== 'test';

/** The title has the component id as a tail (`Forms/Button` for `forms-button` or `button`). */
function differsByTitlePrefix(entry: IndexEntry, componentId: string): boolean {
  const segments = entry.title.split('/').map((s) => sanitize(s));
  const entryComponentId = entry.id.split('--')[0] ?? '';
  return (
    segments.some((_, i) => segments.slice(i).join('-') === componentId) ||
    componentId.endsWith(`-${entryComponentId}`)
  );
}

function suggestStoryIds(entries: IndexEntry[], storyId: string): string[] {
  const [componentId = '', guessedSlug = ''] = storyId.split('--');
  const maxDistance = storyId.length / 3;
  return entries
    .filter((e) => isNonTestStory(e))
    .flatMap((entry) => {
      const [entryComponentId = '', entrySlug = ''] = entry.id.split('--');
      const misspelled =
        leven(componentId, entryComponentId) <=
        Math.min(MAX_COMPONENT_TYPOS, componentId.length / 3);
      const componentMatch =
        entryComponentId === componentId
          ? 2
          : differsByTitlePrefix(entry, componentId) || misspelled
            ? 1
            : 0;
      const sameComponent = componentMatch > 0;
      if (!sameComponent && Math.abs(entry.id.length - storyId.length) > maxDistance) return [];
      const distance = leven(storyId, entry.id);
      if (!sameComponent && distance > maxDistance) return [];
      const overlapsGuess =
        sameComponent &&
        guessedSlug !== '' &&
        entrySlug !== '' &&
        (entrySlug.includes(guessedSlug) || guessedSlug.includes(entrySlug));
      return [{ id: entry.id, componentMatch, overlapsGuess, distance }];
    })
    .toSorted(
      (a, b) =>
        b.componentMatch - a.componentMatch ||
        Number(b.overlapsGuess) - Number(a.overlapsGuess) ||
        a.distance - b.distance,
    )
    .slice(0, MAX_SUGGESTIONS)
    .map(({ id }) => id);
}

function closestFileStories(stories: IndexEntry[], exportName: string, guessed: string): string {
  const closest = stories
    .map((entry) => ({
      entry,
      distance: Math.min(leven(guessed, entry.name), leven(exportName, entry.exportName)),
    }))
    .toSorted((a, b) => a.distance - b.distance)
    .slice(0, MAX_FILE_STORIES)
    .map(({ entry }) => `"${entry.id}" (named "${entry.name}")`);
  const more =
    stories.length > closest.length ? ` (+${String(stories.length - closest.length)} more)` : '';
  return `Closest stories in that file: ${closest.join(', ')}${more}. If one of these is the story you meant, pass its ID as { storyId }`;
}

function findOne(root: string, entries: IndexEntry[], input: StoryInput): Found {
  if ('storyId' in input) {
    const entry = entries.find((e) => e.id === input.storyId);
    if (entry !== undefined) return { entry };
    const suggestions = suggestStoryIds(entries, input.storyId);
    const hint =
      suggestions.length > 0
        ? `. Did you mean ${suggestions.map((id) => `"${id}"`).join(', ')}?`
        : '';
    return { errorMessage: `No story found for story ID "${input.storyId}"${hint}` };
  }
  const { absoluteStoryPath, exportName, explicitStoryName } = input;
  const file = resolve(root, absoluteStoryPath);
  const fileStories = entries.filter(
    (e) => isNonTestStory(e) && resolve(root, e.importPath) === file,
  );
  const guessed = explicitStoryName ?? storyNameFromExport(exportName);
  const entry =
    fileStories.find((e) => e.exportName === exportName) ??
    fileStories.find((e) => e.name === explicitStoryName || e.name === guessed);
  if (entry !== undefined) return { entry };
  const hint =
    fileStories.length > 0
      ? closestFileStories(fileStories, exportName, guessed)
      : 'soroe has no stories indexed for that file. Check the path, and that the file matches the `stories` globs in the soroe config';
  return {
    errorMessage: `No story found for export name "${exportName}" with absolute file path "${absoluteStoryPath}". ${hint}`,
  };
}

/** Each input's story, or a message saying why there is none. */
export function findStoryIds(root: string, entries: IndexEntry[], inputs: StoryInput[]): Found[] {
  return inputs.map((input) => findOne(root, entries, input));
}
