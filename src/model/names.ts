/** The names that many kinds of data share. One used by a single model stays beside that model. */
import type { InferOutput } from '#vendor/valibot.js';

import { shownText, text } from './text';

/** `components-button--primary`; a composed catalog's id stands in front of it. */
export const StoryId = text('StoryId', { min: 1, max: 1000 });
export type StoryId = InferOutput<typeof StoryId>;

/** A heading or label that is shown. The longest one in Soroe's own examples has 26 characters. */
export const ShownTitle = shownText('Title', { max: 500 });

/** A description or message that is shown: long enough for an error with its stack. */
export const ShownDescription = shownText('Description', { max: 20_000 });

/** `./src/Button.stories.tsx`. The limit is the longest path Linux takes. */
export const FilePath = text('FilePath', { min: 1, max: 4096 });
