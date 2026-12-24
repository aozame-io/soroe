/** The value axis: from which number to which, and where its lines are. */
export type Scale = {
  min: number;
  max: number;
  /** From `min` to `max`, the same distance apart. */
  ticks: number[];
  /** The same distance is the same factor, not the same amount. All of it is above zero. */
  isLog?: boolean;
};

/** 1, 2 or 5 times a power of ten: the first that is not smaller than `raw`. */
function roundStep(raw: number): number {
  const power = 10 ** Math.floor(Math.log10(raw));
  const found = [1, 2, 5, 10].find((times) => times * power >= raw) ?? 10;
  return found * power;
}

/** Without the dust of binary fractions: 0.1 + 0.2 is 0.3 here. */
const clean = (value: number, step: number): number =>
  Number(value.toFixed(Math.max(0, -Math.floor(Math.log10(step)))));

/**
 * An axis that holds `low` and `high`, with lines at round numbers: about `lines` steps of 1, 2 or 5
 * times a power of ten. Numbers that are not finite count as zero; when both are the same, the axis
 * is one wide, so 0 to 1 when there is nothing to show.
 */
export function scaleOf(low: number, high: number, lines = 5): Scale {
  const [a, b] = [Number.isFinite(low) ? low : 0, Number.isFinite(high) ? high : 0];
  const [from, to] = a === b ? [a, a + 1] : [Math.min(a, b), Math.max(a, b)];
  const step = roundStep((to - from) / Math.max(1, Math.floor(lines)));
  const first = Math.floor(from / step);
  const last = Math.ceil(to / step);
  const ticks = Array.from({ length: last - first + 1 }, (_, i) => clean((first + i) * step, step));
  return { min: ticks[0] ?? 0, max: ticks.at(-1) ?? 1, ticks };
}

/** Up to this many powers of ten have lines at 2 and 5 between them. */
const SPLIT = 2;
/** About as many lines as a logarithmic axis has at most. */
const LOG_LINES = 7;
/** The powers of ten that a number can be. */
const POWERS = 300;

const powerOf = (value: number, round: (raw: number) => number): number =>
  Math.min(POWERS, Math.max(-POWERS, round(Math.log10(value))));

/** `times` times ten to the `power`, without the dust of binary fractions. */
const tenTo = (power: number, times = 1): number => Number(`${times}e${power}`);

/**
 * A logarithmic axis that holds `low` and `high`: with lines at 1, 2 and 5 times the powers of ten
 * when it is short, at powers of ten when it is long, and at every second or third when it is very
 * long. Ends that are not above zero have no place on it: with none that has, the axis is 1 to 10.
 */
export function logScaleOf(low: number, high: number): Scale {
  const known = [low, high].filter((value) => Number.isFinite(value) && value > 0);
  const [from, to] = known.length === 0 ? [1, 10] : [Math.min(...known), Math.max(...known)];
  const first = powerOf(from, Math.floor);
  const last = Math.max(first + 1, powerOf(to, Math.ceil));
  const span = last - first;
  if (Math.log10(to) - Math.log10(from) <= SPLIT) {
    const all = Array.from({ length: span + 1 }, (_, at) =>
      [1, 2, 5].map((times) => tenTo(first + at, times)),
    ).flat();
    const start = Math.max(
      0,
      all.findLastIndex((tick) => tick <= from),
    );
    const end = Math.max(
      start + 1,
      all.findIndex((tick) => tick >= to),
    );
    const ticks = all.slice(start, end + 1);
    return { min: ticks[0] ?? 1, max: ticks.at(-1) ?? 10, ticks, isLog: true };
  }
  const step = Math.ceil(span / (LOG_LINES - 1));
  const ticks = Array.from({ length: Math.ceil(span / step) + 1 }, (_, at) =>
    tenTo(first + at * step),
  );
  return { min: ticks[0] ?? 1, max: ticks.at(-1) ?? 10, ticks, isLog: true };
}

/** Where a value is on the axis, in percent from its start. Outside the axis it stays at the end. */
export function placeOf(scale: Scale, value: number): number {
  const at = scale.isLog === true ? (n: number) => Math.log10(Math.max(n, scale.min)) : Number;
  const part = ((at(value) - at(scale.min)) / (at(scale.max) - at(scale.min))) * 100;
  return Math.min(100, Math.max(0, Number(part.toFixed(3))));
}
