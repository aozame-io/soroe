/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CloseIcon } from '#icons';
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { Button, IconButton } from '../button';
import { useWords } from './context';
import { holdGuide, type GuideHold } from './guideHold';
import type { GuideSide } from './guidePlace';
import { stopsIn, unfilled, type GuideTarget } from './guideTarget';
import { MANUAL } from './popup';

import m from '../../src/motion.module.css';
import s from './guide.module.css';

export type GuideStep = {
  title: string;
  /**
   * What to do here, and why. To read, not to press: with React, an `onClick` in it is not heard while
   * the card is in a modal dialog that is outside the app's root (`createPortal`).
   */
  text?: ReactNode;
  /**
   * What it is about: a CSS selector, or a function that finds the element. Without it the card is in
   * the middle of the window, for a welcome or a goodbye.
   */
  target?: GuideTarget;
  /** The side of it that the card is on, if there is room: `below`. */
  side?: GuideSide;
  /**
   * What the person does before the guide goes on. `press`: they press it themselves, and that takes
   * them on. `fill`: they fill it in, and `Next` says what is missing. Without it they only read.
   */
  action?: 'press' | 'fill';
};

export type GuideProps = {
  /** One after the other. All but `text` with markup and `target` functions can be kept as JSON. */
  steps: readonly GuideStep[];
  open: boolean;
  /** It is over: `done` after the last step, `closed` when the person had enough. With the step they were at. */
  onEnd: (how: 'done' | 'closed', step: number) => void;
  /** The step to show, from 0, for an app that keeps it, such as over a new page. Else the guide keeps it. */
  step?: number | undefined;
  onStep?: (step: number) => void;
  /** What a step is about is not on the screen: the page has changed, and the guide has not. */
  onMissing?: (step: number) => void;
  /** Whether all but what the step is about gets darker. It can be used all the same. */
  dim?: boolean;
};

/** What the listeners on the page read and call. */
type Now = {
  step: GuideStep | undefined;
  go: () => void;
  close: () => void;
  /** The buttons of the card. */
  next: () => void;
  back: () => void;
  onMissing: GuideProps['onMissing'];
};
const nothing = (): void => undefined;
const NOTHING = { go: nothing, close: nothing, next: nothing, back: nothing };
/** Says at a button of the card what it does. */
const DOES = 'data-guide-does';

