/** The box at the pointer (Inspect). What draws it is read when Inspect is first turned on. */
import type { createInspector as create } from '#ui/inspect';

import { pageWords } from '../../common/pageWords';
import { TIP_DELAY, type TipDelay } from './shared';

type Inspector = ReturnType<typeof create>;

export function inspectorOf(matchMedia: (query: string) => MediaQueryList) {
  let labelDelay: TipDelay = TIP_DELAY;
  let shown = false;
  let inspector: Inspector | undefined;
  let loading: Promise<void> | undefined;
  const load = async (): Promise<void> => {
    const { createInspector } = await import('#ui/inspect');
    inspector = createInspector({ matchMedia, words: pageWords, labelDelay });
    if (shown) inspector.enable();
  };
  return {
    setLabelDelay: (delay: TipDelay): void => {
      labelDelay = delay;
      inspector?.setLabelDelay(delay);
    },
    show: (next: boolean): void => {
      shown = next;
      if (inspector === undefined) {
        if (shown) loading ??= load();
      } else if (shown) inspector.enable();
      else inspector.disable();
    },
  };
}
