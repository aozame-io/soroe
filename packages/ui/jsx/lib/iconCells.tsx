/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { svg } from '#icons/svg';

import { drawingOf, type ListedIcon } from './iconList';
import type { IconDrawings } from './iconLoad';

import s from './emojiPicker.module.css';

export type IconSection = { id: string; title: string; items: readonly ListedIcon[] };

type Props = {
  /** The start of the ids of the headings. */
  id: string;
  sections: readonly IconSection[];
  drawings: IconDrawings;
  /** The icon that is chosen. */
  chosen: string | undefined;
};

/**
 * The icons of the picker, a button for each under the heading of its group. The picker listens for
 * the presses and the keys on the element around them, and that element has the style and the color.
 */
export function IconCells({ id, sections, drawings, chosen }: Props) {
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
            {section.items.map(({ name, title }) => (
              <button
                key={name}
                type="button"
                className={s['cell']}
                tabIndex={-1}
                aria-label={title}
                aria-pressed={name === chosen ? 'true' : 'false'}
                title={title}
                data-icon={name}
              >
                {svg(
                  drawings.LINE[drawingOf(name)] ?? '',
                  {},
                  false,
                  drawings.SOLID[drawingOf(name)],
                )}
              </button>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}