function Run({ steps, onEnd, step, onStep, onMissing, dim = true }: Omit<GuideProps, 'open'>) {
  const words = useWords();
  const id = useId();
  const homeRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const holdRef = useRef<GuideHold | undefined>(undefined);
  const [own, setOwn] = useState(0);
  const [isMissing, setIsMissing] = useState(false);
  const [missingInput, setMissingInput] = useState<string | undefined>(undefined);
  const last = steps.length - 1;
  const at = Math.max(0, Math.min(step ?? own, last));
  const { title, text, action, target } = steps[at] ?? { title: '' };

  const go = (to: number): void => {
    if (to > last) onEnd('done', at);
    else {
      setOwn(to);
      onStep?.(to);
    }
  };
  const next = (): void => {
    const el = action === 'fill' ? holdRef.current?.target() : undefined;
    const wrong = el === undefined ? undefined : unfilled(el);
    if (wrong === undefined) go(at + 1);
    else {
      setMissingInput(wrong.reason === '' ? words.guideFill : wrong.reason);
      wrong.field.focus();
    }
  };
  // The listeners on the page call what is drawn last
  const nowRef = useRef<Now>({ step: steps[at], ...NOTHING, onMissing });
  useLayoutEffect(() => {
    nowRef.current = {
      step: steps[at],
      go: () => go(at + 1),
      close: () => onEnd('closed', at),
      next,
      back: () => go(at - 1),
      onMissing,
    };
  });

  // The person goes back to where they were, unless they are somewhere else by now
  useLayoutEffect(() => {
    const before = document.activeElement;
    const [home, card, ring] = [homeRef.current, cardRef.current, ringRef.current];
    // Not `onClick`: React hears nothing from a card that is in a dialog outside its root
    const onClick = (e: MouseEvent): void => {
      const button = e.target instanceof Element ? e.target.closest(`[${DOES}]`) : null;
      const does = button?.getAttribute(DOES);
      if (does === 'next' || does === 'back' || does === 'close') nowRef.current[does]();
    };
    card?.addEventListener('click', onClick);
    return () => {
      card?.removeEventListener('click', onClick);
      const isLost =
        document.activeElement === document.body || card?.contains(document.activeElement) === true;
      // Out of a dialog that they may be in, so that they go with the rest
      if (home !== null && ring !== null && card !== null) home.append(ring, card);
      if (!isLost) return;
      if (before instanceof HTMLElement && before !== document.body) before.focus();
      // That is gone, or behind a dialog: to what the step was about
      const about = holdRef.current?.target();
      if (about !== undefined && (document.activeElement !== before || before === document.body))
        stopsIn(about)[0]?.focus();
    };
  }, []);

  // Not `useEffect`: that may run after the first press
  useLayoutEffect(() => {
    const [home, card, ring] = [homeRef.current, cardRef.current, ringRef.current];
    if (home === null || card === null || ring === null) return undefined;
    setMissingInput(undefined);
    const hold = holdGuide(
      { home, card, ring },
      () => nowRef.current.step ?? {},
      (isGone) => {
        setIsMissing(isGone);
        if (isGone) nowRef.current.onMissing?.(at);
      },
    );
    holdRef.current = hold;
    let isPressed = false;
    const onPress = (e: Event): void => {
      if (isPressed || nowRef.current.step?.action !== 'press') return;
      if (!(e.target instanceof Node) || hold.target()?.contains(e.target) !== true) return;
      isPressed = true;
      const goOn = (): void => {
        clearTimeout(timer);
        removeEventListener('pagehide', goOn);
        nowRef.current.go();
      };
      // After all that the press does in the app. A link may leave the page before that
      const timer = setTimeout(goOn);
      addEventListener('pagehide', goOn);
    };
    const onKey = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape' || !(e.target instanceof Node) || !card.contains(e.target)) return;
      // Only the guide, not also the dialog it is in
      e.preventDefault();
      e.stopPropagation();
      nowRef.current.close();
    };
    document.addEventListener('click', onPress, true);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('click', onPress, true);
      document.removeEventListener('keydown', onKey, true);
      hold.letGo();
    };
  }, [at]);

  const hasNext = action !== 'press' || target === undefined || isMissing;
  return (
    <div ref={homeRef} className={s['home']}>
      <div
        {...MANUAL}
        ref={ringRef}
        data-guide-ring=""
        className={cx(s['ring'], dim && s['is-dim'])}
      />
      <div
        {...MANUAL}
        ref={cardRef}
        className={cx(s['card'], m['pops'])}
        id={id}
        role="dialog"
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-text ${id}-count`}
        tabIndex={-1}
        data-guide=""
      >
        <div className={s['head']}>
          <strong className={s['title']} id={`${id}-title`}>
            {title}
          </strong>
          <IconButton icon={<CloseIcon />} label={words.close} {...{ [DOES]: 'close' }} />
        </div>
        <div className={s['text']} id={`${id}-text`}>
          {text}
          {isMissing ? <p className={s['missing']}>{words.guideMissing}</p> : null}
        </div>
        <div role="alert">
          {missingInput === undefined ? null : <p className={s['wrong']}>{missingInput}</p>}
        </div>
        <div className={s['foot']}>
          <span className={s['count']} id={`${id}-count`}>
            {words.outOf(at + 1, steps.length)}
          </span>
          {at > 0 ? <Button {...{ [DOES]: 'back' }}>{words.guideBack}</Button> : null}
          {hasNext ? (
            <Button tone="primary" {...{ [DOES]: 'next' }}>
              {at === last ? words.done : words.guideNext}
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/**
 * Walks a person through a task on the screen itself: a card points at one thing after the other, and
 * can wait until they have pressed it or filled it in. The page keeps working all the while.
 */
export function Guide({ open, ...run }: GuideProps) {
  return open && run.steps.length > 0 ? <Run {...run} /> : null;
}
