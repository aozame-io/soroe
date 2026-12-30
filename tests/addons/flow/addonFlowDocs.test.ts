/**
 * @soroe/addon-flow on a docs page (happy-dom): the diagram of the play functions. A stand-in plays the
 * stories: happy-dom loads no iframes.
 */
import { beforeAll, beforeEach, expect, spyOn, test } from 'bun:test';

import type { IndexEntry } from '../../../src/shared/types';
import { hub, runDocsHooks } from '../../../src/story/run/hub';
import { flush, ORIGIN, setupDom } from '../../support/dom';

setupDom();

const entry = (id: string, tags: string[], more: Partial<IndexEntry> = {}): IndexEntry => ({
  id: `cart--${id}`,
  title: 'Cart',
  name: id,
  exportName: id,
  importPath: './cart.stories.ts',
  type: 'story',
  tags,
  ...more,
});
const PLAYS = ['autodocs', 'play-fn'];
const docs = entry('docs', ['autodocs'], { type: 'docs' });
const entries = [
  docs,
  entry('Empty', ['autodocs']),
  entry('Added', PLAYS),
  entry('Hidden', ['play-fn']),
  entry('Tested', PLAYS, { subtype: 'test' }),
  { ...entry('Other', PLAYS), id: 'other--one' },
];

/** The page in every frame: a button that counts up when `next` clicks it. */
const story = new Map<string, Document>();
let changes = true;
/** What the play function ends with instead of passing. */
let failure: string | undefined;

function open(frame: HTMLIFrameElement): Document {
  const page = document.implementation.createHTMLDocument('');
  page.body.innerHTML = '<div id="storybook-root"><button>Add</button><p>0</p></div>';
  page.querySelector('button')?.addEventListener('click', () => {
    const count = page.querySelector('p');
    if (count !== null && changes) count.textContent = String(Number(count.textContent) + 1);
  });
  story.set(frame.src, page);
  return page;
}

let onScreen: (() => void)[] = [];
const loaded: string[] = [];
beforeAll(async () => {
  // happy-dom never loads iframe pages and logs each attempt
  const logError = console.error.bind(console);
  spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
    if (!String(args[0]).includes('Iframe page loading is disabled')) logError(...args);
  });
  class Observer {
    constructor(run: (entries: { isIntersecting: boolean }[]) => void) {
      run([{ isIntersecting: false }]);
      onScreen.push(() => {
        run([{ isIntersecting: true }]);
      });
    }
    observe(): void {}
    disconnect(): void {}
  }
  Object.defineProperty(globalThis, 'IntersectionObserver', { value: Observer });
  const pages = new WeakMap<HTMLIFrameElement, Document>();
  const windows = new WeakMap<HTMLIFrameElement, object>();
  const say = (frame: HTMLIFrameElement, msg: object): void => {
    const data = { soroe: true, id: 'a', ...msg };
    const source = frame.contentWindow;
    globalThis.dispatchEvent(new MessageEvent('message', { data, origin: ORIGIN, source }));
  };
  const steps = ['userEvent.click(<button>)', 'expect(<p>).toBeVisible()'].map((label) => ({
    label,
    status: 'passed',
    depth: 0,
  }));
  Object.defineProperties(HTMLIFrameElement.prototype, {
    src: {
      get(this: HTMLIFrameElement) {
        return this.getAttribute('src') ?? '';
      },
      set(this: HTMLIFrameElement, src: string) {
        this.setAttribute('src', src);
        loaded.push(src);
        pages.set(this, open(this));
        setTimeout(() => {
          say(this, { type: 'playStatus', status: 'paused', steps: [] });
          say(this, { type: 'storyRendered', ms: 1 });
        });
      },
    },
    contentDocument: {
      get(this: HTMLIFrameElement) {
        return pages.get(this) ?? null;
      },
    },
    contentWindow: {
      get(this: HTMLIFrameElement) {
        let position = 0;
        const known = windows.get(this) ?? {
          postMessage: () => {
            position += 1;
            if (position === 1) pages.get(this)?.querySelector('button')?.click();
            const atEnd = failure === undefined ? 'passed' : 'failed';
            const status = position === steps.length ? atEnd : 'paused';
            const done = steps.slice(0, position);
            say(this, { type: 'playStatus', status, steps: done, error: failure });
          },
        };
        windows.set(this, known);
        return known;
      },
    },
  });
  hub().bridge = {
    post: () => undefined,
    navigate: () => undefined,
    rerender: () => undefined,
    context: () => undefined,
    entries: () => entries,
    storyUrl: (id) => `iframe.html?id=${id}`,
  };
  await import('../../../packages/addon-flow/src/preview');
});
beforeEach(() => {
  document.body.innerHTML = '<div id="docs-root"><article></article></div>';
  onScreen = [];
  loaded.length = 0;
  changes = true;
  failure = undefined;
});

