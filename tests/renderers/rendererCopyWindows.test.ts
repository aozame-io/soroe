/**
 * The copy of a built-in renderer in the project's cache imports Soroe's own files by their whole
 * path. On Windows that path has backslashes: written into a string of the code as they are, they
 * are read as escapes (`\a`, `\r`), and nothing is found.
 */
import { expect, test } from 'bun:test';
import { posix, win32 } from 'node:path';

import { pointedBack } from '../../src/server/build/builder';

const SOURCE = `import { isRecord } from '../guards';
import { valueSource } from "./valueSource";
import { createRoot } from 'react-dom/client';
`;

test('on Windows the paths are written with forward slashes', () => {
  expect(pointedBack(SOURCE, String.raw`D:\a\soroe\src\renderers`, win32.resolve)).toBe(
    `import { isRecord } from "D:/a/soroe/src/guards";
import { valueSource } from "D:/a/soroe/src/renderers/valueSource";
import { createRoot } from 'react-dom/client';
`,
  );
});

test('elsewhere they are as they were', () => {
  expect(pointedBack(SOURCE, '/repo/src/renderers', posix.resolve)).toBe(
    `import { isRecord } from "/repo/src/guards";
import { valueSource } from "/repo/src/renderers/valueSource";
import { createRoot } from 'react-dom/client';
`,
  );
});

test('a quote in the name of the folder does not end the string', () => {
  const out = pointedBack(SOURCE, `/home/o'brien/say "hi"/src/renderers`, posix.resolve);
  expect(out).toContain(String.raw`from "/home/o'brien/say \"hi\"/src/guards";`);
  expect(() => new Bun.Transpiler({ loader: 'ts' }).scanImports(out)).not.toThrow();
  expect(new Bun.Transpiler({ loader: 'ts' }).scanImports(out).map((i) => i.path)).toContain(
    `/home/o'brien/say "hi"/src/guards`,
  );
});
