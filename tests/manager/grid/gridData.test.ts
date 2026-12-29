/** The grid page's sections, and how a story is fitted into a cell. */
import { describe, expect, test } from 'bun:test';

import {
  type Change,
  changesIn,
  gridEntries,
  gridGroups,
  gridSections,
} from '../../../src/client/manager/grid/gridEntries';
import {
  type Box,
  browserZoomOf,
  barWidth,
  fitContent,
  fitViewport,
  fitZoomed,
  isBar,
} from '../../../src/client/manager/grid/gridFit';
import { centered } from '../../../src/client/manager/grid/gridInk';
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

  test('a component is new only when all its stories are, and shows the one that changed the most', () => {
    const changed: Record<string, Change> = {
      'intro--one': 'new',
      'components/button--primary': 'affected',
      'components/button--large': 'new',
      'components-forms-field--empty': 'affected',
    };
    const all = entries.map((e) =>
      e.title.endsWith('Field') ? { ...e, id: 'components-forms-field--empty' } : e,
    );
    const changes = changesIn(all, (id) => changed[id]);
    const cells = (of: 'components' | 'stories') =>
      gridSections(all, of, '', changes).flatMap((s) => s.cells.map((c) => [c.label, c.change]));
    expect(cells('components')).toEqual([
      ['Intro / One', 'new'],
      ['Button / Large', 'modified'],
      ['Field / Empty', 'affected'],
      ['Link / Basic', undefined],
    ]);
    // Each story says how it changed itself, in the order of the sidebar
    expect(cells('stories').slice(1, 3)).toEqual([
      ['Button / Primary', 'affected'],
      ['Button / Large', 'new'],
    ]);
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

  test('a tiny cell, as those of the list, may get a larger page, and its bars are not crushed', () => {
    const tiny = { w: 56, h: 42 };
    // 400px wide: a card would show its left side, here it is whole
    expect(fitContent(tiny, false, text(0, 400))).toMatchObject({ w: 448, scale: 1 / 8 });
    expect(fitContent({ w: 180, h: 135 }, false, text(9_000_000))).toMatchObject({ w: 540 });
    expect(isBar(60, tiny)).toBe(true);
    expect(fitContent(tiny, false, text(0), barWidth(tiny))).toMatchObject({ w: 336 });
    // The cards as before
    expect([isBar(160, cell), barWidth(cell)]).toEqual([true, 0]);
    expect(isBar(220, cell)).toBe(false);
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

  test('under a browser zoom the page is narrower in its own pixels, and drawn larger', () => {
    expect(browserZoomOf({ rendering: { browserZoom: 2 } })).toBe(2);
    expect(browserZoomOf({})).toBe(1);
    const fits = (room: Box) => fitContent(room, false, text(0));
    expect(fitZoomed(cell, 1, fits)).toEqual({ ...cell, scale: 1, x: 0, y: 0 });
    expect(fitZoomed(cell, 2, fits)).toEqual({ w: 140, h: 105, scale: 2, x: 0, y: 0 });
    // What no longer fits at that zoom is drawn smaller, as without one
    expect(fitZoomed(cell, 2, (room) => fitContent(room, false, text(0, 200)))).toMatchObject({
      w: 210,
      scale: 2 / 1.5,
    });
    // A phone of 400px zoomed to 200% has a page of 200px, and stands where it stood
    const phone = (room: Box) => fitViewport(room, { w: 200, h: 420 });
    expect(fitZoomed(cell, 2, phone)).toEqual({ w: 200, h: 420, scale: 0.5, x: 90, y: 0 });
  });

  test('a small story that starts in the corner is moved to the middle of its page', () => {
    const ink = { left: 0, top: 0, right: 80, bottom: 30 };
    expect(centered(ink, { w: 280, h: 210 })).toBe('100px 90px');
    // One larger than the page stays where it is
    expect(centered({ ...ink, right: 400 }, { w: 280, h: 210 })).toBe('0px 90px');
  });
});
