/** Code in its sandbox, compiled for each framework, in a real Chrome: what it gives, and what it cannot reach. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';

import { warmChrome } from '../../../tests/chrome';
import { FRAMEWORKS } from '../build';
import type { CodeResult } from '../jsx/index';
import { openPages, type Pages } from './openPages';

warmChrome();

let pages: Pages;
let view: Bun.WebView;
/** Another site, which takes requests from anybody and remembers them. */
const asked: string[] = [];
const site = Bun.serve({
  port: 0,
  fetch(request) {
    const { pathname } = new URL(request.url);
    asked.push(pathname);
    return new Response('export const answer = 42;', {
      headers: { 'content-type': 'text/javascript', 'access-control-allow-origin': '*' },
    });
  },
});
const SITE = site.url.origin;
beforeAll(async () => {
  pages = await openPages();
  ({ view } = pages);
});
afterAll(async () => {
  await pages.close();
  await site.stop(true);
});

type Options = {
  html?: string;
  timeout?: number;
  values?: Record<string, unknown>;
  allow?: { network?: boolean | string[]; popups?: boolean };
};
type Outcome = { result: CodeResult; lines: string[] };

/** Runs code from the app's page, waits a little longer for what it does after its end, and ends it. */
const run = (code: string, options: Options = {}, wait = 0): Promise<Outcome> =>
  view.evaluate<Outcome>(`(async () => {
    const lines = [];
    const run = codeGallery.runCode(${JSON.stringify(code)}, {
      ...${JSON.stringify(options)},
      onLine: ({ level, text, line }) => lines.push([level, text, line].join(' ').trim()),
    });
    const result = await run.result;
    await new Promise((r) => setTimeout(r, ${String(wait)}));
    run.stop();
    return { result, lines };
  })()`);

/** Tries each way out, and gives what came of it. */
const TRY = `
  const site = ${JSON.stringify(SITE)};
  const tried = {};
  const attempt = async (name, how) => {
    try { tried[name] = String(await how()); } catch { tried[name] = 'refused'; }
  };
  await attempt('fetch', async () => (await fetch(site + '/fetch')).status);
  await attempt('import', async () => (await import(site + '/import.js')).answer);
  await attempt('storage', () => localStorage.getItem('secret'));
  await attempt('cookie', () => document.cookie);
  await attempt('database', () => new Promise((yes, no) => {
    const asking = indexedDB.open('x'); asking.onsuccess = () => yes('open'); asking.onerror = no;
  }));
  await attempt('webrtc', () => typeof RTCPeerConnection);`;

const TRY_IN_PAGE = `${TRY}
  await attempt('app', () => parent.parent.document.title);
  await attempt('address', () => document.baseURI + document.referrer);
  await attempt('webrtc of another window', () => {
    const frame = document.createElement('iframe'); document.body.append(frame);
    return typeof frame.contentWindow.RTCPeerConnection;
  });
  await attempt('script', () => {
    const script = document.createElement('script'); script.textContent = 'globalThis.ran = 1'; document.body.append(script);
    return globalThis.ran;
  });
  await attempt('window', () => open(site + '/window'));
  new Image().src = site + '/image';
  const frame = document.createElement('iframe'); frame.src = site + '/frame'; document.body.append(frame);
  document.body.insertAdjacentHTML('beforeend', '<form action="' + site + '/form"></form>');
  document.forms[0].submit();
  setTimeout(() => { location.href = site + '/away'; }, 50);
  return tried;`;

