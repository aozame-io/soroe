/** What was changed in Controls: it changes the HTML too, so it is listed with the changes of the panel. */
import type { API } from '../../../../manager';
import { argsDelta } from '../../../../shared/csf/urlArgs';
import { isRecord } from '../../../../shared/guards';
import type { ArgEdit } from '../shared';

const written = (value: unknown): string | undefined =>
  value === undefined ? undefined : JSON.stringify(value, undefined, 2);

/** Of the story on screen, and not a function: it has no words to show. */
export function argEdits(api: API): ArgEdit[] {
  const data = api.getCurrentStoryData();
  if (data === undefined) return [];
  const { args, initialArgs, title, name: story } = data;
  return Object.keys(argsDelta(initialArgs, args))
    .filter((name) => !isRecord(args[name]) || !('__fn' in args[name]))
    .map((name) => ({
      kind: 'arg',
      id: `arg-${name}`,
      name,
      before: written(initialArgs[name]),
      after: written(args[name]),
      story: `${title} / ${story}`,
    }));
}
