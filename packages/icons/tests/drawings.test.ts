/** The drawings, line and solid: each has its components, keeps the order of its paths and stays in its box. */
import { expect, test } from 'bun:test';

import { warmChrome } from '../../../tests/chrome';
import { corners, outline, printed } from '../cut';
import { listIcons, solidName } from '../list';
import { parts } from '../parts';
// oxlint-disable import/no-namespace -- 全部のアイコンを見るため
import * as everything from '../src/all';
import * as drawings from '../src/drawings';
import * as solidDrawings from '../src/drawings.solid';
import * as icons from '../src/icons';
import * as solidIcons from '../src/icons.solid';
// oxlint-enable import/no-namespace
import { chrome } from './page';

warmChrome();

type Path = { props: { d: string; fill?: string; opacity?: string } };
/** What is seen in a solid theme alone. */
const IN_SOLID = 'var(--soroe-icon-solid, 0)';
/** The two paths that a component has drawn, as `parts` gives them: those of the line, or of a solid theme. */
function shown(children: unknown, inSolid = false): { shapes: string; lines: string } {
  const paths = (Array.isArray(children) ? children : [children])
    .map((child) => child as Path)
    .filter(({ props }) => (props.opacity === IN_SOLID) === inSolid);
  return {
    shapes: paths.find(({ props }) => props.fill !== undefined)?.props.d ?? '',
    lines: paths.find(({ props }) => props.fill === undefined)?.props.d ?? '',
  };
}

test('each drawing has one component of the same name, a group and words to find it by', async () => {
  const listed = await listIcons();
  const named = (key: string): string => `${key.charAt(0).toUpperCase()}${key.slice(1)}Icon`;
  expect(listed.map(({ name }) => name).toSorted()).toEqual(
    Object.keys(drawings).map(named).toSorted(),
  );
  expect(listed.map(({ name }) => name).toSorted()).toEqual(Object.keys(icons).toSorted());
  expect(new Set(listed.map(({ d }) => d)).size).toBe(listed.length);
  for (const { group, name, words, d } of listed) {
    expect(group, name).not.toBe('');
    expect(words, name).toMatch(/^[A-Z][^.]+\.$/u);
    expect(d, name).toBe(
      new Map(Object.entries(drawings)).get(name.charAt(0).toLowerCase() + name.slice(1, -4)) ?? '',
    );
  }
});

test('each icon has a solid one, and a drawing has its closed shapes first', async () => {
  const listed = await listIcons();
  expect(Object.keys(solidIcons).toSorted()).toEqual(
    listed.map(({ name }) => solidName(name)).toSorted(),
  );
  // What the package gives for a framework is both, and nothing else
  expect(Object.keys(everything).toSorted()).toEqual(
    [...Object.keys(icons), ...Object.keys(solidIcons)].toSorted(),
  );
  const lines = new Map(Object.entries(drawings));
  const filled = new Map(Object.entries(solidDrawings));
  expect(Object.keys(solidDrawings).filter((key) => !lines.has(key))).toEqual([]);
  for (const { name, d, solid } of listed) {
    const key = name.charAt(0).toLowerCase() + name.slice(1, -4);
    expect(solid, name).toBe(filled.get(key) ?? d);
    expect(filled.get(key), name).not.toBe(d);
    const filledIcon = new Map(Object.entries(solidIcons)).get(solidName(name))?.({});
    expect(parts(solid), name).toEqual(shown(filledIcon?.props.children));
    for (const drawing of [d, solid]) {
      // Only what is before the last `Z` is filled: a `z`, or a line that does not start anew, would be lost
      expect(drawing, name).not.toMatch(/z|m/u);
      expect(parts(drawing).lines, name).toMatch(/^(?:M|$)/u);
    }
  }
});

test('each component draws its own drawing, also with the Preact of Soroe itself', () => {
  const paths = new Map(Object.entries(drawings));
  const filled = new Map(Object.entries(solidDrawings));
  for (const [name, icon] of Object.entries(icons)) {
    const { type, props } = icon({ style: 'color:red' });
    expect(type).toBe('svg');
    expect(props).toMatchObject({
      'aria-hidden': 'true',
      style: 'vertical-align:-0.125em;color:red',
    });
    const key = name.charAt(0).toLowerCase() + name.slice(1, -4);
    expect(shown(props.children), name).toEqual(parts(paths.get(key) ?? ''));
    // For a solid theme it has the drawing that is made to be filled, where there is one
    expect(shown(props.children, true), name).toEqual(parts(filled.get(key) ?? ''));
    expect(icon({}).props).toMatchObject({ style: { verticalAlign: '-0.125em' } });
  }
});

test('no icon leaves its box', async () => {
  await using page = chrome();
  await page.navigate('data:text/html,<svg viewBox="0 0 16 16"><path/></svg>');
  const boxes = await page.evaluate<number[][]>(
    `${JSON.stringify([...Object.values(drawings), ...Object.values(solidDrawings)])}.map((d) => {
      const path = document.querySelector('path');
      path.setAttribute('d', d);
      const { x, y, width, height } = path.getBBox();
      return [x, y, x + width, y + height];
    })`,
  );
  // Half the line is outside the path: 0.65, and 0.8 for the solid icons
  const names = [
    ...Object.keys(drawings),
    ...Object.keys(solidDrawings).map((key) => `solid ${key}`),
  ];
  const lineCount = Object.keys(drawings).length;
  const out = names.filter((_, i) => {
    const box = boxes[i] ?? [];
    const edge = i < lineCount ? 0.65 : 0.8;
    return box.length !== 4 || box.some((at) => at < edge || at > 16 - edge);
  });
  expect(out).toEqual([]);
}, 30_000);

test('the helper for gaps writes the outline around a line, half its width beyond the ends', () => {
  expect(corners('M2 3h4v-1l1 1H5V9L3 7')).toEqual([
    [2, 3],
    [6, 3],
    [6, 2],
    [7, 3],
    [5, 3],
    [5, 9],
    [3, 7],
  ]);
  expect(() => corners('M2 3a1 1 0 0 1 2 0')).toThrow('only straight lines');
  // A line down from 5 to 8.5, 2.6 wide: 1.3 to each side and beyond each end
  expect(outline('M8 5v3.5')).toBe('M6.7 3.7L6.7 9.8L9.3 9.8L9.3 3.7Z');
  expect(outline('M8 5v3.5', 2, 0)).toBe('M7 5L7 8.5L9 8.5L9 5Z');
  // The command takes the same three as words
  expect(printed(['M8 5v3.5', '2', '0'])).toBe('M7 5L7 8.5L9 8.5L9 5Z');
  expect(printed(['M8 5v3.5'])).toBe(outline('M8 5v3.5'));
  expect(() => printed([])).toThrow('usage');
  // A right corner is where the two sides meet
  expect(outline('M4 4h4v4', 2, 0)).toBe('M4 5L7 5L7 8L9 8L9 3L4 3Z');
});
