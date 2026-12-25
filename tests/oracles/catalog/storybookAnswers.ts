import type { StorySortOrder } from '../../../src/csf/storySort';
/** The shape of storybookAnswers.json, which `scripts/storybookAnswers.ts` writes. */
import type { StoriesEntry } from '../../../src/options/define';

export type TitleCase = {
  file: string;
  stories: StoriesEntry;
  title?: string | undefined;
  answer: string;
};
export type SortCase = {
  entries: { title: string; name: string; file: number }[];
  order: StorySortOrder;
  sort: {
    order?: StorySortOrder;
    method?: 'alphabetical' | 'configure';
    includeNames?: boolean;
    locales?: string;
  };
  /** Positions in `entries`, sorted. */
  answer: number[];
};

export type Answers = {
  /** The Storybook version that answered. */
  storybook: string;
  /** Import paths in the order the `stories` patterns find them. */
  files: string[];
  /** Title, story name, id (`null`: Storybook throws). */
  ids: [string, string, string | null][];
  /** Export name, story name. */
  names: [string, string][];
  tags: [string[], string[]][];
  titles: TitleCase[];
  sorts: Omit<SortCase, 'order'>[];
};
