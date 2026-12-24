/** The data of the emoji picker for a component: loaded when it first shows, with what the device draws. */
import { useMemo } from '#jsx';

import { emojiDrawnHere } from './emojiDrawn';
import { ALL_DRAWN, type EmojiDrawn } from './emojiList';
import { loadEmoji, type EmojiLanguage, type EmojiSet } from './emojiLoad';
import { useLoaded } from './useLoaded';

export type EmojiLoad = {
  /** Undefined until it is loaded. */
  set: EmojiSet | undefined;
  drawn: EmojiDrawn;
  isFailed: boolean;
  retry: () => void;
};

export function useEmoji(language: EmojiLanguage): EmojiLoad {
  const { value: set, isFailed, retry } = useLoaded(language, loadEmoji);
  const drawn = useMemo(() => (set === undefined ? ALL_DRAWN : emojiDrawnHere(set.probes)), [set]);
  return { set, drawn, isFailed, retry };
}
