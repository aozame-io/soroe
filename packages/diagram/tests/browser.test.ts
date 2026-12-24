/**
 * The editor as an app gets it from npm, bundled as an app would and opened in a real Chrome: that a mouse and the
 * keyboard of a browser reach it, that texts are measured with real fonts, and that all three frameworks do the same.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { join } from 'node:path';

import { warmChrome } from '../../../tests/chrome';
import { handsOn } from './handsOn';
import { FRAMEWORKS, sampleApp, type SampleApp } from './sampleApp';
import { cells, fileOf, PAIR } from './samples';

warmChrome();

let app: SampleApp;
let view: Bun.WebView;

beforeAll(async () => {
  app = await sampleApp(fileOf(cells(PAIR)));
  const path = process.env['BUN_CHROME_PATH'];
  const argv = process.getuid?.() === 0 ? ['--no-sandbox'] : [];
  view = new Bun.WebView({
    backend:
      path === undefined || path === ''
        ? { type: 'chrome', url: false, argv }
        : { type: 'chrome', url: false, path, argv },
    width: 1100,
    height: 700,
  });
}, 180_000);
afterAll(async () => {
  view.close();
  await app.stop();
});

const { seen, spotOf, click, press, drag } = handsOn(() => view);

describe.each(FRAMEWORKS)('%s', (framework) => {
  test('draws the file, and moves, joins and types as a hand does', async () => {
    await view.navigate(`${app.url}${framework}.html`);
    const [x, y] = await spotOf('[data-thing="a"]');
    expect(
      await view.evaluate<string>(`document.querySelector('[data-thing="b"]').textContent`),
    ).toBe('Two');

    await drag([x, y], [x, y + 200]);
    expect(await seen<string>('window.edits === 1', 'window.file')).toContain('x="40" y="240"');

    // From the side of the one that is chosen to the other shape
    const other = await spotOf('[data-thing="b"]');
    await drag(await spotOf('[data-side="e"]'), other);
    expect(await seen<string>('window.edits === 2', 'window.file')).toMatch(
      /edge="1"[^>]*source="a"[^>]*target="b"/u,
    );

    await click('[data-thing="a"]');
    await view.press('Enter');
    await seen(`document.activeElement.tagName === 'TEXTAREA'`, '1');
    await view.press('a', { modifiers: ['Control'] });
    await view.type('Sign in 図');
    await view.press('Escape');
    expect(await seen<string>('window.edits === 3', 'window.file')).toContain('value="Sign in 図"');

    await view.press('Delete');
    expect(await seen<string>('window.edits === 4', 'window.file')).not.toContain(
      'vertex="1" parent="1" id="a"',
    );
    await seen(`document.querySelectorAll('[data-thing]').length === 1`, '1');

    await click('[aria-label="Undo"]');
    await seen(`document.querySelectorAll('[data-thing]').length === 4`, '1');
  }, 30_000);

  // An app hears of an edit before it has given the one before it back
  test.each([
    ['a timer', 'new Promise((next) => setTimeout(next))'],
    ['a frame', 'new Promise((next) => requestAnimationFrame(next))'],
    ['a promise', 'Promise.resolve().then(() => {}).then(() => {})'],
  ])(
    'edits that follow each other after %s all stay, in an app that keeps the drawing',
    async (_, wait) => {
      await view.navigate(`${app.url}${framework}.html?held`);
      await click('[data-thing="a"]');
      await view.evaluate(`(async () => {
      const drawing = document.querySelector('[role="application"]');
      for (let i = 0; i < 40; i += 1) {
        drawing.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
        await ${wait};
      }
      setTimeout(() => { window.pressed = true; }, 100);
    })()`);
      expect(await seen<string>('window.pressed', 'window.file')).toContain('x="440" y="40"');
      await seen(`document.querySelector('[aria-label="Undo"]').disabled === false`, '1');
      // A drawing from before is still opened when the app asks for it
      await view.evaluate('window.reset()');
      await seen(`document.querySelector('[aria-label="Undo"]').disabled`, '1');
    },
    30_000,
  );

  test('Escape leaves the name of a page as it was, and Enter changes it in one step', async () => {
    await view.navigate(`${app.url}${framework}.html`);
    await press('nav [aria-label="Name of the page"]');
    await seen(`document.activeElement.tagName === 'INPUT'`, '1');
    expect(await view.evaluate<string>('document.activeElement.value')).toBe('Page 1');
    await view.type('Other');
    await view.press('Escape');
    await seen(`document.querySelector('nav input') === null`, '1');
    expect(await view.evaluate<number>('window.edits')).toBe(0);
    await press('nav [aria-label="Name of the page"]');
    await seen(`document.activeElement.tagName === 'INPUT'`, '1');
    await view.type('Other');
    await view.press('Enter');
    await seen(`document.querySelector('nav input') === null`, '1');
    expect(await view.evaluate<number>('window.edits')).toBe(1);
  }, 30_000);

  test('finds a text, makes a group, and shows the whole page in the corner', async () => {
    await view.navigate(`${app.url}${framework}.html`);
    await click('[data-thing="a"]');
    await view.press('f', { modifiers: ['Control'] });
    await seen(`document.activeElement.closest('[role="search"]')`, '1');
    await view.type('two');
    const count = `document.querySelector('[role="search"] [role="status"]').textContent`;
    await seen(`${count} === '1 of 1'`, '1');
    await view.press('Escape');
    await seen(`document.activeElement.getAttribute('role') === 'application'`, '1');
    // What was found is chosen: the arrow key moves it
    await view.press('ArrowRight');
    expect(await seen<string>('window.edits === 1', 'window.file')).toContain('x="310" y="40"');

    await view.press('a', { modifiers: ['Control'] });
    await view.press('g', { modifiers: ['Control'] });
    expect(await seen<string>('window.edits === 2', 'window.file')).toMatch(/style="group/u);

    await click('[aria-label="Overview"]');
    const sight = `document.querySelector('[data-part="sight"]').getAttribute('x')`;
    const before = await seen<string>(`document.querySelector('[data-part="sight"]')`, sight);
    // Its middle is what is in the middle now
    const [x, y] = await spotOf('svg:has(> [data-part="sight"])');
    await drag([x, y], [x + 30, y]);
    await seen(`${sight} !== '${before}'`, '1');
    expect(await view.evaluate<number>('window.edits')).toBe(2);
  }, 30_000);

  test('bends a line with the mouse, and lets it go its own way again', async () => {
    await view.navigate(`${app.url}${framework}.html`);
    const [x, y] = await spotOf('[data-thing="l"]');
    await view.click(x - 40, y);
    const [atX, atY] = await spotOf('[data-bend]');
    await drag([atX, atY], [atX, atY + 80]);
    expect(await seen<string>('window.edits === 1', 'window.file')).toMatch(
      /<Array as="points"><mxPoint x="230" y="150"\/>/u,
    );
    await seen(`document.querySelector('[aria-label="Corner 1"] input')?.value === '230'`, '1');
    await press('[aria-label="Let it find its own way"]');
    expect(await seen<string>('window.edits === 2', 'window.file')).not.toContain('points');
  }, 30_000);

  test('puts a shape into a container with the mouse, and folds that by its sign', async () => {
    await view.navigate(`${app.url}${framework}.html`);
    await click('[data-thing="a"]');
    await press('[aria-label="Container"]');
    await seen(`document.querySelectorAll('[data-thing]').length === 4`, '1');
    const [x, y] = await spotOf('[data-thing]:last-child');
    const [fromX, fromY] = await spotOf('[data-thing="a"]');
    // Left of the arrow beside the container, which is chosen
    await drag([fromX - 40, fromY], [x, y + 40]);
    expect(await seen<string>('window.edits === 2', 'window.file')).toMatch(
      /<mxCell id="a"[^>]*parent="[^"]{2,}"/u,
    );
    await click('[data-fold]');
    expect(await seen<string>('window.edits === 3', 'window.file')).toContain('collapsed="1"');
    await seen(`document.querySelector('[data-thing="a"]') === null`, '1');
  }, 30_000);

  test('takes a pasted picture, and keeps what is chosen as a shape to use again', async () => {
    await view.navigate(`${app.url}${framework}.html`);
    await click('[data-thing="a"]');
    await press('[aria-label="Keep what is chosen as a shape"]:not([disabled])');
    await press('[aria-label="My shapes"] button[title="One"]:not([disabled])');
    await seen('window.edits === 1', '1');
    await view.evaluate(`(async () => {
      const paper = Object.assign(document.createElement('canvas'), { width: 60, height: 30 });
      const data = new DataTransfer();
      const blob = await new Promise((done) => paper.toBlob(done, 'image/png'));
      data.items.add(new File([blob], 'a.png', { type: 'image/png' }));
      document.querySelector('[role="application"]').focus();
      document.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
    })()`);
    const file = await seen<string>('window.edits === 2', 'window.file');
    expect(file).toMatch(/shape=image;[^"]*image=data:image\/png,/u);
    expect(file).toContain('width="60" height="30"');
  }, 30_000);

  test('finds a shape by what it stands for, and shows the kinds again after that', async () => {
    await view.navigate(`${app.url}${framework}.html`);
    await click('[aria-label="Find a shape"]');
    await view.type('sequence');
    // “se” alone still finds the ellipse, and the list moves when the rest of the word is there
    await seen(`document.querySelector('[title="Ellipse"]') === null`, '1');
    await click('[title="Lifeline"]');
    expect(await seen<string>('window.edits === 1', 'window.file')).toContain('shape=umlLifeline');
    await click('[aria-label="Find a shape"]');
    await view.press('Escape');
    await press('details:not([open]):has([title="Class"]) > summary');
    await seen(`document.querySelector('[open] [title="Class"]')`, '1');
  }, 30_000);

  // hono/jsx takes the listener of an effect off some 20 ms before it puts the next one on
  test('the search hears its keys also while it draws what a letter has changed', async () => {
    await view.navigate(`${app.url}${framework}.html`);
    await click('[aria-label="Find a text"]');
    await seen(`document.activeElement.closest('[role="search"]')`, '1');
    await view.evaluate(`(async () => {
      const field = document.activeElement;
      window.unheard = 0;
      field.value = 'two';
      field.dispatchEvent(new Event('input', { bubbles: true }));
      const until = performance.now() + 100;
      while (performance.now() < until) {
        await new Promise((next) => setTimeout(next, 1));
        const key = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
        field.dispatchEvent(key);
        if (!key.defaultPrevented) window.unheard += 1;
      }
      window.done = true;
    })()`);
    expect(await seen<number>('window.done', 'window.unheard')).toBe(0);
  }, 30_000);

  test('the fields of the format panel say their numbers, also 0', async () => {
    await view.navigate(`${app.url}${framework}.html`);
    await click('[data-thing="a"]');
    const fields = `[...document.querySelectorAll('aside input[type="number"]')].map((field) => field.value)`;
    await seen(`${fields}.includes('0') && !${fields}.includes('')`, '1');
  }, 30_000);

  test('an editor that is taken away while a text is typed gives the text to the app first', async () => {
    await view.navigate(`${app.url}${framework}.html?held`);
    await view.evaluate(
      `(window.errors = [], window.addEventListener('error', ({ message }) => window.errors.push(message)), 1)`,
    );
    await click('[data-thing="a"]');
    await view.press('Enter');
    await seen(`document.activeElement.tagName === 'TEXTAREA'`, '1');
    await view.type('Half');
    await view.evaluate('window.away()');
    expect(await seen<string>(`document.querySelector('#gone')`, 'window.file')).toContain(
      'value="Half"',
    );
    expect(await view.evaluate<string[]>('window.errors')).toEqual([]);
  }, 30_000);

  test('a text of the page is as wide as the field it is typed in says', async () => {
    await view.navigate(`${app.url}${framework}.html`);
    await spotOf('[data-thing="a"]');
    // “Two” stands in the middle of its shape: the measure is that of the font on the screen
    const off = await view.evaluate<number>(`(() => {
      const thing = document.querySelector('[data-thing="b"]');
      const [text, form] = ['text', 'path, ellipse, rect'].map((name) => thing.querySelector(name).getBoundingClientRect());
      return Math.abs(text.x + text.width / 2 - form.x - form.width / 2);
    })()`);
    expect(off).toBeLessThan(1.5);
  }, 30_000);
});

test('hono/jsx on a server without a bundler writes the styles where the app asks for them', async () => {
  const script = `
    import { jsx } from 'hono/jsx';
    import { DiagramStyles } from '@soroe/diagram/hono';
    console.log(String(jsx(DiagramStyles, { nonce: 'abc' })));`;
  await Bun.write(join(app.dir, 'styles.ts'), script);
  const run = Bun.spawn([process.execPath, 'styles.ts'], { cwd: app.dir, stdout: 'pipe' });
  const out = await new Response(run.stdout).text();
  expect(out).toStartWith('<style nonce="abc">');
  expect(out).toContain('--soroe-accent');
});

test('the package is drawn on a server without a page, and the rest of it runs there', async () => {
  const script = `
    import { renderToString } from 'react-dom/server';
    import { createElement } from 'react';
    import { DiagramEditor, drawSvg, readDrawio, writeDrawio } from '@soroe/diagram/react';
    const drawing = await readDrawio(await Bun.file('sample.drawio').text());
    console.log(renderToString(createElement(DiagramEditor, { label: 'On a server', defaultDiagram: drawing })).includes('On a server'));
    console.log(drawSvg(drawing).startsWith('<svg'), writeDrawio(drawing).startsWith('<mxfile'));`;
  await Bun.write(join(app.dir, 'server.ts'), script);
  const run = Bun.spawn([process.execPath, 'server.ts'], {
    cwd: app.dir,
    stdout: 'pipe',
    stderr: 'pipe',
  });
  const [out, err] = await Promise.all([
    new Response(run.stdout).text(),
    new Response(run.stderr).text(),
  ]);
  expect(err).toBe('');
  expect(out).toBe('true\ntrue true\n');
});
