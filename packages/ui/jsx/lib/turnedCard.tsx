/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { FlipHorizontalIcon } from '#icons';
import { useLayoutEffect, useRef, useState, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { Button } from '../button';
import { Icon } from '../icon';
import { inTheme, type LookProps, type TokenColor } from '../look';
import { CardLight, type CardFinish } from './cardLight';
import { useWords } from './context';
import { lightAt, sideAt, type Side } from './turnAngles';
import { holdTurning, type Turning } from './turning';

import s from './tiltCard.module.css';

/** What every card takes, whatever is on it. */
export type CardLook = Pick<LookProps, 'className' | 'style'> & {
  /** The color of the card, for both themes or one for each. The text on it is black or white by itself. */
  color?: TokenColor | undefined;
  /** A picture over the whole front. Choose `color` close to it: the text is black or white after that. */
  image?: string | undefined;
  /** What it is made of: how it shines when it is turned. */
  finish?: CardFinish;
  /** Which side is seen, where the app decides: the back while the security code is typed. */
  side?: Side;
  /** The side it starts with, where the card itself keeps it. */
  defaultSide?: Side;
  /** Told when the person turns it over. */
  onSideChange?: (side: Side) => void;
  /** It comes in with a turn when it is first seen: for one card that was just added or opened. */
  appears?: boolean;
  /** It only shows: nothing turns it, and it has no button. For cards in a list. */
  still?: boolean;
  /** Without the button below that turns it over. Then give another way: not everybody can drag. */
  withoutButton?: boolean;
};

export type TurnedCardProps = CardLook & {
  label: string;
  front: ReactNode;
  back?: ReactNode;
  /** Another class for both sides, and for the thing as a whole. */
  sideClass?: string | undefined;
  /** The sides are drawn by who uses this, with their own shape and light. */
  bare?: boolean;
};

/** What a card starts from when it comes in. */
const fromAngle = (hasBack: boolean) => ({ x: 28, y: hasBack ? -160 : -70 });
/** How long an app has to answer `onSideChange` with the new `side`, in ms. */
const ANSWER = 100;

const px = (n: number): string => n.toFixed(3);

/** Calls `seen` once a part of the element is on the screen. */
function whenSeen(el: Element, seen: () => void): () => void {
  if (typeof IntersectionObserver === 'undefined') {
    seen();
    return () => undefined;
  }
  const watch = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      watch.disconnect();
      seen();
    },
    { threshold: 0.3 },
  );
  watch.observe(el);
  return () => watch.disconnect();
}

/** The thing itself, with two sides, that is turned by hand. The cards are this with something on it. */
export function TurnedCard(props: TurnedCardProps) {
  const { label, front, back, sideClass, bare = false, color, image, finish = 'gloss' } = props;
  const { side, defaultSide = 'front', onSideChange, appears = false, still = false } = props;
  const { withoutButton = false, className, style } = props;
  const words = useWords();
  const [own, setOwn] = useState<Side>(defaultSide);
  const hasBack = back !== undefined && back !== null && back !== false;
  const shown = hasBack ? (side ?? own) : 'front';
  const areaRef = useRef<HTMLDivElement>(null);
  const frontRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLDivElement>(null);
  const turningRef = useRef<Turning>(undefined);
  // The listeners stay; they read what is drawn last
  const nowRef = useRef({ hasBack, shown, turn: (to: Side): void => setOwn(to) });
  const turn = (to: Side): void => {
    if (side === undefined) setOwn(to);
    onSideChange?.(to);
    // An app that keeps the side it gave gets it back
    if (side !== undefined)
      setTimeout(() => turningRef.current?.show(nowRef.current.shown), ANSWER);
  };
  useLayoutEffect(() => {
    nowRef.current = { hasBack, shown, turn };
  });
  useLayoutEffect(() => {
    const area = areaRef.current;
    if (area === null || still) return undefined;
    const turning = holdTurning(area, {
      hasBack: () => nowRef.current.hasBack,
      onSide: (to) => nowRef.current.turn(to),
      onTurn: (angle, lifted) => {
        const light = lightAt(angle);
        const isFront = sideAt(angle.y) === 'front';
        const values = {
          '--turn-x': `${px(angle.x)}deg`,
          '--turn-y': `${px(angle.y)}deg`,
          '--lifted': px(lifted),
          '--light-x': px(light.x),
          '--light-y': px(light.y),
          '--shaded': px(light.shade),
          '--turned': px(light.turned),
          '--front': isFront ? 'visible' : 'hidden',
          '--back': isFront ? 'hidden' : 'visible',
        };
        Object.entries(values).forEach(([name, value]) => {
          area.style.setProperty(name, value);
        });
      },
    });
    turningRef.current = turning;
    return () => {
      turningRef.current = undefined;
      turning.stop();
      // As the CSS has it, for one that is still from now on
      area.removeAttribute('style');
    };
  }, [still]);
  useLayoutEffect(() => {
    turningRef.current?.show(shown);
    // Not in the JSX: the frameworks write `inert` in different ways
    if (frontRef.current !== null) frontRef.current.inert = shown === 'back';
    if (backRef.current !== null) backRef.current.inert = shown === 'front';
  }, [shown, hasBack, still]);
  // Before it is painted: else it is there, gone, and comes
  useLayoutEffect(() => {
    const area = areaRef.current;
    if (area === null || !appears || still) return undefined;
    area.dataset['waits'] = '';
    const stop = whenSeen(area, () => {
      delete area.dataset['waits'];
      area.dataset['appears'] = '';
      turningRef.current?.startFrom(fromAngle(nowRef.current.hasBack));
    });
    return () => {
      delete area.dataset['waits'];
      stop();
    };
  }, [appears, still]);
  const sides = cx(s['side'], bare && s['is-bare'], sideClass);
  return (
    <div
      className={cx(s['card'], color !== undefined && s['has-color'], className)}
      style={
        color === undefined
          ? style
          : // oxlint-disable-next-line prefer-object-spread -- a spread does not take a generic type
            Object.assign({ '--card': inTheme(color) }, style)
      }
      role="group"
      aria-label={label}
    >
      <div
        ref={areaRef}
        className={cx(s['area'], still && s['is-still'], shown === 'back' && s['is-back'])}
      >
        <div className={cx(s['shadow'], bare && s['is-low'])} aria-hidden="true" />
        <div className={s['body']}>
          {!bare && [1, 2, 3].map((n) => <div key={n} className={s['edge']} aria-hidden="true" />)}
          <div ref={frontRef} className={sides} aria-hidden={shown === 'back' ? 'true' : undefined}>
            {image === undefined || bare ? null : <img className={s['image']} src={image} alt="" />}
            {front}
            {bare ? null : <CardLight finish={finish} />}
          </div>
          {hasBack ? (
            <div
              ref={backRef}
              className={cx(sides, s['is-behind'])}
              aria-hidden={shown === 'front' ? 'true' : undefined}
            >
              {back}
              {bare ? null : <CardLight finish={finish} />}
            </div>
          ) : null}
        </div>
      </div>
      {hasBack && !still && !withoutButton ? (
        <div className={s['tools']}>
          <Button quiet onClick={() => turn(shown === 'front' ? 'back' : 'front')}>
            <Icon name={FlipHorizontalIcon} />
            {shown === 'front' ? words.showBack : words.showFront}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
