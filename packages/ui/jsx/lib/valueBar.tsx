/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactNode } from '#jsx';

import s from './valueBar.module.css';

/**
 * The line below a viewer with the whole of what is chosen in it, where a row has room for a part. As
 * high with little as with much, so that nothing above it moves.
 */
export function ValueBar(props: { name: string; text: ReactNode; children?: ReactNode }) {
  const { name, text, children } = props;
  return (
    <div className={s['bar']}>
      <span className={s['name']}>{name}</span>
      <div
        className={s['text']}
        role="group"
        aria-label={name}
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- 長い値を、キーボードでスクロールできるように
        tabIndex={0}
      >
        {text}
      </div>
      <span className={s['actions']}>{children}</span>
    </div>
  );
}
