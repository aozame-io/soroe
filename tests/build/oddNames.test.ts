/** Chunks and assets named after files with `#`, `?` or `%` are pointed at by their URL (src/server/build/oddNames.ts). */
import { expect, test } from 'bun:test';

import { oddNames, withOddNames } from '../../src/server/build/oddNames';

test('names without such characters need nothing', async () => {
  expect(oddNames(['assets/a b-1.js', "assets/it's & co-2.js"])).toBeUndefined();
  const files = new Map([['assets/a.js', new Blob(['import("./b.js")'])]]);
  const respell = await withOddNames(files);
  expect(respell('x#y')).toBe('x#y');
});

test('what points at an odd name spells it as a URL does, once', async () => {
  const chunk = 'Button #1 100%?-abc.js';
  const files = new Map<string, Blob>([
    ['assets/iframe-1.js', new Blob([`import("./${chunk}");\n//# sourceMappingURL=x`])],
    [`assets/${chunk}`, new Blob(['export {};'])],
    [`assets/${chunk}.map`, new Blob(['{}'])],
    ['assets/logo #2.png', new Blob(['png: Button #1'])],
  ]);
  const respell = await withOddNames(files);
  const safe = 'Button %231 100%25%3F-abc.js';
  expect(await files.get('assets/iframe-1.js')?.text()).toBe(
    `import("./${safe}");\n//# sourceMappingURL=x`,
  );
  // The files keep their names, and only text files are read
  expect([...files.keys()]).toContain(`assets/${chunk}`);
  expect(await files.get('assets/logo #2.png')?.text()).toBe('png: Button #1');
  // The page, and a name that holds another one
  expect(respell(`<link href="./assets/${chunk}.map"><script src="./assets/${chunk}">`)).toBe(
    `<link href="./assets/${safe}.map"><script src="./assets/${safe}">`,
  );
  expect(decodeURIComponent(safe)).toBe(chunk);
});
