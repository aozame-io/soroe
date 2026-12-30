/** Which tabs of the addon panel stay in the row when there is no room for all. */
import { beforeAll, describe, expect, test } from 'bun:test';

import { setupDom } from '../../support/dom';
import { managerConfigScript } from '../../support/managerBoot';

setupDom(managerConfigScript({ dev: false }));

let fitting: (widths: number[], room: number, active: number) => number[];

beforeAll(async () => {
  const { fittingTabs } = await import('../../../src/ui/manager/panels/panelTabsOverflow');
  fitting = (widths, room, active) =>
    [...fittingTabs(widths, 2, room, active)].toSorted((a, b) => a - b);
});

describe('fittingTabs', () => {
  test('keeps every tab when they fit exactly', () => {
    expect(fitting([100, 100, 100], 304, 0)).toEqual([0, 1, 2]);
  });

  test('leaves out the last ones first', () => {
    expect(fitting([100, 100, 100], 303, 0)).toEqual([0, 1]);
  });

  test('keeps the selected tab in place of the last ones that would fit', () => {
    expect(fitting([100, 100, 100, 100], 210, 3)).toEqual([0, 3]);
  });

  test('does not skip a wide tab to show a later one', () => {
    expect(fitting([50, 200, 50], 150, 0)).toEqual([0]);
  });

  test('keeps the selected tab even when it does not fit by itself', () => {
    expect(fitting([100, 100], 40, 1)).toEqual([1]);
  });

  test('works without tabs and without a selected one', () => {
    expect(fitting([], 100, -1)).toEqual([]);
    expect(fitting([60, 60], 100, -1)).toEqual([0]);
  });
});
