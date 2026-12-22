import { describe, expect, test } from 'bun:test';

import {
  allowedBeforePublic,
  distTag,
  firstOfStage,
  newest,
  olderThanRelease,
  parse,
  validStep,
  VERSION_RE,
} from '../scripts/releaseVersion';

describe('VERSION_RE', () => {
  test.each(['0.0.1', '1.20.300', '0.0.2-alpha.0', '0.0.2-beta.12', '0.0.2-rc.3'])(
    '%s は出せる形',
    (v) => {
      expect(VERSION_RE.test(v)).toBe(true);
    },
  );
  test.each(['0.0', '0.0.1-next.0', '0.0.1-beta', 'v0.0.1', '0.0.1-beta.0.1'])(
    '%s は出せない形',
    (v) => {
      expect(VERSION_RE.test(v)).toBe(false);
    },
  );
});

test('parse は段を alpha=0・beta=1・rc=2・正式版=3 にする', () => {
  expect(parse('1.2.3')).toEqual({ x: 1, y: 2, z: 3, stage: 3, n: 0 });
  expect(parse('1.2.3-alpha.4')).toEqual({ x: 1, y: 2, z: 3, stage: 0, n: 4 });
  expect(parse('1.2.3-beta.0')).toEqual({ x: 1, y: 2, z: 3, stage: 1, n: 0 });
  expect(parse('1.2.3-rc.7')).toEqual({ x: 1, y: 2, z: 3, stage: 2, n: 7 });
  expect(parse('1.2.3-next.1').stage).toBe(3);
});

test('distTag はプレリリースの段の名前、正式版は latest', () => {
  expect(distTag('0.0.2')).toBe('latest');
  expect(distTag('0.0.2-alpha.0')).toBe('alpha');
  expect(distTag('0.0.2-beta.3')).toBe('beta');
  expect(distTag('0.0.2-rc.1')).toBe('rc');
});

test('allowedBeforePublic は 0.0.x と 0.1.0 のプレリリースだけ', () => {
  for (const v of ['0.0.3', '0.0.3-beta.1', '0.1.0-alpha.1', '0.1.0-rc.2'])
    expect(allowedBeforePublic(v)).toBe(true);
  for (const v of ['0.1.0', '0.1.1-alpha.1', '0.2.0-alpha.1', '1.0.0'])
    expect(allowedBeforePublic(v)).toBe(false);
});

test('firstOfStage は段の最初の .0 だけを .1 にする', () => {
  expect(firstOfStage('0.0.3-alpha.0')).toBe('0.0.3-alpha.1');
  expect(firstOfStage('0.0.3-beta.10')).toBe('0.0.3-beta.10');
  expect(firstOfStage('0.1.0')).toBe('0.1.0');
});

describe('validStep', () => {
  test.each([
    ['0.0.1', '0.0.2'],
    ['0.0.1', '0.0.2-alpha.1'],
    ['0.0.1', '0.0.2-beta.1'],
    ['0.0.1', '0.0.2-rc.1'],
    ['0.0.2', '0.1.0-alpha.1'],
    ['0.1.0-alpha.1', '0.1.0-alpha.2'],
    ['0.1.0-alpha.2', '0.1.0-beta.1'],
    ['0.0.2-beta.1', '0.0.2-beta.2'],
    ['0.0.2-alpha.3', '0.0.2-beta.1'],
    ['0.0.2-alpha.3', '0.0.2-rc.1'],
    ['0.0.2-beta.1', '0.0.2-rc.1'],
    ['0.0.2-rc.2', '0.0.2'],
  ])('%s → %s は通す', (prev, next) => {
    expect(validStep(prev, next, false)).toBe(true);
  });
  test.each([
    ['0.0.1', '0.0.3'],
    ['0.0.1', '0.0.1'],
    ['0.0.2', '0.0.1'],
    ['0.0.1', '0.0.2-beta.0'],
    ['0.0.1', '0.0.2-beta.2'],
    ['0.0.1', '0.1.0'],
    ['0.0.1', '1.0.0'],
    ['0.0.2', '0.1.0-alpha.2'],
    ['0.0.2', '0.2.0-alpha.1'],
    ['0.0.2', '1.0.0-alpha.1'],
    ['0.1.0-rc.1', '0.1.0'],
    ['0.1.0-alpha.1', '0.0.3'],
    ['0.0.2-beta.1', '0.0.2-beta.3'],
    ['0.0.2-beta.1', '0.0.2-alpha.2'],
    ['0.0.2-beta.1', '0.0.2-rc.2'],
    ['0.0.2-beta.1', '0.0.3'],
    ['0.0.2-beta.1', '0.0.3-beta.1'],
  ])('%s → %s は落とす', (prev, next) => {
    expect(validStep(prev, next, false)).toBe(false);
  });
  test('一般公開のあとは minor・major と、そのプレリリースの .1 も通す', () => {
    expect(validStep('0.1.0-rc.1', '0.1.0', true)).toBe(true);
    expect(validStep('0.1.4', '0.2.0', true)).toBe(true);
    expect(validStep('0.1.4', '1.0.0', true)).toBe(true);
    expect(validStep('0.1.4', '1.0.0-rc.1', true)).toBe(true);
    expect(validStep('0.1.4', '0.2.1', true)).toBe(false);
    expect(validStep('0.1.4', '1.0.0-rc.2', true)).toBe(false);
    expect(validStep('0.1.4', '2.0.0', true)).toBe(false);
  });
});

test('newest は出してよい形の版のうち一番新しいもの', () => {
  expect(newest([])).toBeUndefined();
  expect(newest(['0.0.1-next.0'])).toBeUndefined();
  expect(newest(['0.0.1', '0.0.2-beta.0', '0.0.2-alpha.5'])).toBe('0.0.2-beta.0');
  expect(newest(['0.0.2-rc.0', '0.0.2', '0.0.1'])).toBe('0.0.2');
  expect(newest(['0.0.10', '0.0.9', '0.1.0-alpha.0'])).toBe('0.1.0-alpha.0');
  expect(newest(['0.0.2-beta.2', '0.0.2-beta.10'])).toBe('0.0.2-beta.10');
});

test('olderThanRelease は x.y.z を数で比べ、同じならプレリリースが古い', () => {
  expect(olderThanRelease('0.0.2-beta.3', '0.0.2')).toBe(true);
  expect(olderThanRelease('0.0.1', '0.0.2')).toBe(true);
  expect(olderThanRelease('0.0.9', '0.0.10')).toBe(true);
  expect(olderThanRelease('0.0.2', '0.0.2')).toBe(false);
  expect(olderThanRelease('0.0.3-beta.0', '0.0.2')).toBe(false);
  expect(olderThanRelease('0.1.0', '0.0.9')).toBe(false);
});
