/** The motion of a globe that is turned: once a frame, rolling on when it is let go, or to a place. */

type Place = readonly [lon: number, lat: number];

export type Rolling = {
  /** The globe is turned by so many degrees, at this time. */
  by: (lon: number, lat: number, time: number) => void;
  /** The hand lets go: the globe rolls on and slows down. */
  letGo: (time: number) => void;
  /** The globe turns until this place is in its middle. */
  to: (place: Place) => void;
  stop: () => void;
};

/** The time in which the globe loses about two thirds of its speed, in milliseconds. */
const SLOWING = 320;
/** The slowest it rolls, in degrees for a millisecond. */
const SLOWEST = 0.004;
/** How long it takes to a place. */
const WAY = 400;
/** A hand that has been still for this long throws nothing. */
const STILL = 60;

const isCalm = (): boolean => globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * `turn` adds degrees to what is in the middle, `near` goes a part of the way to a place. Both are
 * called at most once a frame.
 */
export function rolling(
  turn: (lon: number, lat: number) => void,
  near: (place: Place, part: number) => void,
): Rolling {
  let frame: number | null = null;
  let waiting: [number, number] = [0, 0];
  let speed: [number, number] = [0, 0];
  let lastTime = 0;

  const stop = (): void => {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    waiting = [0, 0];
    speed = [0, 0];
  };
  const flush = (): void => {
    frame = null;
    const [lon, lat] = waiting;
    waiting = [0, 0];
    if (lon !== 0 || lat !== 0) turn(lon, lat);
  };
  return {
    stop,
    by: (lon, lat, time) => {
      const passed = Math.max(1, time - lastTime);
      lastTime = time;
      // The speed of the last moments, not of the last event alone
      const part = Math.min(1, passed / 40);
      speed = [
        speed[0] + (lon / passed - speed[0]) * part,
        speed[1] + (lat / passed - speed[1]) * part,
      ];
      waiting = [waiting[0] + lon, waiting[1] + lat];
      frame ??= requestAnimationFrame(flush);
    },
    letGo: (time) => {
      let [x, y] = speed;
      const isStill = time - lastTime > STILL || isCalm();
      if (frame !== null) cancelAnimationFrame(frame);
      flush();
      speed = [0, 0];
      if (isStill) return;
      let before: number | null = null;
      const roll = (now: number): void => {
        const passed = before === null ? 16 : now - before;
        before = now;
        turn(x * passed, y * passed);
        const less = Math.exp(-passed / SLOWING);
        [x, y] = [x * less, y * less];
        frame = Math.hypot(x, y) > SLOWEST ? requestAnimationFrame(roll) : null;
      };
      if (Math.hypot(x, y) > SLOWEST) frame = requestAnimationFrame(roll);
    },
    to: (place) => {
      stop();
      if (isCalm()) {
        near(place, 1);
        return;
      }
      let began: number | null = null;
      let before = 0;
      const go = (now: number): void => {
        began ??= now - 16;
        const passed = now - began;
        const isThere = passed >= WAY;
        near(place, isThere ? 1 : 1 - Math.exp(-(passed - before) / (WAY / 5)));
        before = passed;
        frame = isThere ? null : requestAnimationFrame(go);
      };
      frame = requestAnimationFrame(go);
    },
  };
}
