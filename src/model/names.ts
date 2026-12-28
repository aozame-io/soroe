/** The names that many kinds of data share. One used by a single model stays beside that model. */
import type { InferOutput } from '#vendor/valibot.js';

import { amount, cutText, shownText, text } from './text';

/** `components-button--primary`; a composed catalog's id stands in front of it. */
export const StoryId = text('StoryId', { min: 1, max: 1000 });
export type StoryId = InferOutput<typeof StoryId>;

/** A heading or label that is shown. The longest one in Soroe's own examples has 26 characters. */
export const ShownTitle = shownText('Title', { max: 500 });

/** A description or message that is shown: long enough for an error with its stack. */
export const ShownDescription = shownText('Description', { max: 20_000 });

/** `./src/Button.stories.tsx`. The limit is the longest path Linux takes. */
export const FilePath = text('FilePath', { min: 1, max: 4096 });

/** A heading in a config: without one, the default is shown. */
export const Title = cutText('Title', { max: 500 });

/** A path, a glob or a package's name. 4,096 is the longest path of Linux. */
export const Path = text('Path', { min: 1, max: 4096 });

/** An address, or a path in its place. */
export const Address = text('Address', { min: 1, max: 8192 });

/** A short word of someone's own: a tag, a git ref, a variable, a mode. */
export const Word = text('Word', { min: 1, max: 1000 });

export const Port = amount('Port', { min: 0, max: 65_535, whole: true });

/** The name of an event between the halves of an addon, and of Storybook's own events. */
export const ChannelEvent = text('ChannelEvent', { min: 1, max: 1000 });
