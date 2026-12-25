/**
 * The viewer as an app gets it from npm, bundled as an app would and opened in a real Chrome, with the
 * real three.js: what is painted, and that all three frameworks do the same.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { join } from 'node:path';

import { warmChrome } from '../../../tests/chrome';
import { avatar } from '../../ui-catalog/stories/sampleAvatar';
import { bracket, windmill } from '../../ui-catalog/stories/sampleModel';
import { FRAMEWORKS, sampleApp, type SampleApp } from './sampleApp';

warmChrome();

type Framework = (typeof FRAMEWORKS)[number];

const packed = (name: string): Promise<Uint8Array<ArrayBuffer>> =>
  Bun.file(join(import.meta.dir, 'files', name)).bytes();

let app: SampleApp;
let view: Bun.WebView;

beforeAll(async () => {
  app = await sampleApp({
    'windmill.glb': windmill(),
    'bracket.stl': bracket(),
    'mina.vrm': avatar(),
    'draco.glb': await packed('draco.glb'),
    'meshopt.glb': await packed('meshopt.glb'),
  });
  const path = process.env['BUN_CHROME_PATH'];
  const argv = [
    // Machines without a graphics card draw 3D on the processor only when they are told to
    '--enable-unsafe-swiftshader',
    ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []),
  ];
  view = new Bun.WebView({
    backend:
      path === undefined || path === ''
        ? { type: 'chrome', url: false, argv }
        : { type: 'chrome', url: false, path, argv },
    width: 800,
    height: 600,
  });
}, 180_000);
afterAll(async () => {
  view.close();
  await app.stop();
});

/** What the page says about itself, once `ready` is true there. */
async function seen<T>(ready: string, value: string): Promise<T> {
  // oxlint-disable-next-line no-restricted-syntax -- asks again until the page has got there
  for (let tries = 0; tries < 400; tries += 1) {
    // oxlint-disable-next-line no-await-in-loop -- as above
    if (await view.evaluate<boolean>(`Boolean(${ready})`)) return view.evaluate<T>(value);
    // oxlint-disable-next-line no-await-in-loop -- as above
    await Bun.sleep(50);
  }
  throw new Error(
    `never true in the page: ${ready}\n${await view.evaluate<string>('document.body.innerText')}`,
  );
}

const open = (framework: Framework, query: string): Promise<void> =>
  view.navigate(`${app.url}${framework}.html?${query}`);

/** The picture as it is after the next frames, to compare it with another. */
const PICTURE = `new Promise((done) => {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    done(document.querySelector('canvas').toDataURL());
  }));
})`;
/** The colors in the picture, by their names. */
const COLORS = `new Promise((done) => {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const canvas = document.querySelector('canvas');
    const copy = new OffscreenCanvas(canvas.width, canvas.height).getContext('2d');
    copy.drawImage(canvas, 0, 0);
    const { data } = copy.getImageData(0, 0, canvas.width, canvas.height);
    const found = { green: 0, red: 0, gray: 0, empty: 0 };
    for (let at = 0; at < data.length; at += 16) {
      const [r, g, b, a] = data.slice(at, at + 4);
      if (a === 0) found.empty += 1;
      else if (g > r + 30 && g > b + 30) found.green += 1;
      else if (r > g + 60 && r > b + 60) found.red += 1;
      else if (Math.abs(r - g) < 25) found.gray += 1;
    }
    done(found);
  }));
})`;
type Colors = { green: number; red: number; gray: number; empty: number };

