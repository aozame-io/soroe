/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CommentPin } from '#soroe-ui';

import type { ModelComments } from './useModelComments';

import s from './model.module.css';

/** The tip of a mark is where `pins.ts` puts the element around it. */
const HERE = { left: '0', top: '0' };

type ModelMarksProps = Pick<ModelComments, 'marks' | 'marksRef' | 'state'>;

/** The marks of the comments, over the picture. What is behind the model is fainter. */
export function ModelMarks({ marks, marksRef, state }: ModelMarksProps) {
  return (
    <div ref={marksRef} className={s['marks']}>
      {marks.map(({ id, thread }) => (
        <div key={id} className={s['mark']} data-mark={id}>
          {thread === undefined ? (
            <span className={s['draft']} />
          ) : (
            <CommentPin thread={thread} state={state} at={HERE} />
          )}
        </div>
      ))}
    </div>
  );
}
