/** The export addon in the manager of a built catalog: the button, its list, and what each choice does (happy-dom). */
import { beforeAll, beforeEach, expect, test } from 'bun:test';

import { SET_GLOBALS } from '../../../src/coreEvents';
import type { API } from '../../../src/manager';
import { HOW_TO_OPEN } from '../../../src/ui/addons/export/catalog';
import { FILES_FILE, SAVE, SAVED } from '../../../src/ui/addons/export/shared';
import type { ManagerContext, visibleTools } from '../../../src/ui/manager/registry';
import { flush, ORIGIN, setupDom, urlOf } from '../../support/dom';

setupDom(
  '<div id="app"></div><script type="application/json" id="soroe-config">{"title":"Acme: UI","dev":false}</script>',
);

type Listener = (value?: unknown) => void;
const listeners: Record<string, Listener> = {};
let sent: unknown[][] = [];
let notes: string[] = [];
let storyId: string | undefined = 'a--b';
const api = {
  on: (event: string, fn: Listener) => {
    listeners[event] = fn;
  },
  emit: (...args: unknown[]) => {
    sent.push(args);
  },
  getUrlState: () => ({ storyId }),
  addNotification: ({ content }: { content: { headline: string; subHeadline?: string } }) => {
    notes.push([content.headline, content.subHeadline].filter(Boolean).join(' | '));
  },
} as unknown as API;

const ctx = { storyId: 'a--b', viewMode: 'story', parameters: {} } as unknown as ManagerContext;
let tools: typeof visibleTools;
let state: { viewMode: string; page: string | undefined };
/** Files handed to the browser: name, type and size. */
const saved: [string, string, number][] = [];
/** What the files after the first wait for. */
let held: Promise<unknown> | undefined;
const pages: Record<string, string> = { 'index.html': '<p>hi</p>', 'assets/a.js': 'let a' };

beforeAll(async () => {
  const fn = async (input: string | URL | Request): Promise<Response> => {
    const path = urlOf(input).slice(`${ORIGIN}/`.length);
    if (path === FILES_FILE) return Response.json(Object.keys(pages));
    if (path !== 'index.html') await held;
    return pages[path] === undefined
      ? new Response('', { status: 404 })
      : new Response(pages[path]);
  };
  globalThis.fetch = Object.assign(fn, { preconnect: () => undefined });
  const blobs = new Map<string, Blob>();
  URL.createObjectURL = (blob: Blob) => {
    blobs.set(`blob:${String(blobs.size)}`, blob);
    return `blob:${String(blobs.size - 1)}`;
  };
  URL.revokeObjectURL = () => undefined;
  document.addEventListener('click', (e) => {
    if (!(e.target instanceof HTMLAnchorElement) || !e.target.hasAttribute('download')) return;
    e.preventDefault();
    const blob = blobs.get(e.target.getAttribute('href') ?? '');
    if (blob !== undefined) saved.push([e.target.download, blob.type, blob.size]);
  });
  HTMLCanvasElement.prototype.toDataURL = () => webp;
  ({ visibleTools: tools } = await import('../../../src/ui/manager/registry'));
  ({ state } = await import('../../../src/ui/manager/state'));
  const { loadAddons } = await import('../../../src/ui/manager/storybookApi');
  await import('../../../src/ui/addons/export/manager');
  loadAddons(api);
  await flush();
});

/** What the browser's canvas writes when asked for a WebP. */
let webp = 'data:image/webp;base64,AAAA';

beforeEach(() => {
  webp = 'data:image/webp;base64,AAAA';
  sent = [];
  notes = [];
  saved.length = 0;
  storyId = 'a--b';
  state.viewMode = 'story';
  state.page = undefined;
  Reflect.deleteProperty(globalThis, 'showDirectoryPicker');
  document.querySelector('[role="listbox"]')?.remove();
});

const tool = (): HTMLButtonElement => {
  const el = tools(ctx, 'start')
    .find(({ id }) => id === 'soroe/export/tool')
    ?.render(ctx);
  if (!(el instanceof HTMLButtonElement)) throw new Error('no tool');
  document.body.append(el);
  return el;
};

/** Opens the list and gives its options as `group: title` → element. */
function options(): Map<string, HTMLElement> {
  tool().click();
  const list = document.querySelector('[role="listbox"]');
  return new Map(
    [...(list?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])].map((el) => [
      `${el.closest('[role="group"]')?.getAttribute('aria-label') ?? ''}: ${el.dataset['title'] ?? ''}`,
      el,
    ]),
  );
}

const PICTURES = [
  'PNG picture',
  'WebP picture',
  'SVG drawing (shapes and text)',
  'PDF (opens the print dialog)',
];

test('on a story, the list offers the component and the whole page in four formats, and the catalog', () => {
  const button = tool();
  expect(button.getAttribute('aria-label')).toBe('Save as a file');
  expect(button.disabled).toBe(false);
  expect([...options().keys()]).toEqual([
    ...PICTURES.map((title) => `Component: ${title}`),
    ...PICTURES.map((title) => `Whole page: ${title}`),
    'This catalog: ZIP archive',
  ]);
});

test('a browser that writes no WebP is not offered one', () => {
  webp = 'data:image/png;base64,AAAA';
  expect([...options().keys()].filter((key) => key.startsWith('Component'))).toEqual(
    PICTURES.filter((title) => title !== 'WebP picture').map((title) => `Component: ${title}`),
  );
});

