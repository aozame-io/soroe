/** Latitude and longitude as people write and paste them. */
import { isPoint, rounded, type GeoPoint } from './point';

/** `35.6812, 139.7671`. */
export const writePoint = (point: GeoPoint): string => {
  const { latitude, longitude } = rounded(point);
  return `${latitude}, ${longitude}`;
};

const NUMBER = String.raw`([+-]?\d{1,3}(?:\.\d+)?)\s*°?\s*([NSEW北南東西东])?`;
const PAIR = new RegExp(`^[(（]?${NUMBER}(?:\\s*[,、，;/]\\s*|\\s+)${NUMBER}[)）]?$`, 'iu');
const BELOW = /[SW南西]/iu;
const ACROSS = /[EW東西东]/iu;

const signed = (number: string, way: string): number =>
  BELOW.test(way) ? -Math.abs(Number(number)) : Number(number);

/**
 * Two numbers, the latitude first, as map apps copy them. Letters or signs for the directions may stand
 * behind them, and decide which is which. Undefined for anything else.
 */
export function readPoint(text: string): GeoPoint | undefined {
  // Full-width digits and commas of a Japanese keyboard, and the longer minus
  const plain = text
    .normalize('NFKC')
    .replaceAll(/[−ー–]/gu, '-')
    .trim();
  const [, first, firstWay = '', second, secondWay = ''] = PAIR.exec(plain) ?? [];
  if (first === undefined || second === undefined) return undefined;
  if (firstWay !== '' && secondWay !== '' && ACROSS.test(firstWay) === ACROSS.test(secondWay))
    return undefined;
  const [a, b] = [signed(first, firstWay), signed(second, secondWay)];
  const isTurned = ACROSS.test(firstWay) || (secondWay !== '' && !ACROSS.test(secondWay));
  const point = isTurned ? { latitude: b, longitude: a } : { latitude: a, longitude: b };
  return isPoint(point) ? rounded(point) : undefined;
}