const section = (): Element | null => document.querySelector('article > section');
const shows = async (page = docs, parameters = {}): Promise<void> => {
  runDocsHooks(page, parameters);
  // Its code is loaded first, which takes long when every test file runs at once
  // oxlint-disable-next-line no-restricted-syntax -- polls
  for (let i = 0; i < 800 && section() === null; i += 1)
    // oxlint-disable-next-line no-await-in-loop -- as above
    await flush(5);
};

test('the page of a component ends with a diagram of what its stories do', async () => {
  await shows();
  expect(section()?.querySelector('h2')?.textContent).toBe('Interaction flow');
  // Nothing plays before the reader gets there
  await flush();
  expect(loaded).toEqual([]);
  onScreen[0]?.();
  await flush(100);
  // The stories of the page only, and not its tests
  expect(loaded).toEqual(['iframe.html?id=cart--Added&embed=true']);
  expect([...(section()?.querySelectorAll('li') ?? [])].map((li) => li.textContent)).toEqual([
    'Start to Added: Add',
  ]);
  expect(section()?.querySelector('[role="status"]')).toBeNull();
  expect([...(section()?.querySelectorAll('iframe') ?? [])].map((f) => f.title)).toEqual([
    'Start',
    'Added',
  ]);
});

test('a screen has the size that `parameters.flow` gives it', async () => {
  await shows(docs, { flow: { screen: { width: 800, height: 400 } } });
  onScreen[0]?.();
  await flush(100);
  const { width, height } = section()?.querySelector('iframe')?.style ?? {};
  expect([width, height]).toEqual(['800px', '400px']);
});

test('nothing is left when the interactions do not change the page', async () => {
  changes = false;
  await shows();
  onScreen[0]?.();
  await flush(100);
  expect(section()).toBeNull();
});

test('a play function that fails is named, with the first line of why', async () => {
  failure = 'Unable to find a button\n<body>…</body>';
  await shows();
  onScreen[0]?.();
  await flush(100);
  const note = '“Added” did not play to its end: Unable to find a button';
  expect(section()?.querySelector(':scope > p')?.textContent).toBe(note);
  expect(section()?.querySelectorAll('li')).toHaveLength(1);
  // Also when nothing changed before it failed, so that there is nothing to draw
  changes = false;
  onScreen = [];
  document.body.innerHTML = '<div id="docs-root"><article></article></div>';
  await shows();
  onScreen[0]?.();
  await flush(100);
  expect([...(section()?.querySelectorAll('p, li') ?? [])].map((el) => el.textContent)).toEqual([
    note,
  ]);
});

test('no diagram when it is turned off, or on a page without plays or that somebody wrote', async () => {
  await shows(docs, { flow: { disable: true } });
  await shows({ ...docs, id: 'none--docs' });
  await shows({ ...docs, tags: ['attached-mdx'] });
  expect(section()).toBeNull();
});
