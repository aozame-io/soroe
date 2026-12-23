/** The value axis: from which number to which, and where its lines are. */
export type Scale = {
  min: number;
  max: number;
  /** From `min` to `max`, the same distance apart. */
  ticks: number[];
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

/** Where a value is on the axis, in percent from its start. Outside the axis it stays at the end. */
export function placeOf(scale: Scale, value: number): number {
  const part = ((value - scale.min) / (scale.max - scale.min)) * 100;
  return Math.min(100, Math.max(0, Number(part.toFixed(3))));
}