describe('the sandbox', () => {
  beforeAll(async () => {
    await pages.load('react');
    await pages.read('#code > output');
    await view.evaluate(`(localStorage.setItem('secret', 'x'), document.cookie = 'secret=x')`);
  });

  test('a worker reaches neither the web nor what the app has stored', async () => {
    asked.length = 0;
    const { result } = await run(`${TRY} return tried;`);
    expect(result.value).toEqual({
      fetch: 'refused',
      import: 'refused',
      storage: 'refused',
      cookie: 'refused',
      database: 'refused',
      webrtc: 'undefined',
    });
    expect(asked).toEqual([]);
  });

  test('a page does not either, and cannot go elsewhere', async () => {
    asked.length = 0;
    const { result } = await run(TRY_IN_PAGE, { html: '' }, 500);
    expect(result.value).toEqual({
      fetch: 'refused',
      import: 'refused',
      storage: 'refused',
      cookie: 'refused',
      database: 'refused',
      webrtc: 'undefined',
      app: 'refused',
      address: 'https://sandbox.invalid/',
      'webrtc of another window': 'refused',
      script: 'undefined',
      window: 'null',
    });
    expect(asked).toEqual([]);
  });

  test('with `network` it reaches the origins that are listed, and no others', async () => {
    asked.length = 0;
    const code = `${TRY} return tried;`;
    for (const html of [undefined, '']) {
      const more = html === undefined ? {} : { html };
      // oxlint-disable-next-line no-await-in-loop -- one after the other: they ask the same site
      const { result } = await run(code, { ...more, allow: { network: [SITE] } });
      expect(result.value).toMatchObject({ fetch: '200', import: '42', storage: 'refused' });
      // oxlint-disable-next-line no-await-in-loop -- the same
      const other = await run(code, { ...more, allow: { network: ['https://other.example'] } });
      expect(other.result.value).toMatchObject({ fetch: 'refused', import: 'refused' });
    }
    expect(asked).toEqual(['/fetch', '/import.js', '/fetch', '/import.js']);
  });

  test('an endless loop in a worker is ended, and the app goes on meanwhile', async () => {
    const { status, ticks } = await view.evaluate<{ status: string; ticks: number }>(`(async () => {
      let ticks = 0;
      const timer = setInterval(() => { ticks += 1; }, 20);
      const { status } = await codeGallery.runCode('for (;;) {}', { timeout: 400 }).result;
      clearInterval(timer);
      return { status, ticks };
    })()`);
    expect(status).toBe('timeout');
    expect(ticks).toBeGreaterThan(5);
  });

  test('a flood of lines or messages does not reach the app', async () => {
    const lines = await run('for (;;) console.log(1)', { timeout: 300 });
    expect(lines.lines).toHaveLength(1000);
    const messages = await run('for (;;) postMessage(1)');
    expect(messages.result.status).toBe('stopped');
  });

  test('errors name their line, also those that come later', async () => {
    const { result } = await run('const a = 1;\n\nnull.x;');
    expect(result.error).toMatchObject({ name: 'TypeError', line: 3 });
    const late = await run(
      'let a;\nsetTimeout(() => {\n  throw new Error("late");\n}, 1);',
      {},
      100,
    );
    expect(late.lines).toEqual(['error Error: late 3']);
  });

  test('the HTML of a page is there when the code starts, also when it is not closed', async () => {
    const { result } = await run(`document.querySelector('b').textContent + n`, {
      html: '<p><b>one</b><!-- never closed',
      values: { n: 1 },
    });
    expect(result.value).toBe('one1');
  });
});

describe.each(FRAMEWORKS)('%s', (framework) => {
  const click = (): Promise<unknown> =>
    view.evaluate(`document.querySelector('#code button').click()`);
  const until = async <T>(script: string, is: (value: T) => boolean): Promise<T> => {
    for (let i = 0; i < 100; i += 1) {
      // oxlint-disable-next-line no-await-in-loop -- 描かれるまで順に待つ
      const value = await view.evaluate<T>(script);
      if (is(value)) return value;
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await Bun.sleep(30);
    }
    throw new Error(
      `not reached: ${await view.evaluate<string>(`document.querySelector('#code').innerHTML`)}`,
    );
  };

  test('the button runs the code, and the console and the result are shown', async () => {
    await pages.load(framework);
    await pages.read('#code > output');
    await view.evaluate(
      `codeGallery.setProps({ code: 'console.warn("careful"); return { twice: n * 2 }', values: { n: 21 } })`,
    );
    await pages.read('#code > output');
    await click();
    const shown = await until<string>(
      `document.querySelector('#code [role="log"]')?.textContent ?? ''`,
      (text) => text.includes('twice'),
    );
    expect(shown).toBe('carefulResult:{ twice: 42 }');
    expect(await pages.read('#code > output')).toMatchObject({
      status: 'done',
      value: { twice: 42 },
    });
    expect(
      await view.evaluate(`document.querySelector('#code [role="status"]').textContent`),
    ).toMatch(/^Done in \d+ ms$/u);
  });

  test('a page is shown and stays, one at a time', async () => {
    await pages.load(framework);
    await pages.read('#code > output');
    await view.evaluate(
      `codeGallery.setProps({ html: '<button>go</button>', code: 'setTimeout(() => console.log(innerWidth > 100), 50)' })`,
    );
    await pages.read('#code > output');
    for (let i = 0; i < 2; i += 1) {
      // oxlint-disable-next-line no-await-in-loop -- one run after the other
      await click();
      // oxlint-disable-next-line no-await-in-loop -- the same
      await until<string>(
        `document.querySelector('#code [role="status"]').textContent + document.querySelector('#code [role="log"]')?.textContent`,
        (text) => text.startsWith('Done') && text.includes('true'),
      );
      // oxlint-disable-next-line no-await-in-loop -- the same
      expect(await view.evaluate(`document.querySelectorAll('#code iframe').length`)).toBe(1);
    }
  });
});
