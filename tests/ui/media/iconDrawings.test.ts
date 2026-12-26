/** The icons: each drawing has its component, and each component draws its own drawing. */
import { expect, test } from 'bun:test';

// oxlint-disable import/no-namespace -- 全部のアイコンを見るため
import * as drawings from '../../../packages/icons/src/drawings';
import * as solidDrawings from '../../../packages/icons/src/drawings.solid';
import * as icons from '../../../packages/icons/src/icons';
import { setupDom } from '../../dom';
// oxlint-enable import/no-namespace
import { clear, draw, all } from '../../stage';

setupDom();

const lines = new Map<string, string>(Object.entries(drawings));
const solid = new Map<string, string>(Object.entries(solidDrawings));
const nameOf = (key: string): string => `${key.charAt(0).toUpperCase()}${key.slice(1)}Icon`;
/** The strokes of a path: a component may have them in two paths, the closed ones and the lines. */
const parts = (d: string): string[] => d.split(/(?=M)/u).filter((part) => part !== '');

test('each drawing has one component of the same name, and none is drawn twice', () => {
  expect(Object.keys(icons).toSorted()).toEqual([...lines.keys()].map(nameOf).toSorted());
  expect([...solid.keys()].filter((key) => !lines.has(key))).toEqual([]);
  expect(new Set(lines.values()).size).toBe(lines.size);
});

test('each component draws its own drawing, and the solid one where there is one', () => {
  const components = new Map(Object.entries(icons));
  lines.forEach((d, key) => {
    const Icon = components.get(nameOf(key));
    if (Icon === undefined) throw new Error(`no ${key}`);
    draw(Icon, {});
    const drawn = all('path').flatMap((path) => parts(path.getAttribute('d') ?? ''));
    expect(new Set(drawn), key).toEqual(new Set([...parts(d), ...parts(solid.get(key) ?? '')]));
    clear();
  });
});
