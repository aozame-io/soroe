/** @soroe/addon-baseline: the web APIs found in a source file. */
import { describe, expect, test } from 'bun:test';

import { scanScript } from '../packages/addon-baseline/src/scanScript';
import type { Entry } from '../packages/addon-baseline/src/shared';

describe('JavaScript', () => {
  const names = [
    'api.EyeDropper',
    'api.Document.startViewTransition',
    'api.Clipboard.write',
    'api.Window.showOpenFilePicker',
    'api.CSS.registerProperty_static',
    'api.scheduler',
    'javascript.builtins.Set.union',
    'javascript.builtins.Array.toSorted',
    'javascript.builtins.Promise.try',
    'javascript.builtins.Temporal',
  ];
  const keys = Object.fromEntries(names.map((k): [string, Entry] => [k, [0, 0, '']]));
  const scan = (code: string): string[] =>
    scanScript(code, keys).map(([key, , detected]) => (detected ? `${key} (detected)` : key));

  test('globals, their members, and members of values made on the spot', () => {
    expect(scan('new EyeDropper()')).toEqual(['api.EyeDropper']);
    expect(scan('globalThis.EyeDropper')).toEqual(['api.EyeDropper']);
    expect(scan('window.document.startViewTransition(f)')).toEqual([
      'api.Document.startViewTransition',
    ]);
    expect(scan("navigator.clipboard['write'](x)")).toEqual(['api.Clipboard.write']);
    expect(scan('showOpenFilePicker()')).toEqual(['api.Window.showOpenFilePicker']);
    expect(scan('CSS.registerProperty({})')).toEqual(['api.CSS.registerProperty_static']);
    expect(scan('new Set().union(x)')).toEqual(['javascript.builtins.Set.union']);
    expect(scan('[2, 1].toSorted()')).toEqual(['javascript.builtins.Array.toSorted']);
    expect(scan('Promise.try(f)')).toEqual(['javascript.builtins.Promise.try']);
    expect(scan('Array.prototype.toSorted.call(x)')).toEqual([
      'javascript.builtins.Array.toSorted',
    ]);
  });

  test("the file's own names, property names and values of unknown type are not globals", () => {
    expect(scan("import { EyeDropper } from './own'; new EyeDropper()")).toEqual([]);
    expect(scan('function f({ scheduler }) { return scheduler }')).toEqual([]);
    expect(scan('const { a: [EyeDropper = 1] } = x; EyeDropper')).toEqual([]);
    expect(scan('x.EyeDropper; ({ Temporal: 1 }); class A { scheduler() {} }')).toEqual([]);
    expect(scan('list.toSorted(); a.union(b)')).toEqual([]);
  });

  test('a file that asks first is told apart', () => {
    for (const code of [
      "if ('EyeDropper' in window) new EyeDropper()",
      "if (typeof EyeDropper !== 'undefined') new EyeDropper()",
      'if (!window.EyeDropper) warn(); new EyeDropper()',
      'globalThis.EyeDropper && new EyeDropper()',
    ])
      expect(scan(code)).toEqual(['api.EyeDropper (detected)']);
    expect(scan('document.startViewTransition?.(f)')).toEqual([
      'api.Document.startViewTransition (detected)',
    ]);
    expect(scan('document.startViewTransition ? 1 : 2')).toEqual([
      'api.Document.startViewTransition (detected)',
    ]);
  });
});
