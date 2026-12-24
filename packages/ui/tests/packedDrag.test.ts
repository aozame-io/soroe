/** `@soroe/ui/drag`, `@soroe/ui/draw` and `@soroe/ui/page` as they go out: scripts that know no framework, and that all of them take. */
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { PACK_TIME } from '../../../tests/packedUi';
import { buildUi, FRAMEWORKS } from '../build';

let dir: string;
beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'soroe-drag-'));
  await buildUi(dir);
}, PACK_TIME);
afterAll(() => rm(dir, { recursive: true, force: true }));
const read = (file: string): Promise<string> => Bun.file(join(dir, file)).text();

test('it has no framework, no styles and no component in it, and loads where there is no page', async () => {
  expect(await read('drag.js')).not.toMatch(/\bimport\b|use client/u);
  const names = `import * as drag from './drag.js'; console.log(Object.keys(drag).sort().join(' '));`;
  await Bun.write(join(dir, 'names.mjs'), names);
  await Bun.write(join(dir, 'package.json'), '{ "type": "module" }');
  const said = await Bun.$`node names.mjs`.cwd(dir).text();
  expect(said).toBe(
    'dragArea dragHandle dragItem dragList dropPlace moveBetween moveInTree moveItems\n',
  );
});

test('drawing is one script too, and its components take it from there', async () => {
  expect(await read('draw.js')).not.toMatch(/\bimport\b|use client/u);
  await Bun.write(
    join(dir, 'drawNames.mjs'),
    `import * as draw from './draw.js'; console.log(Object.keys(draw).sort().join(' '));`,
  );
  await Bun.write(join(dir, 'package.json'), '{ "type": "module" }');
  const said = await Bun.$`node drawNames.mjs`.cwd(dir).text();
  expect(said).toBe('drawOnArea drawOnPage drawingSvg historyKey\n');
  await Promise.all(
    FRAMEWORKS.map(async (framework) => {
      expect(await read(`${framework}/index.js`)).toMatch(/drawingSvg.* from '\.\.\/draw\.js'/u);
      expect(await read(`${framework}/drawArea.js`)).not.toContain('soroeDraw');
    }),
  );
});

test('the tools over a page are one script too', async () => {
  expect(await read('page.js')).not.toMatch(/\bimport\b|use client/u);
  await Bun.write(
    join(dir, 'pageNames.mjs'),
    `import * as page from './page.js'; console.log(Object.keys(page).sort().join(' '));`,
  );
  await Bun.write(join(dir, 'package.json'), '{ "type": "module" }');
  const said = await Bun.$`node pageNames.mjs`.cwd(dir).text();
  expect(said).toBe(
    'FORMATS emulatePage formatColor inspectPage measurePage pickColor variablesWith\n',
  );
  await Promise.all(
    FRAMEWORKS.map(async (framework) => {
      expect(await read(`${framework}/pageTools.js`)).not.toContain('soroeRuler');
    }),
  );
});

test('pictures of the page are one script too, with the library that draws them in it', async () => {
  expect(await read('picture.js')).not.toMatch(/^import\b|from 'modern-screenshot|use client/mu);
  await Bun.write(
    join(dir, 'pictureNames.mjs'),
    `import * as picture from './picture.js'; console.log(Object.keys(picture).sort().join(' '));`,
  );
  await Bun.write(join(dir, 'package.json'), '{ "type": "module" }');
  const said = await Bun.$`node pictureNames.mjs`.cwd(dir).text();
  expect(said).toBe('pictureOf savePicture\n');
  await Promise.all(
    FRAMEWORKS.map(async (framework) => {
      expect(await read(`${framework}/pictureButton.js`)).not.toContain('foreignObject');
    }),
  );
});

test('the components of each framework take it from there, so it is not in an app twice', async () => {
  await Promise.all(
    FRAMEWORKS.map(async (framework) => {
      expect(await read(`${framework}/index.js`)).toMatch(/dragItem.* from '\.\.\/drag\.js'/u);
      expect(await read(`${framework}/dragArea.js`)).not.toContain('drag-room');
    }),
  );
});
