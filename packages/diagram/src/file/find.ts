/** Reads the values of a style: what is missing or makes no sense is as usual. */
export type Find = (key: string) => string | undefined;

/** Beyond this nothing can be drawn, and a file with it is broken. */
const FAR = 1e7;
export function numberOf(value: string | undefined, standard: number): number {
  const number = value === undefined || value.trim() === '' ? Number.NaN : Number(value);
  return Number.isFinite(number) && Math.abs(number) <= FAR ? number : standard;
}
export const flag = (value: string | undefined, standard = false): boolean =>
  value === undefined ? standard : value === '1' || value === 'true';

export const oneOf = <T extends string>(
  value: string | undefined,
  all: readonly T[],
  standard: T,
): T => all.find((one) => one === value) ?? standard;
