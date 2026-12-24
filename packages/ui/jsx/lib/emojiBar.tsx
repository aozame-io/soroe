/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { cx } from '../../src/dom';
import { useWords } from './context';
import type { EmojiSection } from './emojiCells';
import { EMOJI_FONT } from './emojiDrawn';
import { EMOJI_TONES, handIn, type EmojiTone } from './emojiList';

import s from './emojiPicker.module.css';

/** The picture of the button that goes to a group. All of them are on every device. */
const SIGNS: Record<string, string> = {
  recent: '\u{1F552}',
  smileys: '\u{1F600}',
  people: '\u{1F44B}',
  animals: '\u{1F43B}',
  food: '\u{1F354}',
  travel: '\u{1F697}',
  activities: '\u{26BD}',
  objects: '\u{1F4A1}',
  symbols: '\u{1F523}',
  flags: '\u{1F6A9}',
};

type Props = {
  id: string;
  /** The skin tone that is set, while the tones are shown to choose from. */
  tone: EmojiTone | undefined;
  onTone: (tone: EmojiTone) => void;
  /** How many emoji a search found, while there is one. */
  found: string | undefined;
  sections: readonly EmojiSection[];
  /** The group that is in sight. */
  active: string | undefined;
  onGo: (section: string) => void;
};

/**
 * The line under the search field of the emoji picker: the groups to go to, the skin tones while
 * they are chosen, or how many emoji a search found.
 */
export function EmojiBar({ id, tone, onTone, found, sections, active, onGo }: Props) {
  const words = useWords();
  if (tone !== undefined)
    return (
      <div
        className={s['bar']}
        id={id}
        role="group"
        aria-label={words.skinTone}
        style={{ fontFamily: EMOJI_FONT }}
      >
        {EMOJI_TONES.map((own) => (
          <button
            key={own}
            type="button"
            className={cx(s['cell'], s['in-bar'], own === tone && s['is-on'])}
            aria-label={words.skinToneOf(own)}
            title={words.skinToneOf(own)}
            aria-pressed={own === tone ? 'true' : 'false'}
            onClick={() => onTone(own)}
          >
            {handIn(own)}
          </button>
        ))}
      </div>
    );
  if (found !== undefined)
    return (
      <div className={s['bar']} id={id}>
        <span className={s['count']} aria-hidden="true">
          {found}
        </span>
      </div>
    );
  return (
    <div className={s['bar']} id={id} style={{ fontFamily: EMOJI_FONT }}>
      {sections.map((section) => (
        <button
          key={section.id}
          type="button"
          className={cx(s['cell'], s['in-bar'], s['jump'], section.id === active && s['is-on'])}
          aria-label={section.title}
          title={section.title}
          aria-current={section.id === active ? 'true' : undefined}
          onClick={() => onGo(section.id)}
        >
          {SIGNS[section.id]}
        </button>
      ))}
    </div>
  );
}
