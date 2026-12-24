/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useWords } from './context';

import s from './installSteps.module.css';

export type InstallStepsProps = {
  /**
   * Whose steps: `ios` for any browser on an iPhone or iPad, `mac` for Safari on a Mac. `browser` is for
   * a page that opened inside another app, such as a messenger: how to open it in the browser first.
   */
  way: 'ios' | 'mac' | 'browser';
};

/** A box with an arrow out of it, as the button looks on an iPhone. `ShareIcon` is the one of Android. */
const SHARE = 'M8 9.5v-8M5.2 4.2 8 1.5l2.8 2.7M5.5 6.5h-2v8h9v-8h-2';

/**
 * How to put the app on the home screen or in the Dock, step by step, where the browser has it only in
 * a menu of its own. Put it in a `Dialog` that a button opens.
 */
export function InstallSteps({ way }: InstallStepsProps) {
  const { installSteps } = useWords();
  return (
    <ol className={s['steps']}>
      {installSteps[way].map((step) => {
        const [before = '', after] = step.split('{share}');
        return (
          <li key={step}>
            {before}
            {after === undefined ? null : (
              <svg className={s['sign']} viewBox="0 0 16 16" aria-hidden="true">
                <path d={SHARE} />
              </svg>
            )}
            {after}
          </li>
        );
      })}
    </ol>
  );
}
