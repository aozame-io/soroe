/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { inTone, type Emoji, type EmojiDrawn, type EmojiTone } from './emojiList';

import s from './emojiPicker.module.css';

export type EmojiSection = { id: string; title: string; items: readonly Emoji[] };

type Props = {
  /** The start of the ids of the headings. */
  id: string;
  sections: readonly EmojiSection[];
  tone: EmojiTone;
  drawn: EmojiDrawn;
  probed: string;
};

/**
 * The emoji of the picker, a button for each under the heading of its group. The picker listens for
 * the presses and the keys on the element around them, and says which one the Tab key stops at.
 */
export function EmojiCells({ id, sections, tone, drawn, probed }: Props) {
  return (
    <>
      {sections.map((section) => (
        <div
          key={section.id}
          role="group"
          aria-labelledby={`${id}-${section.id}`}
          data-section={section.id}
        >
          <div className={s['heading']} id={`${id}-${section.id}`}>
            {section.title}
          </div>
          <div className={s['cells']}>
            {section.items.map((item) => (
              <button
                key={item.emoji}
                type="button"
                className={s['cell']}
                tabIndex={-1}
                aria-label={item.name}
                title={item.name}
                data-emoji={inTone(item, tone, drawn, probed)}
                data-plain={item.emoji}
              >
                {inTone(item, tone, drawn, probed)}
              </button>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}
