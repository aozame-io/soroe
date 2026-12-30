/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** The words over the canvas while it is waited for (./canvasWait.ts says when). */
import { cx } from '#ui';
import { Button } from '#ui/jsx';

import { t } from '../../common/i18n';

import s from './canvasWait.module.css';

export type Failure = {
  text: string;
  detail: string;
  retry: () => void;
  /** Called when the words appear. */
  onShown?: () => void;
};

export type Waiting = {
  /** What is on its way: the name of the entry. Unknown until the index has come. */
  title: string | undefined;
  /** Nothing is drawn in the canvas yet, so the words go in its middle. */
  blank: boolean;
  /** Loads the canvas again. */
  retry: () => void;
};

/** `slow`: it takes so long that the reader is offered a way out. */
export function WaitSign({ p, slow }: { p: Waiting; slow: boolean }) {
  return (
    <>
      <div class={s['line']} />
      <div class={cx(s['sign'], !p.blank && s['is-over'], !p.blank && !slow && s['is-quiet'])}>
        <p>{p.title === undefined ? t('Loading…') : t('Loading “{title}”…', { title: p.title })}</p>
        {slow ? (
          <>
            <p>{t('This is taking longer than usual.')}</p>
            <Button onClick={p.retry}>{t('Load again')}</Button>
          </>
        ) : null}
      </div>
    </>
  );
}

export function FailedSign({ p }: { p: Failure }) {
  return (
    <div class={cx(s['sign'], s['is-failed'])}>
      <p>{p.text}</p>
      {p.detail === '' ? null : <p class={s['detail']}>{p.detail}</p>}
      <Button onClick={p.retry}>{t('Try again')}</Button>
    </div>
  );
}
