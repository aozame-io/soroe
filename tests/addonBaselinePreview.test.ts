/** @soroe/addon-baseline in the canvas (happy-dom): what it reads from the page, and when it answers. */
import { beforeAll, beforeEach, describe, expect, spyOn, test } from 'bun:test';

import type { afterEach as AfterEach } from '../packages/addon-baseline/src/preview';
import type {
  BaselineManifest,
  BaselineParameters,
  Entry,
  Report,
} from '../packages/addon-baseline/src/shared';
import type { dispatch as Dispatch, runStoryHooks as RunHooks } from '../src/client/preview/hub';
import type { StoryContext } from '../src/types';
import { flush, ORIGIN, setupDom, urlOf, waitFor } from './dom';

setupDom('<div id="storybook-root"></div><div id="error-display"><blink></blink></div>');

const limited = (feature: number): Entry => [0, feature, ''];
const manifest: BaselineManifest = {
  v: 1,
  features: [
    ['corner-shape', 'Corner shape'],
    ['blink', 'Blink'],
    ['zoom', 'Zoom'],
    ['eye-dropper', 'Eye dropper'],
  ],
  keys: {
    'css.properties.corner-shape': limited(0),
    'html.elements.blink': limited(1),
    'html.global_attributes.popover.hint': limited(1),
    'css.properties.zoom': limited(2),
    'api.EyeDropper': limited(3),
  },
  files: { 'src/pick.ts': [['api.EyeDropper', 'new EyeDropper()', false]] },
  stories: { './Tip.stories.ts': ['src/pick.ts'] },
};
const index = { entries: { 'tip--a': { importPath: './Tip.stories.ts' } } };

const context = (id: string, baseline: BaselineParameters = {}): StoryContext =>
  ({ id, parameters: { baseline } }) as unknown as StoryContext;

/** Reports, and why there is none. */
const answers: Report[] = [];
const errors: string[] = [];
let requests: string[] = [];
let broken = false;
let afterEach: typeof AfterEach;
let dispatch: typeof Dispatch;
let runStoryHooks: typeof RunHooks;

beforeAll(async () => {
  const answer = async (input: string | URL | Request): Promise<Response> => {
    const { pathname } = new URL(urlOf(input));
    requests.push(pathname);
    if (broken) return new Response('', { status: 404 });
    if (pathname === '/gone.css') throw new Error('offline');
    if (pathname.endsWith('.css')) return new Response('.tip { corner-shape: bevel }');
    return Response.json(pathname.includes('manifests') ? manifest : index);
  };
  globalThis.fetch = Object.assign(answer, { preconnect: () => undefined });
  const hub = await import('../src/client/preview/hub');
  ({ dispatch, runStoryHooks } = hub);
  ({ afterEach } = await import('../packages/addon-baseline/src/preview'));
  hub.on('soroe/baseline/result', (_id: string, result: Report | string) => {
    if (typeof result === 'string') errors.push(result);
    else answers.push(result);
  });
});

const show = (html: string): void => {
  const root = document.querySelector('#storybook-root');
  if (root !== null) root.innerHTML = html;
};
const draw = async (story: StoryContext): Promise<void> => {
  await runStoryHooks('rendered', story);
  await runStoryHooks('finished', story);
};

beforeEach(() => {
  answers.length = 0;
  requests = [];
  document.head.innerHTML = '';
  show('');
});

