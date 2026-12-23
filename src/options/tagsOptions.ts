import { isRecord } from '../guards';
/** `tags` of the config (Storybook's tag options), read without trusting its shape. */
import type { TagsOptions } from './define';

const flag = (v: unknown): boolean | undefined => (typeof v === 'boolean' ? v : undefined);

export function toTagsOptions(value: unknown): TagsOptions | undefined {
  if (!isRecord(value)) return undefined;
  return Object.fromEntries(
    Object.entries(value).flatMap(([tag, o]) => {
      if (!isRecord(o)) return [];
      const selection = o['defaultFilterSelection'];
      return [
        [
          tag,
          {
            defaultFilterSelection:
              selection === 'include' || selection === 'exclude' ? selection : undefined,
            hideFromSidebar: flag(o['hideFromSidebar']),
            hideFromAutodocs: flag(o['hideFromAutodocs']),
            hideFromFilterPanel: flag(o['hideFromFilterPanel']),
          },
        ],
      ];
    }),
  );
}
