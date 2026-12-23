/**
 * アイコンのスタイル（packages/ui-catalog の Icons/Styles）を、本物のブラウザーで描いて見る。
 * 線・ソリッド・2 トーン・シャープは CSS の変数と `calc()`・`max()` で切り替えるので、エンジンが式を読めないと
 * 線が細くなったり、線の絵とソリッドの絵が重なったりする。bun test の DOM では分からないので、ここで見る
 * （WebKit と Firefox の回も通る）。
 */
import { expect, test } from './fixtures';
import { urlOf } from './servers';

type Look = {
  line: string;
  cap: string;
  /** For each path: whether it is seen, and how strongly it is filled. */
  paths: { seen: string; fill: string }[];
};

const filled = (icons: Look[] = []): string[][] =>
  icons.map(({ paths }) => paths.filter(({ seen }) => seen === '1').map(({ fill }) => fill));
const seen = (icons: Look[] = []): string[] =>
  icons.map(({ paths }) => paths.map((path) => path.seen).join(''));
const other = (bits: string): string =>
  bits.replaceAll(/[01]/gu, (bit) => (bit === '1' ? '0' : '1'));
const four = <T>(make: () => T): T[] => Array.from({ length: 4 }, make);

test('should draw each icon as one drawing in every style: line, solid, two-tone and sharp', async ({
  page,
}) => {
  await page.goto(`${urlOf('ui', 'build')}/iframe.html?id=icons--styles`);
  await expect(page.locator('svg')).toHaveCount(16);
  const looks = await page.evaluate((): Look[] =>
    [...document.querySelectorAll('svg')].map((svg) => {
      const { strokeWidth, strokeLinecap } = getComputedStyle(svg);
      return {
        line: strokeWidth,
        cap: strokeLinecap,
        paths: [...svg.querySelectorAll('path')].map((path) => {
          const { opacity, fillOpacity, fill } = getComputedStyle(path);
          return { seen: opacity, fill: fill === 'none' ? 'none' : fillOpacity };
        }),
      };
    }),
  );
  // Bell, settings, heart and info, four times. Info has a drawing of its own for solid
  const [line, solid, duotone, sharp] = [0, 4, 8, 12].map((from) => looks.slice(from, from + 4));

  expect(line?.map((icon) => [icon.line, icon.cap])).toEqual(four(() => ['1.3px', 'round']));
  // No shape is filled, and nothing of the drawings for solid is seen
  expect(
    filled(line)
      .flat()
      .filter((fill) => fill !== 'none'),
  ).toEqual(['0', '0', '0', '0']);
  expect(seen(line).every((bits) => bits.startsWith('1'))).toBe(true);

  // Solid: a heavier line, every shape filled, and of an icon with two drawings the other one is seen
  expect(solid?.map((icon) => icon.line)).toEqual(four(() => '1.6px'));
  expect(
    new Set(
      filled(solid)
        .flat()
        .filter((fill) => fill !== 'none'),
    ),
  ).toEqual(new Set(['1']));
  expect(seen(solid)).toEqual(seen(line).map((bits) => (bits.includes('0') ? other(bits) : bits)));
  // The story has an icon of each kind: one with a drawing of its own for solid, one without
  expect(seen(line).some((bits) => bits.includes('0'))).toBe(true);

  // Two-tone and sharp change the line drawing alone
  expect(seen(duotone)).toEqual(seen(line));
  expect(
    filled(duotone)
      .flat()
      .filter((fill) => fill !== 'none'),
  ).toEqual(four(() => '0.2'));
  expect(sharp?.map((icon) => [icon.line, icon.cap])).toEqual(four(() => ['1.3px', 'square']));
  expect(seen(sharp)).toEqual(seen(line));
});