test('a docs page has no single component; the grid has nothing to save', () => {
  state.viewMode = 'docs';
  expect([...options().keys()].filter((key) => key.startsWith('Component'))).toEqual([]);
  state.page = '/grid/';
  expect(tool().disabled).toBe(true);
});

test('a picture is asked of the preview, under the story’s id as the file’s name', () => {
  options().get('Component: SVG drawing (shapes and text)')?.click();
  options().get('Whole page: PDF (opens the print dialog)')?.click();
  storyId = undefined;
  options().get('Whole page: PNG picture')?.click();
  expect(sent).toEqual([
    [SAVE, { format: 'svg', target: 'component', name: 'a--b' }],
    [SAVE, { format: 'pdf', target: 'page', name: 'a--b' }],
    [SAVE, { format: 'png', target: 'page', name: 'story' }],
  ]);
});

test('the preview’s answer is told only when there is something to tell', () => {
  listeners[SAVED]?.({ ok: true, skipped: [] });
  expect(notes).toEqual([]);
  listeners[SAVED]?.({ ok: true, skipped: ['Text shadows', 'Vertical text'] });
  listeners[SAVED]?.({ ok: false, error: 'This browser cannot write WEBP pictures' });
  expect(notes).toEqual([
    'Saved. Not in the drawing: | Text shadows, Vertical text',
    'Could not save | This browser cannot write WEBP pictures',
  ]);
});

test('the catalog as a ZIP: every listed file and the note, under the catalog’s title as a file name', async () => {
  options().get('This catalog: ZIP archive')?.click();
  await flush();
  expect(saved.map(([name, type]) => [name, type])).toEqual([['Acme- UI.zip', 'application/zip']]);
  expect(notes).toEqual(['Saved the catalog (2 files)']);
  expect(bar()).toBeNull();
});

const bar = (): HTMLElement | null => document.querySelector('[role="progressbar"]');

test('while the catalog downloads, a bar says how many files are done; its button stops it', async () => {
  const answer = Promise.withResolvers<undefined>();
  held = answer.promise;
  options().get('This catalog: ZIP archive')?.click();
  await flush();
  expect(bar()?.getAttribute('aria-label')).toBe('Downloading the catalog');
  // `index.html` is there, the other file is still on its way
  expect(bar()?.getAttribute('aria-valuenow')).toBe('1');
  expect(bar()?.getAttribute('aria-valuetext')).toBe('1 of 2 files');
  expect(bar()?.querySelector('span')?.style.width).toBe('50%');
  const cancel = [...document.querySelectorAll('button')].find((b) => b.textContent === 'Cancel');
  cancel?.click();
  answer.resolve(undefined);
  await flush();
  expect(bar()).toBeNull();
  expect(saved).toEqual([]);
  expect(notes).toEqual([]); // the reader stopped it: nothing to say
  held = undefined;
});

test('a picture that takes a while shows a bar until the preview answers; a PDF has its dialog', async () => {
  options().get('Whole page: PDF (opens the print dialog)')?.click();
  await Bun.sleep(450);
  expect(bar()).toBeNull();
  options().get('Whole page: PNG picture')?.click();
  expect(bar()).toBeNull();
  await Bun.sleep(450);
  expect(bar()?.getAttribute('aria-label')).toBe('Making the picture…');
  expect(bar()?.hasAttribute('aria-valuenow')).toBe(false);
  listeners[SAVED]?.({ ok: true, skipped: [] });
  expect(bar()).toBeNull();
});

test('the bar goes when the preview is loaded again, which then has no picture to answer with', async () => {
  options().get('Whole page: PNG picture')?.click();
  await Bun.sleep(450);
  expect(bar()).not.toBeNull();
  listeners[SET_GLOBALS]?.({ globals: {}, globalTypes: {} });
  expect(bar()).toBeNull();
});

test('into a folder, where the browser has the dialog for it; closing the dialog is not an error', async () => {
  const written: string[] = [];
  const folder = {
    getDirectoryHandle: async () => folder,
    getFileHandle: async (name: string) => ({
      createWritable: async () => ({
        write: async () => {
          written.push(name);
        },
        close: async () => undefined,
      }),
    }),
  };
  let pick = async (): Promise<unknown> => folder;
  Object.assign(globalThis, { showDirectoryPicker: () => pick() });
  options().get('This catalog: Into a folder…')?.click();
  await flush();
  expect(written.toSorted()).toEqual([HOW_TO_OPEN, 'a.js', 'index.html']);
  expect(notes.at(-1)).toBe('Saved the catalog (2 files)');

  notes = [];
  pick = async () => {
    throw new DOMException('closed', 'AbortError');
  };
  options().get('This catalog: Into a folder…')?.click();
  await flush();
  expect(notes).toEqual([]);
});

test('a file that cannot be read stops the download, and says which', async () => {
  // The list was read when the catalog opened; here a file of it is missing
  Reflect.deleteProperty(pages, 'assets/a.js');
  options().get('This catalog: ZIP archive')?.click();
  await flush();
  expect(saved).toEqual([]);
  expect(notes).toEqual(['Could not save | assets/a.js: 404']);
  pages['assets/a.js'] = 'let a';
});