describe('the panel asks', () => {
  test('nothing is loaded until it does, and only the story on screen is checked', async () => {
    await draw(context('tip--a'));
    dispatch('soroe/baseline/check', ['tip--b']);
    await flush();
    expect(requests).toEqual([]);
    expect(answers).toEqual([]);
  });

  test('a missing data file is reported, and read again the next time', async () => {
    broken = true;
    await draw(context('tip--a'));
    dispatch('soroe/baseline/check', ['tip--a']);
    await waitFor(() => errors.length > 0);
    expect(errors.pop()).toContain('manifests/baseline.json: 404');
    broken = false;
    dispatch('soroe/baseline/check', ['tip--a']);
    await waitFor(() => answers.length > 0);
    expect(answers[0]?.outside).toEqual([]);
  });

  test('elements, attributes, styles, shadow roots and scripts, but not the UI of soroe', async () => {
    document.head.innerHTML = '<style>.tip { corner-shape: bevel } .gone { zoom: 2 }</style>';
    show('<p class="tip" popover="hint">Tip</p><i style="zoom: 2"></i><div id="host"></div>');
    const host = document.querySelector('#host')?.attachShadow({ mode: 'open' });
    if (host === undefined) throw new Error('no #host');
    host.innerHTML = '<style>:host { corner-shape: bevel }</style><blink></blink>';
    // happy-dom gives a shadow root no lists of stylesheets
    const inside = { href: null, ownerNode: host.querySelector('style') };
    Object.defineProperties(host, {
      styleSheets: { value: [inside] },
      adoptedStyleSheets: { value: [] },
    });
    // Asked while the play function runs: answered after it
    const story = context('tip--a');
    await runStoryHooks('rendered', story);
    dispatch('soroe/baseline/check', ['tip--a']);
    await flush();
    expect(answers).toEqual([]);
    await runStoryHooks('finished', story);
    await waitFor(() => answers.length > 0);
    const [found] = answers;
    const uses = found?.outside.map((f) => [f.id, ...f.uses.map((u) => u.selector)]);
    expect(uses).toEqual([
      ['blink', 'p[popover="hint"]', 'blink'],
      ['corner-shape', '.tip', ':host'],
      ['zoom', 'i[style]'],
    ]);
    expect(found?.scripts.map((f) => [f.id, f.uses[0]?.file])).toEqual([
      ['eye-dropper', 'src/pick.ts'],
    ]);
  });

  test('stylesheet files are read as text once; rules made by scripts from what is left', async () => {
    const link = { href: `${ORIGIN}/tip.css`, ownerNode: null, cssRules: [] };
    const gone = { ...link, href: `${ORIGIN}/gone.css` };
    const elsewhere = {
      href: 'https://fonts.example/a.css',
      ownerNode: null,
      get cssRules(): never {
        throw new Error('SecurityError');
      },
    };
    const made = { href: null, ownerNode: null, cssRules: [{ cssText: '.tip { zoom: 2 }' }] };
    const sheets = spyOn(document, 'styleSheets', 'get');
    sheets.mockReturnValue([link, gone, elsewhere, made] as unknown as StyleSheetList);
    show('<p class="tip">Tip</p>');
    for (const times of [1, 2]) {
      // oxlint-disable-next-line no-await-in-loop -- the second check comes after the first
      await draw(context('tip--a'));
      dispatch('soroe/baseline/check', ['tip--a']);
      // oxlint-disable-next-line no-await-in-loop -- as above
      await waitFor(() => answers.length === times);
    }
    sheets.mockRestore();
    expect(answers[1]?.outside.map((f) => f.id)).toEqual(['corner-shape', 'zoom']);
    expect(requests.filter((r) => r.endsWith('.css'))).toEqual(['/tip.css', '/gone.css']);
  });
});

describe('soroe test', () => {
  const after = (baseline: BaselineParameters): Promise<void> =>
    afterEach(context('tip--a', baseline));

  test("fails a story with test: 'error' on its own page, and nowhere else", async () => {
    show('<blink></blink>');
    // Portable stories: no catalog around them
    await after({ test: 'error' });
    Reflect.set(globalThis, '__SOROE__', {});
    await after({});
    await after({ test: 'error', ignore: ['blink'] });
    await expect(after({ test: 'error' })).rejects.toThrow('Blink (blink): <blink>');
    history.replaceState(null, '', '/iframe.html?id=tip--a');
    await after({ test: 'error' });
    Reflect.deleteProperty(globalThis, '__SOROE__');
  });
});
