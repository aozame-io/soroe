/** The grid page's sections, and how a story is fitted into a cell. */
import { describe, expect, test } from 'bun:test';

import {
  gridEntries,
  gridGroups,
  gridSections,
} from '../../../src/client/manager/grid/gridEntries';
import { type Box, fitContent, fitViewport } from '../../../src/client/manager/grid/gridFit';
import { entry } from '../../managerBoot';

const entries = [
  entry('Intro', 'One'),
  entry('Components/Button', 'Primary'),
  entry('Components/Button', 'Large'),
  entry('Components / Forms / Field', 'Empty'),
  entry('ComponentsOld/Link', 'Basic'),
];
const names = (of: 'components' | 'stories', group?: string): [string, string[]][] =>
  gridSections(entries, of, group).map(({ title, cells }) => [title, cells.map((c) => c.name)]);

describe('sections', () => {
  test('a component stands for itself with its first story, under its group', () => {
    expect(names('components')).toEqual([
      ['', ['Intro']],
      ['Components', ['Button']],
      ['Components/Forms', ['Field']],
      ['ComponentsOld', ['Link']],
    ]);
    expect(gridSections(entries, 'components')[1]?.cells[0]).toEqual({
      id: 'components/button--primary',
      name: 'Button',
      label: 'Button / Primary',
    });
  });

  test('all stories are under their component', () => {
    expect(names('stories').slice(0, 3)).toEqual([
      ['Intro', ['One']],
      ['Components/Button', ['Primary', 'Large']],
      ['Components/Forms/Field', ['Empty']],
    ]);
  });

  test('a group keeps what is in it at any depth, and not a group whose name begins the same', () => {
    expect(names('components', 'Components')).toEqual([
      ['Components', ['Button']],
      ['Components/Forms', ['Field']],
    ]);
    expect(gridGroups(entries)).toEqual(['Components', 'Components/Forms', 'ComponentsOld']);
  });

  test('docs pages and tests are left out', () => {
    const story = entry('A', 'One');
    const all = [
      story,
      entry('A', 'Docs', { type: 'docs' }),
      entry('A', 'Check', { subtype: 'test' }),
    ];
    expect(gridEntries(all)).toEqual([story]);
  });
});

describe('fitting', () => {
  const cell = { w: 280, h: 210 };
  /** Text of `area` square pixels, at least `min` wide. */
  const text =
    (area: number, min = 0) =>
    ({ w }: Box): Box => ({ w: Math.max(w, min), h: area / Math.max(w, min) });

  test('what fits is shown in its real size', () => {
    expect(fitContent(cell, false, text(20_000))).toEqual({ ...cell, scale: 1, x: 0, y: 0 });
  });

  test('something larger gets a larger page, only as large as it needs', () => {
    expect(fitContent(cell, false, text(0, 400))).toMatchObject({ w: 420, h: 315, scale: 1 / 1.5 });
    expect(fitContent(cell, false, text(200_000))).toMatchObject({ w: 560, scale: 1 / 2 });
  });

  test('something huge shows its top, not a tiny whole', () => {
    expect(fitContent(cell, false, text(9_000_000))).toMatchObject({ w: 840, scale: 1 / 3 });
  });

  test('a page is laid out for a desktop, however long it is', () => {
    expect(fitContent(cell, true, text(9_000_000))).toMatchObject({ w: 1024, h: 768 });
  });

  test('a viewport is shown whole, in the middle, and never enlarged', () => {
    expect(fitViewport(cell, { w: 400, h: 840 })).toEqual({
      w: 400,
      h: 840,
      scale: 0.25,
      x: 90,
      y: 0,
    });
    expect(fitViewport(cell, { w: 100, h: 110 })).toMatchObject({ scale: 1, x: 90, y: 50 });
  });
});