describe.each(FRAMEWORKS)('%s', (framework) => {
  test('paints the model in its colors, and turns it', async () => {
    await open(framework, 'file=windmill.glb');
    expect(await seen<number>('window.opened', 'window.opened.triangles')).toBe(388);
    const front = await view.evaluate<Colors>(COLORS);
    expect(front.green).toBeGreaterThan(100);
    expect(front.red).toBeGreaterThan(100);
    expect(front.empty).toBeGreaterThan(front.green);
    await view.evaluate(
      `document.querySelector('[role="application"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', shiftKey: false, bubbles: true }))`,
    );
    await seen(`document.querySelector('select').value === ''`, '1');
    await view.evaluate(`document.querySelector('[aria-label="Turn left"]').click()`);
    expect(
      await seen<string>(
        `[...document.querySelectorAll('[role="status"]')].some((el) => el.textContent === 'Front right')`,
        `document.querySelector('section').getAttribute('aria-label')`,
      ),
    ).toBe('A sample');
  }, 60_000);

  test('a person moves until the button is pressed, and makes the face that is chosen', async () => {
    await open(framework, 'file=mina.vrm');
    expect(await seen<string>('window.opened', 'window.opened.avatar.name')).toBe('Mina');
    const press = (name: string): string =>
      `document.querySelector('[aria-label="${name}"]').click()`;
    await seen(`document.querySelector('[aria-label="Pause"]')`, press('Pause'));
    await seen(`document.querySelector('[aria-label="Play"]')`, '1');
    const mouth = await view.evaluate<string>(PICTURE);
    // Stands still
    expect(await view.evaluate<string>(PICTURE)).toBe(mouth);
    await view.evaluate(`(() => {
      const faces = document.querySelector('[aria-label="Expression"]');
      faces.value = 'happy';
      for (const type of ['input', 'change']) faces.dispatchEvent(new Event(type, { bubbles: true }));
    })()`);
    expect(await view.evaluate<string>(PICTURE)).not.toBe(mouth);
  }, 60_000);

  test('a comment goes where the model is pressed, and its mark stays there as it turns', async () => {
    await open(framework, 'file=bracket.stl&view=top&comments');
    await seen('window.opened', '1');
    const button = (name: string): string =>
      `[...document.querySelectorAll('button')].find((b) => (b.ariaLabel ?? b.textContent).trim() === '${name}')`;
    await seen(button('1 open comment'), `${button('1 open comment')}.click()`);
    await seen(button('Add a comment'), `${button('Add a comment')}.click()`);
    const middle = await seen<{ x: number; y: number }>(
      `document.body.innerText.includes('Press the place on the model')`,
      `new Promise((done) => setTimeout(() => {
        const box = document.querySelector('[role="application"]').getBoundingClientRect();
        done({ x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) });
      }, 200))`,
    );
    await view.click(middle.x, middle.y);
    const field = `document.querySelector('textarea[aria-label="New comment"]')`;
    await seen(
      `document.activeElement === ${field}`,
      `(() => {
        const field = ${field};
        field.value = 'Here';
        field.dispatchEvent(new Event('input', { bubbles: true }));
        field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true, cancelable: true }));
      })()`,
    );
    const pin = `document.querySelector('[aria-label="Comment by Me: Here"]')`;
    // The tip of the mark, from the middle of the picture
    const tip = `(() => {
      const [mark, box] = [${pin}.parentElement, document.querySelector('[role="application"]')].map((el) => el.getBoundingClientRect());
      return [mark.x - box.x - box.width / 2, mark.y - box.y - box.height / 2];
    })()`;
    const isThere = `${pin}?.parentElement.dataset.at === 'picture'`;
    const [x = 99, y = 99] = await seen<number[]>(isThere, tip);
    expect([Math.abs(x) < 2, Math.abs(y) < 2]).toEqual([true, true]);
    // From below, the plate is before it
    await seen(
      'true',
      `(() => {
        const list = document.querySelector('select');
        list.value = 'bottom';
        // Both, as when a person chooses: hono/jsx listens to the first
        for (const type of ['input', 'change']) list.dispatchEvent(new Event(type, { bubbles: true }));
      })()`,
    );
    await seen(`${pin}?.parentElement.hasAttribute('data-behind')`, '1');
  }, 60_000);
});

test('three.js comes only with a model, in parts of its own', async () => {
  const folder = join(app.dir, 'dist/react');
  // What the page fetches at once: a script and what it imports, but for `import()`
  const first = new Map<string, string>();
  const waiting = ['./react.js'];
  // oxlint-disable-next-line no-restricted-syntax -- each names the next ones
  for (const name of waiting) {
    if (first.has(name)) continue;
    // oxlint-disable-next-line eslint/no-await-in-loop -- each names the next ones
    const script = await Bun.file(join(folder, name)).text();
    first.set(name, script);
    new Bun.Transpiler().scanImports(script).forEach(({ kind, path }) => {
      if (kind === 'import-statement') waiting.push(path);
    });
  }
  const text = [...first.values()].join('\n');
  expect(text).toContain('Turn left');
  // What three.js writes before its messages
  expect(text).not.toContain('THREE.');
  const all = await Array.fromAsync(new Bun.Glob('*.js').scan(folder));
  expect(all.length).toBeGreaterThan(first.size);
});

test('an STL is painted in gray', async () => {
  await open('react', 'file=bracket.stl&view=corner');
  await seen('window.opened', '1');
  const colors = await view.evaluate<Colors>(COLORS);
  expect(colors.gray).toBeGreaterThan(1000);
  expect(colors.green + colors.red).toBe(0);
}, 60_000);

const isRed = async (): Promise<void> => {
  const { red } = await view.evaluate<Colors>(COLORS);
  expect(red).toBeGreaterThan(100);
};
test('a glTF compressed with Draco or meshopt', async () => {
  await open('react', 'file=meshopt.glb');
  await seen('window.opened', '1');
  await isRed();
  await open('react', 'file=draco.glb');
  expect(await seen<string>('window.failed', 'window.failed')).toBe('compressed');
  await open('react', 'file=draco.glb&assets');
  await seen('window.opened', '1');
  await isRed();
  expect(app.asked).toContain('/three/draco/draco_decoder.wasm');
}, 60_000);
