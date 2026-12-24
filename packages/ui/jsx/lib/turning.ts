/**
 * Lets a thing be turned by hand: it stays under the finger, goes on with a flick and swings to rest.
 * Without a framework, and without knowing what it looks like: that gets the angle, frame by frame.
 */
import { motionMs } from '../motion';
import { followPointer } from './drag';
import { hasArrived, swing, type Moving, type Spring } from './spring';
import { swallowClick } from './swipe';
import { leanTo, pulled, restAt, sideAt, type Angle, type Side } from './turnAngles';

export type TurnOptions = {
  /** Gets the angle whenever it changes, and how far it is lifted by the hand that holds it: 0 to 1. */
  onTurn: (angle: Angle, lifted: number) => void;
  /** Told which side it goes to, once it is let go or pressed. */
  onSide: (side: Side) => void;
  /** Whether it has a back to be turned to. */
  hasBack: () => boolean;
};

export type Turning = {
  /** Turns it to a side, if it is not on its way there. */
  show: (side: Side) => void;
  /** Puts it to an angle at once, from where it swings to rest. */
  startFrom: (angle: Angle) => void;
  stop: () => void;
};

/** After a hand: quick, with one small swing beyond. */
const LET_GO: Spring = { pull: 110, brake: 13 };
/** Under a pointer that is only over it: follows softly and does not swing. */
const LEANING: Spring = { pull: 150, brake: 24 };
/** By itself: slower, so that the eye can follow. */
const BY_ITSELF: Spring = { pull: 55, brake: 11 };

/** A move is a turn from here on, in px: less is a press with a shaky finger. */
const SLOP = 4;
/** What is pressed for itself, on the card too. */
const PRESSED = 'a, button, input, select, textarea, summary, label, [tabindex]';

const still = (at: number): Moving => ({ at, speed: 0 });

/** Else the browser drags the picture on the card away. */
const stay = (e: Event): void => e.preventDefault();

/** Where `at` is on a length, from -1 to 1. */
const part = (at: number, from: number, size: number): number =>
  Math.max(-1, Math.min(1, ((at - from) / size) * 2 - 1));

/**
 * Starts listening on `area`, which itself stays where it is. It needs `touch-action: pan-y`: a finger
 * that goes up or down scrolls the page. Where motion is turned off (`--soroe-motion-slow` is 0),
 * it still follows the hand, and is at rest at once when let go.
 */
export function holdTurning(area: HTMLElement, options: TurnOptions): Turning {
  const { onTurn, onSide, hasBack } = options;
  let [x, y, lift] = [still(0), still(0), still(0)];
  /** The turn at which it rests, and what the pointer over it adds. */
  let rest = 0;
  let lean: Angle = { x: 0, y: 0 };
  let spring = LET_GO;
  let isHeld = false;
  let start: Angle = { x: 0, y: 0 };
  let slack = { dx: 0, dy: 0 };
  let frame: number | undefined;
  let last: number | undefined;

  const isCalm = (): boolean => motionMs(area, 'slow') === 0;
  const tell = (): void => onTurn({ x: x.at, y: y.at }, lift.at);
  const halt = (): void => {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
    last = undefined;
  };
  const step = (now: number): void => {
    const seconds = last === undefined ? 1 / 60 : (now - last) / 1000;
    last = now;
    const goal = { x: lean.x, y: rest + lean.y, lift: isHeld ? 1 : 0 };
    lift = swing(lift, goal.lift, LEANING, seconds);
    if (!isHeld) {
      x = swing(x, goal.x, spring, seconds);
      y = swing(y, goal.y, spring, seconds);
    }
    const isThere =
      hasArrived(lift, goal.lift, 0.002) &&
      (isHeld || (hasArrived(x, goal.x, 0.02) && hasArrived(y, goal.y, 0.02)));
    if (isThere) {
      lift = still(goal.lift);
      if (!isHeld) [x, y] = [still(goal.x), still(goal.y)];
      halt();
    } else frame = requestAnimationFrame(step);
    tell();
  };
  /** Goes on until it has arrived. */
  const go = (): void => {
    if (isCalm()) {
      halt();
      lean = { x: 0, y: 0 };
      if (!isHeld) [x, y] = [still(0), still(rest)];
      lift = still(0);
      tell();
    } else frame ??= requestAnimationFrame(step);
  };
  const goTo = (turn: number): void => {
    const before = sideAt(rest);
    rest = turn;
    go();
    if (sideAt(rest) !== before) onSide(sideAt(rest));
  };

  const letGo = followPointer(area, {
    // A press on what the card is in, such as a button, still reaches it
    capture: false,
    onStart: (e) => {
      const pressed = e.target instanceof Element ? e.target.closest(PRESSED) : null;
      return pressed === null || !area.contains(pressed);
    },
    onMove: ({ dx, dy }, e) => {
      if (!isHeld) {
        if (Math.hypot(dx, dy) < SLOP) return;
        isHeld = true;
        // Caught in the middle of a swing, it stays where it is caught
        start = { x: x.at, y: y.at };
        slack = { dx, dy };
        area.dataset['held'] = '';
        if ('setPointerCapture' in area) area.setPointerCapture(e.pointerId);
      }
      const by = { dx: dx - slack.dx, dy: dy - slack.dy };
      const angle = pulled(start, by, area.offsetWidth, hasBack());
      [x, y] = [still(angle.x), still(angle.y)];
      tell();
      go();
    },
    onEnd: ({ vx, vy, cancelled }) => {
      if (!isHeld) {
        if (cancelled || !hasBack()) return;
        spring = BY_ITSELF;
        goTo(rest + 180);
        return;
      }
      isHeld = false;
      delete area.dataset['held'];
      swallowClick(area);
      const perPx = (180 / Math.max(area.offsetWidth, 1)) * 1000;
      const speed = cancelled ? { x: 0, y: 0 } : { x: -vy * perPx, y: vx * perPx };
      x = { at: x.at, speed: speed.x };
      y = { at: y.at, speed: speed.y };
      spring = LET_GO;
      goTo(restAt(y.at, speed.y, hasBack()));
    },
  });

  const onOver = (e: PointerEvent): void => {
    // A finger is never over it without holding it
    if (e.pointerType !== 'mouse' || isHeld || isCalm()) return;
    const box = area.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) return;
    lean = leanTo({
      x: part(e.clientX, box.left, box.width),
      y: part(e.clientY, box.top, box.height),
    });
    // Not in the middle of a turn, which would go on with another swing
    if (Math.abs(y.at - rest) < 25) spring = LEANING;
    go();
  };
  const onOut = (): void => {
    if (lean.x === 0 && lean.y === 0) return;
    lean = { x: 0, y: 0 };
    if (!isHeld) spring = LET_GO;
    go();
  };
  area.addEventListener('pointermove', onOver);
  area.addEventListener('pointerleave', onOut);
  area.addEventListener('dragstart', stay);

  return {
    show: (side) => {
      if (sideAt(rest) === side) return;
      spring = BY_ITSELF;
      rest += side === 'back' ? 180 : -180;
      go();
    },
    startFrom: (angle) => {
      if (isCalm()) return;
      [x, y] = [still(angle.x), still(rest + angle.y)];
      spring = BY_ITSELF;
      tell();
      go();
    },
    stop: () => {
      halt();
      letGo();
      area.removeEventListener('pointermove', onOver);
      area.removeEventListener('pointerleave', onOut);
      area.removeEventListener('dragstart', stay);
    },
  };
}
