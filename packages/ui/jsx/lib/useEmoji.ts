/** The data of the emoji picker for a component: loaded when it first shows, with what the device draws. */
import { useEffect, useState } from '#jsx';

import { emojiDrawnHere } from './emojiDrawn';
import { ALL_DRAWN, type EmojiDrawn } from './emojiList';
import { loadEmoji, type EmojiLanguage, type EmojiSet } from './emojiLoad';

export type EmojiLoad = {
  /** Undefined until it is loaded. */
  set: EmojiSet | undefined;
  drawn: EmojiDrawn;
  isFailed: boolean;
  retry: () => void;
};

type Loaded = { language: EmojiLanguage; set?: EmojiSet; drawn?: EmojiDrawn; isFailed?: boolean };

export function useEmoji(language: EmojiLanguage): EmojiLoad {
  const [loaded, setLoaded] = useState<Loaded>({ language });
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let isShown = true;
    const load = async (): Promise<void> => {
      try {
        const set = await loadEmoji(language);
        if (isShown) setLoaded({ language, set, drawn: emojiDrawnHere(set.probes) });
      } catch {
        if (isShown) setLoaded({ language, isFailed: true });
      }
    };
    void load();
    return () => {
      isShown = false;
    };
  }, [language, tries]);
  // The names of another language are not shown while the new ones load
  const now = loaded.language === language ? loaded : { language };
  return {
    set: now.set,
    drawn: now.drawn ?? ALL_DRAWN,
    isFailed: now.isFailed === true,
    retry: () => {
      setLoaded({ language });
      setTries((n) => n + 1);
    },
  };
}
