/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useId, useRef, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { holdGuideTips } from './guideTipsHold';
import { MANUAL } from './popup';

import m from '../../src/motion.module.css';
import o from './overlay.module.css';

export type GuideTip = {
  /** A CSS selector of what it is about: a field, a button. It can come and go. */
  target: string;
  /** What to know about it. Nothing to press: it is read along with the name of the field. */
  text: ReactNode;
};

export type GuideTipsProps = { tips: readonly GuideTip[] };

/**
 * Explains fields and buttons of a screen without changing them: the words show while the pointer or
 * the focus is on one. Once in the app or on a page. Where you write the control yourself, use the
 * `hint` of `FormField`, or `Tooltip`.
 */
export function GuideTips({ tips }: GuideTipsProps) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const targets = tips.map(({ target }) => target);
  const targetsRef = useRef(targets);
  useEffect(() => {
    targetsRef.current = targets;
  });
  useEffect(
    () => (ref.current === null ? undefined : holdGuideTips(ref.current, () => targetsRef.current)),
    [],
  );
  return (
    <div ref={ref}>
      {tips.map(({ target, text }, i) => (
        <span
          key={target}
          {...MANUAL}
          className={cx(o['tooltip'], m['pops'])}
          id={`${id}-${String(i)}`}
          role="tooltip"
        >
          {text}
        </span>
      ))}
    </div>
  );
}
